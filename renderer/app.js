'use strict';

const api = window.qezc;
const SLUG_RE = /^[A-Za-z0-9_-]+$/;
const THEMES = [
  { id: 'paper', name: '纸白', bg: '#f3f1ec', accent: '#2f6f62' },
  { id: 'sepia', name: '暖纸', bg: '#f0e6d2', accent: '#a8632d' },
  { id: 'pine', name: '松绿', bg: '#eef3ee', accent: '#2f7d52' },
  { id: 'ocean', name: '海盐', bg: '#edf3f8', accent: '#1f6fa8' },
  { id: 'rose', name: '樱粉', bg: '#f9eff1', accent: '#be5b7b' },
  { id: 'dusk', name: '暮色', bg: '#15171c', accent: '#82aaff' },
  { id: 'midnight', name: '午夜蓝', bg: '#0e1626', accent: '#63a4ff' }
];

const SYNTAX = [
  { key: 'h1', name: '一级标题', sample: '# 标题', insert: '# 标题', select: '标题' },
  { key: 'h2', name: '二级标题', sample: '## 标题', insert: '## 标题', select: '标题' },
  { key: 'h3', name: '三级标题', sample: '### 标题', insert: '### 标题', select: '标题' },
  { key: 'bold', name: '粗体', sample: '**粗体文字**', insert: '**粗体文字**', select: '粗体文字' },
  { key: 'italic', name: '斜体', sample: '*斜体文字*', insert: '*斜体文字*', select: '斜体文字' },
  { key: 'strike', name: '删除线', sample: '~~删除线~~', insert: '~~删除线~~', select: '删除线' },
  { key: 'quote', name: '引用', sample: '> 引用内容', insert: '> 引用内容', select: '引用内容' },
  { key: 'code', name: '行内代码', sample: '`代码`', insert: '`代码`', select: '代码' },
  { key: 'codeblock', name: '代码块', sample: '```js\nconsole.log("hi")\n```', insert: '```js\nconsole.log("hi")\n```', select: 'console.log("hi")' },
  { key: 'link', name: '链接', sample: '[链接文字](https://example.com)', insert: '[链接文字](https://example.com)', select: '链接文字' },
  { key: 'image', name: '图片', sample: '![图片描述](https://...)', insert: '![图片描述](https://example.com/image.png)', select: '图片描述' },
  { key: 'ul', name: '无序列表', sample: '- 列表项', insert: '- 列表项一\n- 列表项二', select: '列表项一' },
  { key: 'ol', name: '有序列表', sample: '1. 列表项', insert: '1. 列表项一\n2. 列表项二', select: '列表项一' },
  { key: 'task', name: '任务列表', sample: '- [ ] 待办事项', insert: '- [ ] 待办事项\n- [x] 已完成事项', select: '待办事项' },
  { key: 'table', name: '表格', sample: '| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |', insert: '| 列 1 | 列 2 | 列 3 |\n| --- | --- | --- |\n| 内容 | 内容 | 内容 |', select: '列 1' },
  { key: 'hr', name: '分割线', sample: '---', insert: '---', select: null },
  { key: 'html', name: '内嵌 HTML', sample: '<span style="color:red">文字</span>', insert: '<span style="color:red">文字</span>', select: '文字' }
];

const $ = (id) => document.getElementById(id);

const els = {
  sidebar: document.querySelector('.sidebar'),
  workspace: $('workspace'),
  saveStatus: $('save-status'),
  saveStatusText: $('save-status-text'),
  themeDropdown: $('theme-dropdown'),
  themeDot: $('theme-dot'),
  themeMenu: $('theme-menu'),
  btnTheme: $('btn-theme'),
  btnHelp: $('btn-help'),
  btnSettings: $('btn-settings'),
  btnPublish: $('btn-publish'),
  btnNew: $('btn-new'),
  btnSync: $('btn-sync'),
  searchInput: $('search-input'),
  filters: $('filters'),
  articleList: $('article-list'),
  btnOpenLib: $('btn-open-lib'),
  emptyState: $('empty-state'),
  emptyNew: $('empty-new'),
  emptySync: $('empty-sync'),
  editorPane: $('editor-pane'),
  editorInner: $('editor-inner'),
  editorWrap: $('editor-wrap'),
  editorTextarea: $('editor'),
  title: $('meta-title'),
  slug: $('meta-slug'),
  date: $('meta-date'),
  tags: $('meta-tags'),
  category: $('meta-category'),
  desc: $('meta-description'),
  metaExtra: $('meta-extra'),
  btnMoreMeta: $('btn-more-meta'),
  btnDeleteArticle: $('btn-delete-article'),
  visibilityToggle: $('visibility-toggle'),
  metaUrl: $('meta-url'),
  slugHint: $('slug-hint'),
  toolbar: $('toolbar'),
  preview: $('preview'),
  previewScroll: $('preview-scroll'),
  stats: $('stats'),
  statusMsg: $('status-msg'),
  settingsModal: $('settings-modal'),
  helpModal: $('help-modal'),
  errorModal: $('error-modal'),
  errorTitle: $('error-title'),
  errorMessage: $('error-message'),
  deleteModal: $('delete-modal'),
  deleteTitle: $('delete-article-title'),
  deleteLocalPath: $('delete-local-path'),
  deleteRemotePath: $('delete-remote-path'),
  deleteRemoteCheck: $('delete-remote-check'),
  deleteRemoteHint: $('delete-remote-hint'),
  deleteNote: $('delete-note'),
  btnConfirmDelete: $('btn-confirm-delete'),
  btnCancelDelete: $('btn-cancel-delete'),
  helpGrid: $('help-grid'),
  setSite: $('set-site'),
  setSshHost: $('set-ssh-host'),
  setSshPort: $('set-ssh-port'),
  setSshUser: $('set-ssh-user'),
  setSshAuthType: $('set-ssh-authtype'),
  setSshPassword: $('set-ssh-password'),
  setSshKeyPath: $('set-ssh-keypath'),
  setSshPassphrase: $('set-ssh-passphrase'),
  setSshBase: $('set-ssh-base'),
  btnChooseKey: $('btn-choose-key'),
  btnTestSsh: $('btn-test-ssh'),
  sshTestResult: $('ssh-test-result'),
  setImgBase: $('set-img-base'),
  setImgAuthMode: $('set-img-authmode'),
  setImgAuth: $('set-img-auth'),
  setImgChannel: $('set-img-channel'),
  setImgChannelName: $('set-img-channelname'),
  setImgFolder: $('set-img-folder'),
  btnTestImage: $('btn-test-image'),
  imgTestResult: $('img-test-result'),
  setLibPath: $('set-lib-path'),
  btnChooseLib: $('btn-choose-lib'),
  btnSaveSettings: $('btn-save-settings'),
  toastContainer: $('toast-container')
};

const state = {
  config: null,
  articles: [],
  current: null,
  editor: null,
  dirty: false,
  revision: 0,
  saveSeq: 0,
  saveTimer: null,
  savingPromise: null,
  suppressChange: false,
  previewTimer: null,
  search: '',
  filter: 'all',
  theme: 'paper',
  layout: 'split',
  publishing: false,
  syncing: false,
  deleting: false,
  lastSaveError: ''
};

