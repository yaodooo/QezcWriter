const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const store = require('./lib/store');
const articles = require('./lib/articles');
const images = require('./lib/images');
const { SshSession } = require('./lib/ssh');

app.setName('QezcWriter');
if (process.platform === 'win32') app.setAppUserModelId('com.qezc.writer');
try {
  const customData = process.env.QEZC_USER_DATA ? String(process.env.QEZC_USER_DATA).trim() : '';
  app.setPath('userData', customData || path.join(app.getPath('appData'), 'QezcWriter'));
} catch (err) { /* ignore */ }

let mainWindow = null;
const ssh = new SshSession();

function handle(channel, fn) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : String(err) };
    }
  });
}

function validateBase(basePath) {
  const base = String(basePath || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('请先在设置中填写远程 Hugo 项目路径');
  if (!/^[A-Za-z0-9_./-]+$/.test(base) || base.includes('..') || base.includes('//')) {
    throw new Error('远程项目路径只能包含字母、数字、斜杠、点、下划线和连字符');
  }
  return base;
}

function shellQuote(value) {
  return "'" + String(value).replace(/'/g, "'\\''") + "'";
}

function toBuffer(data) {
  if (!data) throw new Error('缺少文件数据');
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof ArrayBuffer) return Buffer.from(new Uint8Array(data));
  if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  if (Array.isArray(data)) return Buffer.from(data);
  throw new Error('无效的文件数据');
}

function entryIsDirectory(entry) {
  try {
    if (entry && typeof entry.isDirectory === 'function') return entry.isDirectory();
    if (entry && entry.attrs) {
      if (typeof entry.attrs.isDirectory === 'function') return entry.attrs.isDirectory();
      if (typeof entry.attrs.isDirectory === 'boolean') return entry.attrs.isDirectory;
      if (typeof entry.attrs.mode === 'number') return (entry.attrs.mode & 0o170000) === 0o040000;
    }
  } catch (err) { /* ignore */ }
  return false;
}

function registerIpc() {
  handle('config:get', () => store.load());

  handle('config:save', (patch) => {
    const before = store.load();
    const saved = store.save(patch || {});
    const sshKeys = ['host', 'port', 'username', 'authType', 'password', 'privateKeyPath', 'passphrase'];
    if (sshKeys.some((key) => before.ssh[key] !== saved.ssh[key])) ssh.close();
    try { articles.ensureLibrary(saved.libraryPath); } catch (err) { /* 在文章列表处报错 */ }
    return saved;
  });

  handle('dialog:chooseDir', async () => {
    const cfg = store.load();
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择本地文章库目录',
      defaultPath: cfg.libraryPath,
      properties: ['openDirectory', 'createDirectory']
    });
    return res.canceled || !res.filePaths.length ? null : res.filePaths[0];
  });

  handle('dialog:chooseImages', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择要上传的图片',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif'] }]
    });
    return res.canceled ? [] : res.filePaths;
  });

  handle('dialog:chooseFile', async (title) => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: title || '选择文件',
      properties: ['openFile']
    });
    return res.canceled || !res.filePaths.length ? null : res.filePaths[0];
  });

  handle('articles:list', () => {
    const cfg = store.load();
    articles.ensureLibrary(cfg.libraryPath);
    return articles.listArticles(cfg.libraryPath);
  });

  handle('articles:read', (rel) => {
    const cfg = store.load();
    return articles.readArticle(cfg.libraryPath, rel);
  });

  handle('articles:save', (payload) => {
    const cfg = store.load();
    return articles.saveArticle(cfg.libraryPath, payload || {});
  });

  handle('articles:delete', (rel) => {
    const cfg = store.load();
    return articles.deleteArticle(cfg.libraryPath, rel);
  });

  handle('articles:deleteRemote', async (payload) => {
    const cfg = store.load();
    const root = cfg.libraryPath;
    const rel = String((payload && payload.rel) || '');
    const article = articles.readArticle(root, rel);
    const base = validateBase(cfg.ssh.basePath);
    const candidates = [];
    const addCandidate = (value) => {
      const p = String(value || '').replace(/\\/g, '/');
      if (!/^(posts|hidden)\/[^/]+\.md$/i.test(p) || p.includes('..')) return;
      if (!candidates.includes(p)) candidates.push(p);
    };
    const state = articles.readState(root);
    if (state[rel] && state[rel].remotePath) addCandidate(state[rel].remotePath);
    const slug = String((payload && payload.slug) || article.meta.slug || '').trim();
    const visibility = payload && payload.visibility ? payload.visibility : article.meta.visibility;
    if (articles.SLUG_RE.test(slug)) {
      addCandidate((visibility === 'hidden' ? 'hidden' : 'posts') + '/' + slug + '.md');
    }
    if (!candidates.length) throw new Error('无法确定服务器上的文章路径，请检查文章的 slug 是否合法');
    await ssh.connect(cfg.ssh);
    const removed = [];
    for (const remoteRel of candidates) {
      const remoteFull = base + '/content/' + remoteRel;
      const probe = await ssh.exec('test -f ' + shellQuote(remoteFull) + ' && echo __qezc_exists__', 15000);
      if (!(probe.stdout || '').includes('__qezc_exists__')) continue;
      await ssh.unlink(remoteFull);
      removed.push(remoteRel);
    }
    if (!removed.length) {
      return { removed: [], checked: candidates, buildOk: true, buildError: null, output: '' };
    }
    const result = await ssh.exec('cd ' + shellQuote(base) + ' && bash ./publish.sh', 180000);
    const buildOk = result.code === 0;
    return {
      removed,
      checked: candidates,
      buildOk,
      buildError: buildOk ? null : '服务器上的文章文件已删除，但站点构建失败：\n' + (result.output || '没有输出'),
      output: result.output || ''
    };
  });

  handle('articles:publish', async (payload) => {
    const cfg = store.load();
    const root = cfg.libraryPath;
    const rel = String((payload && payload.rel) || '');
    const article = articles.readArticle(root, rel);
    const slug = article.meta.slug;
    if (!articles.SLUG_RE.test(slug)) throw new Error('slug 不合法，无法发布');
    const base = validateBase(cfg.ssh.basePath);
    const kind = article.meta.visibility === 'hidden' ? 'hidden' : 'posts';
    const remoteRel = kind + '/' + slug + '.md';
    const raw = fs.readFileSync(articles.articlePath(root, rel), 'utf8');
    await ssh.connect(cfg.ssh);
    const mk = await ssh.exec("mkdir -p '" + base + "/content/posts' '" + base + "/content/hidden'", 20000);
    if (mk.code !== 0) throw new Error('创建远程目录失败：' + (mk.output || '未知错误'));
    await ssh.writeFile(base + '/content/' + remoteRel, Buffer.from(raw, 'utf8'));
    const state = articles.readState(root);
    const previous = state[rel] && state[rel].remotePath;
    if (previous && previous !== remoteRel) {
      try { await ssh.unlink(base + '/content/' + previous); } catch (err) { /* 旧文件不存在则忽略 */ }
    }
    state[rel] = { ...(state[rel] || {}), remotePath: remoteRel, uploadedAt: new Date().toISOString() };
    articles.writeState(root, state);
    const result = await ssh.exec("cd '" + base + "' && bash ./publish.sh", 180000);
    if (result.code !== 0) {
      throw new Error('文章文件已上传，但站点构建失败：\n' + (result.output || '没有输出'));
    }
    state[rel] = { ...(state[rel] || {}), remotePath: remoteRel, publishedAt: new Date().toISOString() };
    articles.writeState(root, state);
    const countMatch = /公开文章\s*(\d+)\s*篇/.exec(result.output || '');
    const siteUrl = cfg.siteUrl.replace(/\/+$/, '');
    return {
      output: result.output,
      remotePath: remoteRel,
      articleCount: countMatch ? Number(countMatch[1]) : null,
      url: siteUrl + '/archives/' + slug + '.html',
      visibility: article.meta.visibility
    };
  });

  handle('articles:pull', async () => {
    const cfg = store.load();
    const root = cfg.libraryPath;
    const base = validateBase(cfg.ssh.basePath);
    articles.ensureLibrary(root);
    await ssh.connect(cfg.ssh);
    const check = await ssh.exec("[ -d '" + base + "/content/posts' ] && [ -d '" + base + "/content/hidden' ] && echo ok", 20000);
    if (check.code !== 0) throw new Error('远程目录不存在，请检查设置中的远程项目路径：' + base);
    const pulled = [];
    for (const kind of ['posts', 'hidden']) {
      let entries = [];
      try { entries = await ssh.readdir(base + '/content/' + kind); } catch (err) { throw new Error('读取远程 content/' + kind + ' 失败：' + err.message); }
      for (const entry of entries || []) {
        const name = entry && entry.filename ? String(entry.filename) : '';
        if (!name || !/\.md$/i.test(name) || name.includes('/') || name.includes('\\') || entryIsDirectory(entry)) continue;
        const content = await ssh.readFile(base + '/content/' + kind + '/' + name);
        const rel = kind + '/' + name;
        fs.writeFileSync(articles.articlePath(root, rel), content);
        pulled.push(rel);
      }
    }
    const state = articles.readState(root);
    for (const rel of pulled) {
      state[rel] = { ...(state[rel] || {}), remotePath: rel, pulledAt: new Date().toISOString() };
    }
    articles.writeState(root, state);
    return { count: pulled.length, files: pulled };
  });

  handle('ssh:test', async (override) => {
    const cfg = store.load();
    const sshCfg = { ...cfg.ssh, ...(override && typeof override === 'object' ? override : {}) };
    const base = validateBase(sshCfg.basePath);
    await ssh.connect(sshCfg);
    const cmd = "cd '" + base + "' && echo \"主机: $(hostname)\" && echo \"Hugo: $(/usr/local/bin/hugo version 2>&1 | head -n 1)\" && echo \"公开文章: $(ls content/posts 2>/dev/null | wc -l) 篇 / 隐藏文章: $(ls content/hidden 2>/dev/null | wc -l) 篇\" && if [ -f publish.sh ]; then echo \"发布脚本: publish.sh 已就绪\"; else echo \"发布脚本: 未找到 publish.sh\"; exit 2; fi";
    const res = await ssh.exec(cmd, 30000);
    if (res.code !== 0) throw new Error(res.output || '连接测试失败');
    return res.output;
  });

  handle('image:upload', async (payload) => {
    const cfg = store.load();
    const buffer = toBuffer(payload && (payload.bytes || payload.buffer));
    const res = await images.uploadImage(cfg.image, { name: payload && payload.name, mime: payload && payload.mime, buffer });
    return { url: res.url };
  });

  handle('image:uploadPaths', async (paths) => {
    const cfg = store.load();
    const out = [];
    for (const filePath of Array.isArray(paths) ? paths : []) {
      try {
        const res = await images.uploadImagePath(cfg.image, filePath);
        out.push({ ok: true, url: res.url, name: path.basename(filePath) });
      } catch (err) {
        out.push({ ok: false, error: err && err.message ? err.message : String(err), name: path.basename(filePath) });
      }
    }
    return out;
  });

  handle('image:test', async (override) => {
    const cfg = store.load();
    const imageCfg = { ...cfg.image, ...(override && typeof override === 'object' ? override : {}) };
    const res = await images.testUpload(imageCfg);
    return { url: res.url };
  });

  handle('library:open', async () => {
    const cfg = store.load();
    articles.ensureLibrary(cfg.libraryPath);
    const err = await shell.openPath(cfg.libraryPath);
    if (err) throw new Error('无法打开目录：' + err);
    return true;
  });

  handle('app:openExternal', async (url) => {
    const target = String(url || '');
    if (!/^https?:\/\//i.test(target)) throw new Error('只能打开 http/https 链接');
    await shell.openExternal(target);
    return true;
  });

  ipcMain.on('articles:saveSync', (event, payload) => {
    try {
      const cfg = store.load();
      event.returnValue = { ok: true, data: articles.saveArticle(cfg.libraryPath, payload || {}) };
    } catch (err) {
      event.returnValue = { ok: false, error: err && err.message ? err.message : String(err) };
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#f3f1ec',
    title: 'QezcWriter',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

const menu = Menu.buildFromTemplate([
  { label: '文件', submenu: [{ role: 'quit', label: '退出' }] },
  { label: '编辑', submenu: [
    { role: 'undo', label: '撤销' }, { role: 'redo', label: '重做' }, { type: 'separator' },
    { role: 'cut', label: '剪切' }, { role: 'copy', label: '复制' }, { role: 'paste', label: '粘贴' }, { role: 'selectAll', label: '全选' }
  ] },
  { label: '视图', submenu: [
    { role: 'reload', label: '重新加载' }, { role: 'toggleDevTools', label: '开发者工具' }, { type: 'separator' },
    { role: 'resetZoom', label: '实际大小' }, { role: 'zoomIn', label: '放大' }, { role: 'zoomOut', label: '缩小' }
  ] }
]);
Menu.setApplicationMenu(menu);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
  app.whenReady().then(() => {
    store.init(app.getPath('userData'));
    registerIpc();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => {
    ssh.close();
    if (process.platform !== 'darwin') app.quit();
  });
  app.on('before-quit', () => { ssh.close(); });
}
