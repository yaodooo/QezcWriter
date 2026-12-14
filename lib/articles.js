const fs = require('fs');
const path = require('path');
const fm = require('./frontmatter');

const KINDS = ['posts', 'hidden'];
const SLUG_RE = /^[A-Za-z0-9_-]+$/;
const STATE_FILE = '.qezc-state.json';

function contentDir(root) {
  return path.join(root, 'content');
}

function ensureLibrary(root) {
  if (!root || !String(root).trim()) throw new Error('尚未设置本地文章库目录');
  for (const kind of KINDS) {
    fs.mkdirSync(path.join(contentDir(root), kind), { recursive: true });
  }
}

function parseRel(rel) {
  const norm = String(rel || '').replace(/\\/g, '/');
  const match = /^(posts|hidden)\/([^/]+)$/.exec(norm);
  if (!match || !match[2].toLowerCase().endsWith('.md') || match[2].includes('..')) {
    throw new Error('无效的文章路径：' + rel);
  }
  return { kind: match[1], name: match[2] };
}

function articlePath(root, rel) {
  const { kind, name } = parseRel(rel);
  return path.join(contentDir(root), kind, name);
}

function relFromParts(visibility, slug) {
  const kind = visibility === 'hidden' ? 'hidden' : 'posts';
  return kind + '/' + slug + '.md';
}

function nowIso() {
  const s = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  }).format(new Date());
  return s.replace(' ', 'T') + '+08:00';
}

function readState(root) {
  try {
    const file = path.join(root, STATE_FILE);
    if (!fs.existsSync(file)) return {};
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

function writeState(root, state) {
  try {
    fs.mkdirSync(root, { recursive: true });
    const file = path.join(root, STATE_FILE);
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, file);
  } catch (err) {
    console.error('写入同步状态失败:', err.message);
  }
}

function uniqueStrings(list) {
  const seen = new Set();
  const out = [];
  for (const raw of list || []) {
    const value = String(raw || '').trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

function cleanMeta(meta) {
  const input = meta && typeof meta === 'object' ? meta : {};
  const visibility = input.visibility === 'hidden' ? 'hidden' : 'public';
  const tag = uniqueStrings(fm.asStringArray(input.tag));
  const category = uniqueStrings(fm.asStringArray(input.category));
  const extras = {};
  if (input.extras && typeof input.extras === 'object' && !Array.isArray(input.extras)) {
    for (const key of Object.keys(input.extras)) extras[key] = input.extras[key];
  }
  const date = String(input.date || '').trim() || nowIso();
  return {
    title: String(input.title === undefined || input.title === null ? '' : input.title).trim(),
    date,
    lastmod: String(input.lastmod || '').trim() || date,
    slug: String(input.slug || '').trim(),
    description: String(input.description === undefined || input.description === null ? '' : input.description).trim(),
    visibility,
    tag,
    category,
    extras
  };
}

function listArticles(root) {
  ensureLibrary(root);
  const items = [];
  for (const kind of KINDS) {
    const dir = path.join(contentDir(root), kind);
    let names = [];
    try { names = fs.readdirSync(dir); } catch (err) { names = []; }
    for (const name of names) {
      if (!name.toLowerCase().endsWith('.md')) continue;
      const rel = kind + '/' + name;
      const full = path.join(dir, name);
      let stat;
      try { stat = fs.statSync(full); } catch (err) { continue; }
      const fallbackSlug = name.replace(/\.md$/i, '');
      let meta;
      let parseError = null;
      try {
        const raw = fs.readFileSync(full, 'utf8');
        const parsed = fm.parseFrontMatter(raw);
        meta = fm.normalizeMeta(parsed.data, fallbackSlug, rel);
      } catch (err) {
        parseError = err.message;
        meta = { title: fallbackSlug, slug: fallbackSlug, date: '', lastmod: '', description: '', visibility: kind === 'hidden' ? 'hidden' : 'public', tag: [], category: [], extras: {} };
      }
      items.push({
        rel,
        filename: name,
        title: meta.title || '(无标题)',
        slug: meta.slug || fallbackSlug,
        date: meta.date || '',
        lastmod: meta.lastmod || '',
        visibility: meta.visibility,
        tag: meta.tag,
        category: meta.category,
        description: meta.description || '',
        mtime: stat.mtimeMs,
        error: parseError
      });
    }
  }
  items.sort((a, b) => {
    const da = Date.parse(a.date || '') || a.mtime;
    const db = Date.parse(b.date || '') || b.mtime;
    return db - da;
  });
  return items;
}

function readArticle(root, rel) {
  const full = articlePath(root, rel);
  if (!fs.existsSync(full)) throw new Error('本地文章不存在：' + rel);
  const raw = fs.readFileSync(full, 'utf8');
  const parsed = fm.parseFrontMatter(raw);
  const fallbackSlug = path.basename(rel).replace(/\.md$/i, '');
  const meta = fm.normalizeMeta(parsed.data, fallbackSlug, rel);
  return { rel, meta, body: parsed.body, raw };
}

function deleteArticle(root, rel) {
  const full = articlePath(root, rel);
  if (!fs.existsSync(full)) throw new Error('本地文章不存在：' + rel);
  fs.unlinkSync(full);
  const state = readState(root);
  if (state[rel]) {
    delete state[rel];
    writeState(root, state);
  }
  return { rel };
}

function saveArticle(root, payload) {
  ensureLibrary(root);
  const input = payload && typeof payload === 'object' ? payload : {};
  const meta = cleanMeta(input.meta);
  if (!SLUG_RE.test(meta.slug)) {
    throw new Error('slug 仅支持英文字母、数字、连字符 - 和下划线 _，且不能为空');
  }
  const body = String(input.body === undefined || input.body === null ? '' : input.body);
  const raw = fm.serializeFrontMatter(meta, body);
  const oldRel = input.oldRel ? String(input.oldRel) : null;
  const newRel = relFromParts(meta.visibility, meta.slug);
  const newFull = articlePath(root, newRel);
  const oldFull = oldRel ? articlePath(root, oldRel) : null;

  if (oldRel && oldRel !== newRel && fs.existsSync(newFull)) {
    throw new Error('已存在同名的另一篇文章（' + newRel + '），请更换 slug 或可见性');
  }
  fs.mkdirSync(path.dirname(newFull), { recursive: true });
  const tmp = newFull + '.tmp';
  fs.writeFileSync(tmp, raw, 'utf8');
  fs.renameSync(tmp, newFull);
  if (oldFull && oldRel !== newRel && fs.existsSync(oldFull)) {
    try { fs.unlinkSync(oldFull); } catch (err) { console.error('删除旧文件失败:', err.message); }
  }
  if (oldRel && oldRel !== newRel) {
    const state = readState(root);
    if (state[oldRel]) {
      state[newRel] = state[oldRel];
      delete state[oldRel];
      writeState(root, state);
    }
  }
  const saved = readArticle(root, newRel);
  return { rel: newRel, meta: saved.meta, body: saved.body, raw: saved.raw, savedAt: Date.now() };
}

module.exports = {
  KINDS, SLUG_RE, ensureLibrary, listArticles, readArticle, saveArticle, deleteArticle,
  readState, writeState, relFromParts, articlePath, contentDir, nowIso, cleanMeta
};