let md = null;

/* ---------------- Utilities ---------------- */
function pad2(n) { return String(n).padStart(2, '0'); }

function fmtTime(date) {
  const d = date || new Date();
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
}

function nowISO() {
  const s = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  }).format(new Date());
  return s.replace(' ', 'T') + '+08:00';
}

function escapeHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function baseNameNoExt(name) {
  return String(name || 'image').replace(/\.[^.]+$/, '') || 'image';
}

function toDateInputValue(dateStr) {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?/.exec(String(dateStr || ''));
  if (!m) return '';
  return m[1] + 'T' + m[2] + ':' + (m[3] || '00');
}

function normalizeDateInput(value) {
  let v = String(value || '').trim();
  if (!v) return nowISO();
  v = v.replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) v += ':00';
  if (!/\d{2}:\d{2}:\d{2}$/.test(v)) return nowISO();
  return v + '+08:00';
}

function formatListDate(item) {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(item.date || '');
  if (m) return m[1];
  if (item.mtime) {
    const d = new Date(item.mtime);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  return '';
}

function splitList(str) {
  return String(str || '').split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
}

/* ---------------- Toasts / modals ---------------- */
function toast(message, type, opts) {
  const options = opts || {};
  const container = els.toastContainer;
  while (container.children.length >= 4) container.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  const text = document.createElement('div');
  text.className = 'toast-text';
  text.textContent = message;
  el.appendChild(text);
  if (options.actionLabel && options.onAction) {
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'toast-action';
    action.textContent = options.actionLabel;
    action.addEventListener('click', () => { try { options.onAction(); } finally { el.remove(); } });
    el.appendChild(action);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.textContent = '✕';
  close.addEventListener('click', () => el.remove());
  el.appendChild(close);
  container.appendChild(el);
  const ttl = options.ttl !== undefined ? options.ttl : (type === 'error' ? 9000 : 4200);
  if (ttl > 0) {
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 220);
    }, ttl);
  }
  return el;
}

function openModal(id) { const el = document.getElementById(id); if (el) el.hidden = false; }
function closeModal(id) { const el = document.getElementById(id); if (el) el.hidden = true; }
function closeTopModal() {
  const open = Array.from(document.querySelectorAll('.modal-overlay')).filter((el) => !el.hidden);
  if (open.length) {
    const top = open[open.length - 1];
    if (top.id === 'delete-modal' && state.deleting) return true;
    top.hidden = true;
    return true;
  }
  return false;
}
function showError(title, message) {
  els.errorTitle.textContent = title || '出错了';
  els.errorMessage.textContent = String(message || '未知错误');
  openModal('error-modal');
}

/* ---------------- Markdown preview ---------------- */
function initMarkdown() {
  md = window.markdownit({
    html: true,
    linkify: true,
    breaks: false,
    typographer: false,
    highlight(str, lang) {
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      if (window.hljs && lang && window.hljs.getLanguage(lang)) {
        try {
          return '<pre class="hljs"><code>' + window.hljs.highlight(str, { language: lang, ignoreIllegals: true }).value + '</code></pre>';
        } catch (err) { /* fall through */ }
      }
      return '<pre class="hljs"><code>' + esc(str) + '</code></pre>';
    }
  });
}

function resolvePreviewUrl(url, base) {
  if (!url) return url;
  if (/^(https?:|data:|blob:|file:|mailto:|tel:|#)/i.test(url)) return url;
  if (!base) return url;
  if (url.startsWith('//')) return 'https:' + url;
  if (url.startsWith('/')) return base + url;
  return base + '/' + url.replace(/^\.\//, '');
}

function renderPreview() {
  if (!els.preview || !md) return;
  if (!state.current) {
    els.preview.innerHTML = '<div class="preview-empty">打开或新建一篇文章后，这里会实时显示 Markdown 预览。</div>';
    return;
  }
  const body = state.editor ? state.editor.getValue() : '';
  if (!body.trim()) {
    els.preview.innerHTML = '<div class="preview-empty">还没有内容。在左侧写下第一行 Markdown，这里会实时显示预览。</div>';
    return;
  }
  let html;
  try {
    html = md.render(body);
  } catch (err) {
    els.preview.textContent = '预览渲染失败：' + err.message;
    return;
  }
  els.preview.innerHTML = html;
  const base = (state.config && state.config.siteUrl) || '';
  els.preview.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src) img.setAttribute('src', resolvePreviewUrl(src, base));
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
  });
  els.preview.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href');
    if (href) a.setAttribute('href', resolvePreviewUrl(href, base));
    a.setAttribute('rel', 'noopener noreferrer');
  });
}

function schedulePreview() {
  clearTimeout(state.previewTimer);
  state.previewTimer = setTimeout(() => { state.previewTimer = null; renderPreview(); }, 110);
}

/* ---------------- CodeMirror ---------------- */
function markdownHint(cm) {
  const cur = cm.getCursor();
  const text = cm.getLine(cur.line).slice(0, cur.ch);
  const m = /([a-zA-Z!]+)$/.exec(text);
  const word = m ? m[1].toLowerCase() : '';
  const from = CodeMirror.Pos(cur.line, cur.ch - (m ? m[1].length : 0));
  const list = SYNTAX.filter((s) => !word || s.key.startsWith(word) || s.name.toLowerCase().includes(word)).map((s) => ({
    text: s.insert,
    displayText: s.name + '  ' + s.sample.replace(/\n/g, ' ⏎ '),
    hint: s
  }));
  return { list, from, to: cur };
}

function initEditor() {
  const cm = CodeMirror.fromTextArea(els.editorTextarea, {
    mode: { name: 'markdown', xml: true },
    theme: 'qezc',
    lineNumbers: true,
    lineWrapping: true,
    indentUnit: 2,
    tabSize: 2,
    indentWithTabs: false,
    autoCloseBrackets: true,
    styleActiveLine: true,
    placeholder: '在这里开始写 Markdown…',
    extraKeys: {
      'Ctrl-S': () => { saveNow({ manual: true }); },
      'Cmd-S': () => { saveNow({ manual: true }); },
      'Ctrl-B': () => wrapSelection('**', '**', '粗体文字'),
      'Cmd-B': () => wrapSelection('**', '**', '粗体文字'),
      'Ctrl-I': () => wrapSelection('*', '*', '斜体文字'),
      'Cmd-I': () => wrapSelection('*', '*', '斜体文字'),
      'Ctrl-Space': (editor) => { editor.showHint({ hint: markdownHint, completeSingle: false }); },
      'Ctrl-Enter': () => { publishCurrent(); },
      'Cmd-Enter': () => { publishCurrent(); },
      'Tab': (editor) => {
        if (editor.somethingSelected()) editor.indentSelection('add');
        else editor.replaceSelection('  ', 'end');
      },
      'Shift-Tab': (editor) => { editor.indentSelection('subtract'); }
    }
  });
  state.editor = cm;
  cm.on('change', () => {
    if (state.suppressChange) return;
    markDirty();
    schedulePreview();
    updateStats();
  });
}

