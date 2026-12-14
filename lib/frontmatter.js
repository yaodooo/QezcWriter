const yaml = require('js-yaml');

const KNOWN_KEYS = [
  'title', 'date', 'lastmod', 'slug', 'description', 'type', 'hidden',
  'ShowBreadCrumbs', 'url', 'robotsNoIndex', 'searchHidden',
  'tag', 'tags', 'category', 'categories'
];

function asString(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function asStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((v) => asString(v).trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value.split(/[,，]/).map((v) => v.trim()).filter(Boolean);
  }
  return [];
}

function parseFrontMatter(raw) {
  const text = String(raw || '').replace(/^\uFEFF/, '');
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!match) return { data: {}, body: text };
  let data = {};
  try {
    data = yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) || {};
  } catch (err) {
    throw new Error('Front matter 解析失败：' + err.message);
  }
  if (typeof data !== 'object' || Array.isArray(data)) data = {};
  return { data, body: text.slice(match[0].length) };
}

function normalizeMeta(data, fallbackSlug, rel) {
  const inHiddenDir = typeof rel === 'string' && /^hidden\//.test(rel);
  let visibility = 'public';
  if (data.hidden === true || data.type === 'hidden') visibility = 'hidden';
  else if (data.hidden === false || data.type === 'post') visibility = 'public';
  else if (inHiddenDir) visibility = 'hidden';

  const extras = {};
  for (const key of Object.keys(data)) {
    if (!KNOWN_KEYS.includes(key)) extras[key] = data[key];
  }

  return {
    title: asString(data.title),
    date: asString(data.date),
    lastmod: asString(data.lastmod),
    slug: asString(data.slug).trim() || fallbackSlug || '',
    description: asString(data.description),
    visibility,
    tag: asStringArray(data.tag !== undefined ? data.tag : data.tags),
    category: asStringArray(data.category !== undefined ? data.category : data.categories),
    extras
  };
}

function serializeFrontMatter(meta, body) {
  const slug = meta.slug;
  const fm = {};
  fm.title = meta.title || '';
  fm.date = meta.date || '';
  if (meta.lastmod) fm.lastmod = meta.lastmod;
  fm.slug = slug;
  if (meta.description) fm.description = meta.description;
  if (meta.visibility === 'hidden') {
    fm.type = 'hidden';
    fm.hidden = true;
    fm.ShowBreadCrumbs = false;
    fm.url = '/archives/' + slug + '.html';
    fm.robotsNoIndex = true;
    fm.searchHidden = true;
  } else {
    fm.type = 'post';
    fm.hidden = false;
    fm.url = '/archives/' + slug + '.html';
  }
  if (Array.isArray(meta.tag) && meta.tag.length) fm.tag = meta.tag;
  if (Array.isArray(meta.category) && meta.category.length) fm.category = meta.category;
  if (meta.extras && typeof meta.extras === 'object') {
    for (const key of Object.keys(meta.extras)) {
      if (KNOWN_KEYS.includes(key) || Object.prototype.hasOwnProperty.call(fm, key)) continue;
      if (meta.extras[key] === undefined) continue;
      fm[key] = meta.extras[key];
    }
  }
  const yamlText = yaml.dump(fm, {
    schema: yaml.JSON_SCHEMA,
    lineWidth: -1,
    noRefs: true,
    quotingType: '"',
    forceQuotes: false
  });
  const content = String(body === undefined || body === null ? '' : body);
  return '---\n' + yamlText + '---\n' + content;
}

module.exports = { parseFrontMatter, normalizeMeta, serializeFrontMatter, asStringArray };