function updateStats() {
  if (!state.editor || !state.current) { els.stats.textContent = ''; return; }
  const text = state.editor.getValue();
  const chars = text.replace(/\s/g, '').length;
  const lines = text ? text.split('\n').length : 0;
  const minutes = Math.max(1, Math.ceil(chars / 400));
  els.stats.textContent = '字数 ' + chars + ' · 行数 ' + lines + ' · 约 ' + minutes + ' 分钟';
}

function wrapSelection(before, after, placeholder) {
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const sel = cm.getSelection();
  if (sel) {
    if (sel.startsWith(before) && sel.endsWith(after) && sel.length >= before.length + after.length) {
      cm.replaceSelection(sel.slice(before.length, sel.length - after.length));
      return;
    }
    cm.replaceSelection(before + sel + after);
    return;
  }
  const start = cm.indexFromPos(cm.getCursor('from'));
  cm.replaceSelection(before + placeholder + after);
  const a = cm.posFromIndex(start + before.length);
  const b = cm.posFromIndex(start + before.length + placeholder.length);
  cm.setSelection(a, b);
}

function formatHeading(level) {
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const from = cm.getCursor('from');
  const to = cm.getCursor('to');
  const start = Math.min(from.line, to.line);
  const end = Math.max(from.line, to.line);
  const prefix = '#'.repeat(level) + ' ';
  const re = new RegExp('^#{' + level + '}\\s+');
  for (let lineNo = end; lineNo >= start; lineNo--) {
    const text = cm.getLine(lineNo);
    const stripped = text.replace(/^#{1,6}\s+/, '');
    let next;
    if (re.test(text)) next = stripped;
    else next = stripped.trim() ? prefix + stripped : prefix;
    if (next !== text) cm.replaceRange(next, { line: lineNo, ch: 0 }, { line: lineNo, ch: text.length });
  }
}

function formatLines(kind) {
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const from = cm.getCursor('from');
  const to = cm.getCursor('to');
  const start = Math.min(from.line, to.line);
  const end = Math.max(from.line, to.line);
  let counter = 0;
  for (let lineNo = start; lineNo <= end; lineNo++) {
    const text = cm.getLine(lineNo);
    if (!text.trim() && start !== end) continue;
    let next = text;
    if (kind === 'quote') {
      if (!/^\s*>\s?/.test(text)) next = '> ' + text;
    } else if (kind === 'ul') {
      if (!/^\s*[-*+]\s+/.test(text)) next = '- ' + text;
    } else if (kind === 'task') {
      if (/^\s*[-*+]\s+\[[ xX]\]\s+/.test(text)) next = text;
      else if (/^\s*[-*+]\s+/.test(text)) next = text.replace(/^(\s*)[-*+]\s+/, '$1- [ ] ');
      else next = '- [ ] ' + text;
    } else if (kind === 'ol') {
      counter++;
      const m = /^(\s*)\d+\.\s+(.*)$/.exec(text);
      if (m) next = m[1] + counter + '. ' + m[2];
      else next = counter + '. ' + text;
    }
    if (next !== text) cm.replaceRange(next, { line: lineNo, ch: 0 }, { line: lineNo, ch: text.length });
  }
}

function formatCodeBlock() {
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const sel = cm.getSelection();
  if (sel) { cm.replaceSelection('```\n' + sel + '\n```'); return; }
  insertSnippetRaw('```\n代码\n```', '代码');
}

function insertSnippetRaw(text, selectText) {
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const from = cm.getCursor('from');
  const startIdx = cm.indexFromPos(from);
  const line = cm.getLine(from.line);
  let prefix = '';
  if (text.includes('\n') && line.trim().length) prefix = '\n\n';
  cm.replaceSelection(prefix + text);
  if (selectText) {
    const rel = (prefix + text).indexOf(selectText);
    if (rel >= 0) {
      cm.setSelection(cm.posFromIndex(startIdx + rel), cm.posFromIndex(startIdx + rel + selectText.length));
    }
  }
}

function insertBlockElement(text) {
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const cur = cm.getCursor('from');
  const line = cm.getLine(cur.line);
  const prefix = line.trim().length ? '\n\n' : '';
  cm.replaceSelection(prefix + text);
}

function applySnippet(item) {
  if (!item) return;
  if (!state.current) { toast('请先新建或打开一篇文章', 'info'); return; }
  const cm = state.editor;
  if (!cm) return;
  cm.focus();
  const sel = cm.getSelection();
  if (sel && !item.insert.includes('\n') && item.select) {
    const idx = item.insert.indexOf(item.select);
    if (idx >= 0) {
      const before = item.insert.slice(0, idx);
      const after = item.insert.slice(idx + item.select.length);
      cm.replaceSelection(before + sel + after);
      return;
    }
  }
  insertSnippetRaw(item.insert, item.select);
}

function handleToolbarAction(action) {
  const item = SYNTAX.find((s) => s.key === action);
  switch (action) {
    case 'h1': formatHeading(1); break;
    case 'h2': formatHeading(2); break;
    case 'h3': formatHeading(3); break;
    case 'bold': wrapSelection('**', '**', '粗体文字'); break;
    case 'italic': wrapSelection('*', '*', '斜体文字'); break;
    case 'strike': wrapSelection('~~', '~~', '删除线'); break;
    case 'quote': formatLines('quote'); break;
    case 'code': wrapSelection('`', '`', '代码'); break;
    case 'codeblock': formatCodeBlock(); break;
    case 'link': applySnippet(item); break;
    case 'image': uploadViaDialog(); break;
    case 'table': applySnippet(item); break;
    case 'ul': formatLines('ul'); break;
    case 'ol': formatLines('ol'); break;
    case 'task': formatLines('task'); break;
    case 'hr': insertBlockElement('---'); break;
    default:
      if (item) applySnippet(item);
  }
}

/* ---------------- Meta / article state ---------------- */
function collectMeta() {
  const base = state.current ? state.current.meta : {};
  const visibility = base.visibility === 'hidden' ? 'hidden' : 'public';
  const date = els.date.value ? normalizeDateInput(els.date.value) : (base.date || nowISO());
  return {
    ...base,
    title: els.title.value.trim(),
    slug: els.slug.value.trim(),
    date,
    lastmod: base.lastmod || date,
    visibility,
    description: els.desc.value.trim(),
    tag: splitList(els.tags.value),
    category: splitList(els.category.value),
    extras: base.extras || {}
  };
}

function setVisibilityUI(vis) {
  els.visibilityToggle.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.vis === vis);
  });
}

function updateMoreMetaButton() {
  els.btnMoreMeta.textContent = els.metaExtra.hidden ? '更多设置 ▾' : '收起设置 ▴';
}

function updateUrlPreview() {
  if (!state.current) return;
  const slug = els.slug.value.trim();
  const base = (state.config && state.config.siteUrl) || '';
  els.metaUrl.textContent = base ? base + '/archives/' + (slug || '...') + '.html' : '请先在设置中填写站点地址';
  let hint = '';
  if (!SLUG_RE.test(slug)) {
    hint = '（slug 仅支持字母、数字、-、_）';
  } else {
    const vis = state.current.meta.visibility;
    const conflict = state.articles.find((a) => a.rel !== state.current.rel && a.slug === slug && a.visibility === vis);
    if (conflict) hint = '（已存在同名文章）';
  }
  els.slugHint.textContent = hint;
}

function setSaveStatus(text, kind) {
  els.saveStatus.className = 'save-status' + (kind ? ' ' + kind : '');
  els.saveStatusText.textContent = text;
}

function onMetaInput() {
  if (state.suppressChange || !state.current) return;
  state.current.meta = collectMeta();
  updateUrlPreview();
  const title = els.title.value.trim();
  document.title = (title || '无标题') + ' · QezcWriter';
  markDirty();
}

function markDirty() {
  state.revision++;
  state.dirty = true;
  setSaveStatus('未保存', 'dirty');
  scheduleSave();
}

function scheduleSave() {
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    state.saveTimer = null;
    saveNow({ manual: false });
  }, 700);
}

/* ---------------- Saving ---------------- */
async function saveNow(opts) {
  const options = opts || {};
  if (!state.current) return true;
  if (state.savingPromise) {
    await state.savingPromise.catch(() => {});
    if (state.savingPromise) return true;
    if (!state.dirty) {
      if (options.manual) toast('已保存', 'success', { ttl: 1200 });
      return true;
    }
  }
  if (!state.current) return true;
  clearTimeout(state.saveTimer);
  state.saveTimer = null;
  const meta = collectMeta();
  state.current.meta = meta;
  if (!SLUG_RE.test(meta.slug)) {
    setSaveStatus('slug 格式无效（仅支持字母、数字、-、_）', 'error');
    if (options.manual) toast('slug 格式无效：仅支持字母、数字、- 和 _', 'error');
    return false;
  }
  const body = state.editor.getValue();
  const oldRel = state.current.rel;
  const rev = state.revision;
  const seq = ++state.saveSeq;
  setSaveStatus('保存中…', 'saving');
  const task = (async () => {
    try {
      const res = await api.saveArticle({ oldRel, meta, body });
      if (state.current) {
        state.current.rel = res.rel;
        state.current.meta.lastmod = res.meta.lastmod;
      }
      state.lastSaveError = '';
      if (seq === state.saveSeq) {
        if (state.revision === rev) {
          state.dirty = false;
          setSaveStatus('已保存 ' + fmtTime(), 'saved');
        } else {
          state.dirty = true;
          scheduleSave();
        }
      }
      await refreshList();
      if (options.manual) toast('已保存', 'success', { ttl: 1200 });
      return true;
    } catch (err) {
      state.lastSaveError = err.message;
      if (seq === state.saveSeq) setSaveStatus('保存失败：' + err.message, 'error');
      if (options.manual) toast('保存失败：' + err.message, 'error');
      return false;
    }
  })();
  state.savingPromise = task;
  try {
    return await task;
  } finally {
    if (state.savingPromise === task) state.savingPromise = null;
  }
}

async function flushSave() {
  if (!state.current || !state.dirty) return true;
  return await saveNow({ manual: false });
}

/* ---------------- Article list ---------------- */
async function refreshList() {
  try {
    state.articles = await api.listArticles();
  } catch (err) {
    state.articles = [];
    toast('读取本地文章库失败：' + err.message, 'error');
  }
  renderList();
}

function renderList() {
  const listEl = els.articleList;
  listEl.innerHTML = '';
  const q = state.search.trim().toLowerCase();
  const items = state.articles.filter((a) => {
    if (state.filter !== 'all' && a.visibility !== state.filter) return false;
    if (!q) return true;
    const hay = [a.title, a.slug, (a.tag || []).join(' '), (a.category || []).join(' '), a.description || ''].join(' ').toLowerCase();
    return hay.includes(q);
  });
  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'list-empty';
    empty.textContent = state.articles.length ? '没有匹配的文章' : '还没有本地文章。\n点击上方「新建文章」，或从服务器同步现有文章。';
    listEl.appendChild(empty);
    return;
  }
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'article-item' + (state.current && state.current.rel === item.rel ? ' active' : '');
    btn.dataset.rel = item.rel;
    const title = document.createElement('div');
    title.className = 'article-item-title';
    title.textContent = item.title || '(无标题)';
    const meta = document.createElement('div');
    meta.className = 'article-item-meta';
    const dateTxt = document.createElement('span');
    dateTxt.textContent = formatListDate(item);
    meta.appendChild(dateTxt);
    if (item.visibility === 'hidden') {
      const badge = document.createElement('span');
      badge.className = 'badge hidden';
      badge.textContent = '隐藏';
      meta.appendChild(badge);
    }
    if (item.error) {
      const badge = document.createElement('span');
      badge.className = 'badge error';
      badge.textContent = '解析异常';
      badge.title = item.error;
      meta.appendChild(badge);
    }
    btn.appendChild(title);
    btn.appendChild(meta);
    listEl.appendChild(btn);
  }
}

/* ---------------- Article UI ---------------- */
function showEditor() {
  els.workspace.classList.remove('no-article');
  els.emptyState.hidden = true;
  els.editorInner.hidden = false;
  requestAnimationFrame(() => { if (state.editor) state.editor.refresh(); });
}

function showEmptyState() {
  state.current = null;
  state.dirty = false;
  clearTimeout(state.saveTimer);
  els.workspace.classList.add('no-article');
  els.emptyState.hidden = false;
  els.editorInner.hidden = true;
  els.stats.textContent = '';
  els.statusMsg.textContent = '';
  document.title = 'QezcWriter · 本地 Markdown 写作台';
  setSaveStatus('就绪', 'idle');
  if (state.editor) {
    state.suppressChange = true;
    state.editor.setValue('');
    state.editor.clearHistory();
    state.suppressChange = false;
  }
  renderPreview();
  renderList();
}

function applyArticleToUI(art, opts) {
  const options = opts || {};
  const meta = art.meta || {};
  state.suppressChange = true;
  try {
    els.title.value = meta.title || '';
    els.slug.value = meta.slug || '';
    els.date.value = toDateInputValue(meta.date);
    els.tags.value = (meta.tag || []).join(', ');
    els.category.value = (meta.category || []).join(', ');
    els.desc.value = meta.description || '';
    setVisibilityUI(meta.visibility === 'hidden' ? 'hidden' : 'public');
    els.metaExtra.hidden = !options.openExtra;
    updateMoreMetaButton();
    updateUrlPreview();
    state.editor.setValue(art.body || '');
  } finally {
    state.suppressChange = false;
  }
  state.editor.clearHistory();
  state.editor.setCursor({ line: 0, ch: 0 });
  state.editor.scrollTo(0, 0);
  renderPreview();
  updateStats();
  els.previewScroll.scrollTop = 0;
  document.title = ((meta.title || '').trim() || '无标题') + ' · QezcWriter';
}

async function openArticle(rel, opts) {
  const options = opts || {};
  if (!options.skipFlush && state.current && state.current.rel !== rel) {
    const ok = await flushSave();
    if (!ok) { toast('当前文章未能保存，已取消切换', 'error'); return; }
  }
  try {
    const art = await api.readArticle(rel);
    state.current = { rel: art.rel, meta: art.meta, body: art.body };
    state.dirty = false;
    state.revision = 0;
    showEditor();
    applyArticleToUI(art, { openExtra: !!options.extraOpen });
    setSaveStatus('已保存', 'saved');
    renderList();
    if (options.focusTitle) {
      els.title.focus();
      els.title.select();
    } else if (state.editor) {
      state.editor.focus();
    }
  } catch (err) {
    toast('打开文章失败：' + err.message, 'error');
  }
}

async function newArticle() {
  if (state.current && !(await flushSave())) {
    toast('当前文章未能保存，无法新建文章', 'error');
    return;
  }
  const date = nowISO();
  const stamp = date.slice(0, 19).replace(/[-:T]/g, '');
  let slug = 'post-' + stamp;
  let n = 2;
  while (state.articles.some((a) => a.slug === slug && a.visibility === 'public')) { slug = 'post-' + stamp + '-' + n; n++; }
  const meta = {
    title: '无标题文章', date, lastmod: date, slug,
    description: '', visibility: 'public', tag: [], category: [], extras: {}
  };
  try {
    const res = await api.saveArticle({ oldRel: null, meta, body: '' });
    await refreshList();
    await openArticle(res.rel, { skipFlush: true, extraOpen: true, focusTitle: true });
    setSaveStatus('已保存', 'saved');
  } catch (err) {
    toast('新建文章失败：' + err.message, 'error');
  }
}

function remoteRelFromMeta(meta) {
  const m = meta || {};
  const kind = m.visibility === 'hidden' ? 'hidden' : 'posts';
  const slug = String(m.slug || '').trim();
  return kind + '/' + slug + '.md';
}

function updateDeleteModalState() {
  if (!els.deleteRemoteCheck || state.deleting) return;
  const remote = !!els.deleteRemoteCheck.checked;
  els.deleteNote.textContent = remote
    ? '将同时删除服务器文件并重新构建站点（需要 SSH 连接）'
    : '当前仅删除本地文件，不会影响服务器上已发布的内容';
  els.btnConfirmDelete.textContent = remote ? '删除本地和服务器文章' : '删除本地文章';
}

async function deleteCurrent() {
  if (!state.current || state.deleting) return;
  if (state.publishing || state.syncing) { toast('当前正在发布或同步，请稍后再试', 'info'); return; }
  const meta = state.current.meta || {};
  const title = String(meta.title || '').trim() || '(无标题文章)';
  const rel = state.current.rel;
  const slugOk = SLUG_RE.test(String(meta.slug || '').trim());
  els.deleteTitle.textContent = title;
  els.deleteLocalPath.textContent = 'content/' + rel;
  els.deleteRemotePath.textContent = slugOk ? 'content/' + remoteRelFromMeta(meta) : '（slug 不合法，无法确定服务器路径）';
  els.deleteRemoteCheck.checked = false;
  els.deleteRemoteCheck.disabled = false;
  els.btnCancelDelete.disabled = false;
  els.btnConfirmDelete.disabled = false;
  state.deleting = false;
  updateDeleteModalState();
  openModal('delete-modal');
  els.btnCancelDelete.focus();
}

async function confirmDelete() {
  if (!state.current || state.deleting) return;
  const remote = !!els.deleteRemoteCheck.checked;
  state.deleting = true;
  els.deleteRemoteCheck.disabled = true;
  els.btnCancelDelete.disabled = true;
  els.btnConfirmDelete.disabled = true;
  els.btnConfirmDelete.textContent = remote ? '正在删除并构建…' : '删除中…';
  els.deleteNote.textContent = remote ? '正在连接服务器并删除远程文章…' : '正在删除本地文件…';

  let remoteRes = null;
  let failure = null;
  let oldIndex = 0;
  try {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    if (state.savingPromise) { try { await state.savingPromise; } catch (err) { /* ignore */ } }
    if (!state.current) throw new Error('当前文章已不存在');
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    const rel = state.current.rel;
    const meta = state.current.meta || {};
    if (remote) {
      remoteRes = await api.deleteRemoteArticle({
        rel,
        slug: String(meta.slug || '').trim(),
        visibility: meta.visibility === 'hidden' ? 'hidden' : 'public'
      });
      const removedCount = remoteRes && Array.isArray(remoteRes.removed) ? remoteRes.removed.length : 0;
      els.deleteNote.textContent = removedCount
        ? '服务器文章已删除，正在清理本地文件…'
        : '服务器上未找到对应文件，继续删除本地文件…';
    }
    oldIndex = state.articles.findIndex((a) => a.rel === rel);
    state.dirty = false;
    state.revision++;
    await api.deleteArticle(rel);
  } catch (err) {
    failure = err;
  }

  state.deleting = false;
  els.deleteRemoteCheck.disabled = false;
  els.btnCancelDelete.disabled = false;
  els.btnConfirmDelete.disabled = false;
  if (failure) {
    updateDeleteModalState();
    toast('删除失败：' + failure.message, 'error');
    showError('删除失败', failure.message);
    return;
  }

  closeModal('delete-modal');
  state.current = null;
  await refreshList();
  let next = null;
  if (state.articles.length) {
    const idx = oldIndex >= 0 ? Math.min(oldIndex, state.articles.length - 1) : 0;
    next = state.articles[idx];
  }
  if (next) await openArticle(next.rel, { skipFlush: true });
  else showEmptyState();

  const removed = remoteRes && Array.isArray(remoteRes.removed) ? remoteRes.removed : [];
  if (!remote) {
    toast('文章已删除', 'success');
  } else if (!removed.length) {
    toast('文章已删除（服务器上未找到对应文件）', 'success');
  } else if (remoteRes.buildOk === false) {
    toast('文章已删除（服务器文件已删除，但站点构建失败）', 'error');
    showError('站点构建失败', remoteRes.buildError || '服务器上的文章文件已删除，但执行 publish.sh 失败，请登录服务器手动重新构建站点。');
  } else {
    toast('文章已删除（含服务器文件，站点已重新构建）', 'success');
  }
}

async function syncFromServer() {
  if (state.syncing) return;
  if (state.articles.length > 0 && !window.confirm('将从服务器下载全部文章，并覆盖本地同名文章（本地独有的文章会保留）。\n\n确定继续吗？')) return;
  if (state.current && !(await flushSave())) {
    toast('当前文章未能保存，已取消同步', 'error');
    return;
  }
  state.syncing = true;
  els.btnSync.disabled = true;
  els.emptySync.disabled = true;
  els.btnSync.textContent = '同步中…';
  els.statusMsg.textContent = '正在从服务器同步文章…';
  try {
    const res = await api.pullArticles();
    await refreshList();
    const currentRel = state.current ? state.current.rel : null;
    if (currentRel && state.articles.some((a) => a.rel === currentRel)) {
      await openArticle(currentRel, { skipFlush: true, force: true });
    } else if (state.articles.length) {
      await openArticle(state.articles[0].rel, { skipFlush: true });
    } else {
      showEmptyState();
    }
    els.statusMsg.textContent = '';
    toast('已同步 ' + res.count + ' 篇文章', 'success');
  } catch (err) {
    els.statusMsg.textContent = '';
    toast('同步失败', 'error');
    showError('同步失败', err.message);
  } finally {
    state.syncing = false;
    els.btnSync.disabled = false;
    els.emptySync.disabled = false;
    els.btnSync.textContent = '⟳ 从服务器同步';
  }
}

/* ---------------- Publish ---------------- */
function setPublishingUI(on) {
  els.btnPublish.disabled = on;
  els.btnPublish.textContent = on ? '发布中…' : '一键发布';
}

async function publishCurrent() {
  if (state.publishing) return;
  if (!state.current) { toast('请先新建或打开一篇文章', 'info'); return; }
  const meta = collectMeta();
  if (!meta.title.trim()) { toast('请先填写文章标题', 'error'); els.title.focus(); return; }
  if (!SLUG_RE.test(meta.slug)) { toast('slug 格式无效：仅支持字母、数字、- 和 _', 'error'); els.slug.focus(); return; }
  const conflict = state.articles.find((a) => a.rel !== state.current.rel && a.slug === meta.slug && a.visibility === meta.visibility);
  if (conflict) { toast('已存在同名的另一篇文章，请先修改 slug 或可见性', 'error'); els.slug.focus(); return; }
  state.publishing = true;
  setPublishingUI(true);
  els.statusMsg.textContent = '正在保存并发布到服务器…';
  try {
    state.current.meta = { ...meta, lastmod: nowISO() };
    const ok = await saveNow({ manual: false });
    if (!ok) throw new Error('本地保存失败：' + (state.lastSaveError || '请检查 slug 或本地磁盘'));
    if (state.dirty) {
      const ok2 = await saveNow({ manual: false });
      if (!ok2) throw new Error('本地保存失败：' + (state.lastSaveError || '请检查 slug 或本地磁盘'));
    }
    const res = await api.publishArticle({ rel: state.current.rel });
    els.statusMsg.textContent = '已发布 ' + fmtTime() + ' · 公开文章 ' + (res.articleCount != null ? res.articleCount : '?') + ' 篇';
    toast(res.visibility === 'hidden' ? '已发布（隐藏文章，不会出现在公开列表）' : '发布成功', 'success', {
      ttl: 10000,
      actionLabel: '打开文章',
      onAction: () => { api.openExternal(res.url).catch((err) => toast(err.message, 'error')); }
    });
  } catch (err) {
    els.statusMsg.textContent = '';
    showError('发布失败', err.message);
  } finally {
    state.publishing = false;
    setPublishingUI(false);
  }
}

/* ---------------- Image upload ---------------- */
async function uploadViaDialog() {
  if (!state.current) { toast('请先新建或打开一篇文章', 'info'); return; }
  try {
    const paths = await api.chooseImages();
    if (!paths || !paths.length) return;
    await uploadPaths(paths);
  } catch (err) {
    toast('选择图片失败：' + err.message, 'error');
  }
}

async function uploadPaths(paths) {
  if (!state.current) { toast('请先新建或打开一篇文章', 'info'); return; }
  els.statusMsg.textContent = '正在上传 ' + paths.length + ' 张图片…';
  let okCount = 0;
  try {
    const results = await api.uploadImagePaths(paths);
    for (const r of results) {
      if (r.ok) {
        const alt = baseNameNoExt(r.name).replace(/[\[\]]/g, '');
        insertBlockElement('![' + alt + '](' + r.url + ')');
        okCount++;
      } else {
        toast('图片 ' + r.name + ' 上传失败：' + r.error, 'error');
      }
    }
    if (okCount) toast('已上传 ' + okCount + ' 张图片并插入 Markdown', 'success');
  } catch (err) {
    toast('上传图片失败：' + err.message, 'error');
  } finally {
    els.statusMsg.textContent = '';
  }
}

async function uploadFiles(files) {
  if (!state.current) { toast('请先新建或打开一篇文章', 'info'); return; }
  els.statusMsg.textContent = '正在上传图片…';
  let okCount = 0;
  for (const file of files) {
    try {
      const buf = await file.arrayBuffer();
      const name = file.name || ('pasted-' + Date.now() + '.png');
      const res = await api.uploadImage({ name, mime: file.type || 'image/png', bytes: new Uint8Array(buf) });
      const alt = baseNameNoExt(name).replace(/[\[\]]/g, '');
      insertBlockElement('![' + alt + '](' + res.url + ')');
      okCount++;
      toast('图片已上传并插入：' + res.url, 'success', { ttl: 3500 });
    } catch (err) {
      toast('图片上传失败：' + err.message, 'error');
    }
  }
  els.statusMsg.textContent = '';
  if (okCount) scheduleSave();
}

/* ---------------- Settings ---------------- */
function setTestResult(el, kind, text, url) {
  el.className = 'test-result' + (kind ? ' ' + kind : '');
  el.textContent = '';
  if (text) el.appendChild(document.createTextNode(text));
  if (url) {
    const a = document.createElement('a');
    a.href = '#';
    a.textContent = url;
    a.title = '在浏览器中打开';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      api.openExternal(url).catch((err) => toast(err.message, 'error'));
    });
    el.appendChild(a);
  }
}

function collectFormSsh() {
  return {
    host: els.setSshHost.value.trim(),
    port: Number(els.setSshPort.value.trim()),
    username: els.setSshUser.value.trim(),
    authType: els.setSshAuthType.value === 'key' ? 'key' : 'password',
    password: els.setSshPassword.value,
    privateKeyPath: els.setSshKeyPath.value.trim(),
    passphrase: els.setSshPassphrase.value,
    basePath: els.setSshBase.value.trim()
  };
}

function collectFormImage() {
  return {
    baseUrl: els.setImgBase.value.trim(),
    authMode: els.setImgAuthMode.value === 'token' ? 'token' : 'authCode',
    authCode: els.setImgAuth.value,
    channel: els.setImgChannel.value.trim(),
    channelName: els.setImgChannelName.value.trim(),
    uploadFolder: els.setImgFolder.value.trim()
  };
}

function toggleSshAuthFields() {
  const isKey = els.setSshAuthType.value === 'key';
  document.querySelectorAll('.ssh-password-field').forEach((el) => { el.hidden = isKey; });
  document.querySelectorAll('.ssh-key-field').forEach((el) => { el.hidden = !isKey; });
}

function clearTestResults() {
  els.sshTestResult.className = 'test-result';
  els.sshTestResult.textContent = '';
  els.imgTestResult.className = 'test-result';
  els.imgTestResult.textContent = '';
}

function openSettings() {
  const cfg = state.config;
  if (!cfg) return;
  els.setSite.value = cfg.siteUrl || '';
  els.setSshHost.value = cfg.ssh.host || '';
  els.setSshPort.value = cfg.ssh.port || 22;
  els.setSshUser.value = cfg.ssh.username || '';
  els.setSshAuthType.value = cfg.ssh.authType === 'key' ? 'key' : 'password';
  els.setSshPassword.value = cfg.ssh.password || '';
  els.setSshKeyPath.value = cfg.ssh.privateKeyPath || '';
  els.setSshPassphrase.value = cfg.ssh.passphrase || '';
  els.setSshBase.value = cfg.ssh.basePath || '';
  els.setImgBase.value = cfg.image.baseUrl || '';
  els.setImgAuthMode.value = cfg.image.authMode === 'token' ? 'token' : 'authCode';
  els.setImgAuth.value = cfg.image.authCode || '';
  els.setImgChannel.value = cfg.image.channel || '';
  els.setImgChannelName.value = cfg.image.channelName || '';
  els.setImgFolder.value = cfg.image.uploadFolder || '';
  els.setLibPath.value = cfg.libraryPath || '';
  toggleSshAuthFields();
  clearTestResults();
  openModal('settings-modal');
}

async function chooseKeyFile() {
  try {
    const file = await api.chooseFile('选择 SSH 私钥文件');
    if (file) els.setSshKeyPath.value = file;
  } catch (err) {
    toast('选择文件失败：' + err.message, 'error');
  }
}

async function chooseLibraryDir() {
  try {
    const dir = await api.chooseDir();
    if (dir) els.setLibPath.value = dir;
  } catch (err) {
    toast('选择目录失败：' + err.message, 'error');
  }
}

async function testSshConnection() {
  const sshCfg = collectFormSsh();
  setTestResult(els.sshTestResult, '', '正在连接服务器…');
  els.btnTestSsh.disabled = true;
  try {
    const out = await api.testSsh(sshCfg);
    setTestResult(els.sshTestResult, 'ok', String(out || '').trim() || '连接成功');
  } catch (err) {
    setTestResult(els.sshTestResult, 'err', '连接失败：' + err.message);
  } finally {
    els.btnTestSsh.disabled = false;
  }
}

async function testImageUpload() {
  const imageCfg = collectFormImage();
  setTestResult(els.imgTestResult, '', '正在上传测试图片…');
  els.btnTestImage.disabled = true;
  try {
    const res = await api.testImage(imageCfg);
    setTestResult(els.imgTestResult, 'ok', '上传成功：', res.url);
  } catch (err) {
    setTestResult(els.imgTestResult, 'err', '上传失败：' + err.message);
  } finally {
    els.btnTestImage.disabled = false;
  }
}

async function saveSettings() {
  const ssh = collectFormSsh();
  const image = collectFormImage();
  const libraryPath = els.setLibPath.value.trim();
  const siteUrl = els.setSite.value.trim();
  if (!libraryPath) { toast('请选择本地文章库目录', 'error'); return; }
  if (!/^https?:\/\//i.test(siteUrl)) { toast('站点地址需要以 http:// 或 https:// 开头', 'error'); els.setSite.focus(); return; }
  if (!ssh.host) { toast('请填写 SSH 主机', 'error'); els.setSshHost.focus(); return; }
  if (!Number.isInteger(ssh.port) || ssh.port < 1 || ssh.port > 65535) { toast('SSH 端口需要在 1 - 65535 之间', 'error'); els.setSshPort.focus(); return; }
  if (!ssh.username) { toast('请填写 SSH 用户名', 'error'); els.setSshUser.focus(); return; }
  if (!ssh.basePath) { toast('请填写远程 Hugo 项目路径', 'error'); els.setSshBase.focus(); return; }
  if (image.baseUrl && !/^https?:\/\//i.test(image.baseUrl)) { toast('图床地址需要以 http:// 或 https:// 开头', 'error'); els.setImgBase.focus(); return; }
  const oldLib = state.config.libraryPath;
  if (libraryPath !== oldLib) {
    const ok = await flushSave();
    if (!ok) { toast('当前文章尚未成功保存，暂时不能切换文章库', 'error'); return; }
  }
  try {
    const saved = await api.saveConfig({ libraryPath, siteUrl, ssh, image });
    state.config = saved;
    closeModal('settings-modal');
    const sshReady = saved.ssh.authType === 'key' ? !!saved.ssh.privateKeyPath : !!saved.ssh.password;
    if (sshReady) toast('设置已保存', 'success', { ttl: 1800 });
    else toast('设置已保存（尚未填写 SSH 凭据，暂不能发布/同步）', 'info', { ttl: 3200 });
    els.statusMsg.textContent = sshReady ? '' : '提示：请先在「设置」中填写 SSH 密码与图床上传认证码';
    if (saved.libraryPath !== oldLib) {
      state.current = null;
      state.dirty = false;
      await refreshList();
      if (state.articles.length) await openArticle(state.articles[0].rel, { skipFlush: true });
      else showEmptyState();
    } else {
      await refreshList();
      if (state.current) renderPreview();
    }
  } catch (err) {
    toast('保存设置失败：' + err.message, 'error');
  }
}

/* ---------------- Theme / layout ---------------- */
function applyTheme(themeId) {
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  state.theme = theme.id;
  document.documentElement.dataset.theme = theme.id;
  els.themeDot.style.background = theme.accent;
  els.themeMenu.innerHTML = '';
  for (const t of THEMES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-item' + (t.id === theme.id ? ' active' : '');
    btn.dataset.theme = t.id;
    const swatch = document.createElement('span');
    swatch.className = 'theme-swatch';
    swatch.style.background = 'linear-gradient(135deg, ' + t.bg + ' 0 50%, ' + t.accent + ' 50% 100%)';
    const name = document.createElement('span');
    name.className = 'theme-item-name';
    name.textContent = t.name;
    const check = document.createElement('span');
    check.className = 'check';
    check.textContent = '✓';
    btn.append(swatch, name, check);
    els.themeMenu.appendChild(btn);
  }
}

async function setTheme(themeId) {
  applyTheme(themeId);
  state.config.theme = state.theme;
  try {
    await api.saveConfig({ theme: state.theme });
  } catch (err) {
    toast('保存主题失败：' + err.message, 'error');
  }
}

function setLayout(layout, persist) {
  if (!['split', 'editor', 'preview'].includes(layout)) layout = 'split';
  state.layout = layout;
  els.workspace.dataset.layout = layout;
  document.querySelectorAll('.layout-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.layout === layout);
  });
  if (persist !== false) {
    if (state.config) state.config.layout = layout;
    api.saveConfig({ layout }).catch((err) => toast('保存布局失败：' + err.message, 'error'));
  }
  requestAnimationFrame(() => { if (state.editor) state.editor.refresh(); });
}

/* ---------------- Help ---------------- */
function buildHelp() {
  els.helpGrid.innerHTML = '';
  for (const item of SYNTAX) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'help-item';
    btn.dataset.key = item.key;
    const name = document.createElement('span');
    name.className = 'help-item-name';
    name.textContent = item.name;
    const code = document.createElement('code');
    code.textContent = item.sample;
    btn.appendChild(name);
    btn.appendChild(code);
    els.helpGrid.appendChild(btn);
  }
  els.helpGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.help-item');
    if (!btn) return;
    const item = SYNTAX.find((s) => s.key === btn.dataset.key);
    if (!item) return;
    closeModal('help-modal');
    applySnippet(item);
  });
}

/* ---------------- Event binding ---------------- */
function bindEvents() {
  els.btnNew.addEventListener('click', () => newArticle());
  els.emptyNew.addEventListener('click', () => newArticle());
  els.btnSync.addEventListener('click', () => syncFromServer());
  els.emptySync.addEventListener('click', () => syncFromServer());
  els.btnOpenLib.addEventListener('click', () => { api.openLibrary().catch((err) => toast(err.message, 'error')); });

  els.searchInput.addEventListener('input', () => { state.search = els.searchInput.value; renderList(); });
  els.filters.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    state.filter = btn.dataset.filter || 'all';
    els.filters.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderList();
  });
  els.articleList.addEventListener('click', (e) => {
    const btn = e.target.closest('.article-item');
    if (!btn) return;
    openArticle(btn.dataset.rel);
  });

  els.title.addEventListener('input', onMetaInput);
  els.slug.addEventListener('input', onMetaInput);
  els.date.addEventListener('change', onMetaInput);
  els.tags.addEventListener('input', onMetaInput);
  els.category.addEventListener('input', onMetaInput);
  els.desc.addEventListener('input', onMetaInput);
  els.visibilityToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-vis]');
    if (!btn || !state.current) return;
    const vis = btn.dataset.vis === 'hidden' ? 'hidden' : 'public';
    state.current.meta.visibility = vis;
    setVisibilityUI(vis);
    updateUrlPreview();
    markDirty();
  });
  els.btnMoreMeta.addEventListener('click', () => {
    els.metaExtra.hidden = !els.metaExtra.hidden;
    updateMoreMetaButton();
  });
  els.btnDeleteArticle.addEventListener('click', () => deleteCurrent());
  els.deleteRemoteCheck.addEventListener('change', updateDeleteModalState);
  els.btnConfirmDelete.addEventListener('click', () => confirmDelete());

  els.toolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('.tool-btn');
    if (!btn) return;
    if (btn.dataset.layout) { setLayout(btn.dataset.layout); return; }
    if (btn.dataset.action) handleToolbarAction(btn.dataset.action);
  });
  document.getElementById('preview-layout').addEventListener('click', (e) => {
    const btn = e.target.closest('.layout-btn');
    if (btn) setLayout(btn.dataset.layout);
  });

  els.btnTheme.addEventListener('click', (e) => {
    e.stopPropagation();
    els.themeDropdown.classList.toggle('open');
  });
  els.themeMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('.theme-item');
    if (!btn) return;
    els.themeDropdown.classList.remove('open');
    setTheme(btn.dataset.theme);
  });
  document.addEventListener('mousedown', (e) => {
    if (els.themeDropdown.classList.contains('open') && !els.themeDropdown.contains(e.target)) {
      els.themeDropdown.classList.remove('open');
    }
  });

  els.btnHelp.addEventListener('click', () => openModal('help-modal'));
  els.btnSettings.addEventListener('click', () => openSettings());
  els.btnPublish.addEventListener('click', () => publishCurrent());

  document.addEventListener('click', (e) => {
    const closer = e.target.closest ? e.target.closest('[data-close]') : null;
    if (closer) {
      if (closer.dataset.close === 'delete-modal' && state.deleting) return;
      closeModal(closer.dataset.close);
      return;
    }
    if (e.target.classList && e.target.classList.contains('modal-overlay')) {
      if (e.target.id === 'delete-modal' && state.deleting) return;
      e.target.hidden = true;
    }
  });

  els.btnChooseKey.addEventListener('click', () => chooseKeyFile());
  els.btnChooseLib.addEventListener('click', () => chooseLibraryDir());
  els.setSshAuthType.addEventListener('change', toggleSshAuthFields);
  els.btnTestSsh.addEventListener('click', () => testSshConnection());
  els.btnTestImage.addEventListener('click', () => testImageUpload());
  els.btnSaveSettings.addEventListener('click', () => saveSettings());

  els.preview.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#')) return;
    if (/^https?:\/\//i.test(href)) {
      e.preventDefault();
      api.openExternal(href).catch((err) => toast(err.message, 'error'));
    }
  });

  const hasFiles = (e) => {
    if (!e.dataTransfer) return false;
    const types = Array.from(e.dataTransfer.types || []);
    return types.includes('Files');
  };
  els.editorWrap.addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    els.editorWrap.classList.add('drag-over');
  }, true);
  els.editorWrap.addEventListener('dragleave', () => els.editorWrap.classList.remove('drag-over'));
  els.editorWrap.addEventListener('drop', async (e) => {
    els.editorWrap.classList.remove('drag-over');
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    e.stopPropagation();
    await uploadFiles(files);
  }, true);
  document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', (e) => { if (hasFiles(e)) e.preventDefault(); });

  els.editorWrap.addEventListener('paste', async (e) => {
    const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
    const files = [];
    for (const item of items) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (!files.length) return;
    e.preventDefault();
    e.stopPropagation();
    await uploadFiles(files);
  }, true);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (closeTopModal()) { e.preventDefault(); return; }
      if (els.themeDropdown.classList.contains('open')) { els.themeDropdown.classList.remove('open'); e.preventDefault(); }
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey || e.shiftKey) return;
    const key = e.key.toLowerCase();
    const inEditor = e.target && e.target.closest && e.target.closest('.CodeMirror');
    if (key === 's' && !inEditor) { e.preventDefault(); saveNow({ manual: true }); }
    else if (key === 'enter' && !inEditor) { e.preventDefault(); publishCurrent(); }
  });

  window.addEventListener('blur', () => {
    if (state.current && state.dirty && !state.savingPromise) saveNow({ manual: false });
  });

  window.addEventListener('beforeunload', () => {
    if (!state.current || !state.dirty) return;
    const meta = collectMeta();
    if (!SLUG_RE.test(meta.slug)) return;
    try {
      const res = api.saveArticleSync({ oldRel: state.current.rel, meta, body: state.editor.getValue() });
      if (res && res.ok) state.dirty = false;
    } catch (err) { console.error(err); }
  });
}

/* ---------------- Init ---------------- */
async function init() {
  if (!api) throw new Error('预加载脚本未就绪（window.qezc 不存在）');
  initMarkdown();
  buildHelp();
  bindEvents();
  initEditor();
  state.config = await api.getConfig();
  applyTheme(state.config.theme || 'paper');
  setLayout(state.config.layout || 'split', false);
  await refreshList();
  if (state.articles.length) await openArticle(state.articles[0].rel, { skipFlush: true });
  else showEmptyState();
  if (!state.config.ssh.password && !state.config.ssh.privateKeyPath) {
    els.statusMsg.textContent = '提示：请先在「设置」中填写 SSH 密码与图床上传认证码';
  }
}

function fatalError(err) {
  console.error(err);
  const message = err && err.message ? err.message : String(err);
  document.body.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;padding:40px;font-family:Segoe UI,Microsoft YaHei,sans-serif;background:#f3f1ec;color:#2c2a26;"><div style="max-width:560px;"><h2 style="margin:0 0 10px;">QezcWriter 初始化失败</h2><pre style="white-space:pre-wrap;word-break:break-word;font-size:13px;line-height:1.7;color:#b8442f;">' + escapeHtml(message) + '</pre></div></div>';
}

function start() {
  init().catch(fatalError);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
