const fs = require('fs');

function normalizeFile(file) {
  const name = String((file && file.name) || 'image.png').replace(/[\\/]/g, '_');
  const mime = String((file && file.mime) || 'application/octet-stream');
  let buffer = file && file.buffer;
  if (typeof buffer === 'string') buffer = Buffer.from(buffer, 'base64');
  if (!Buffer.isBuffer(buffer)) throw new Error('无效的图片数据');
  return { name, mime, buffer };
}

function pickUploadUrl(json, baseUrl) {
  let node = json;
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    if (node.data && typeof node.data === 'object') node = node.data;
    else if (node.result && typeof node.result === 'object') node = node.result;
  }
  if (Array.isArray(node)) node = node[0];
  if (!node || typeof node !== 'object') return null;
  let url = node.publicUrl || node.src || node.url || null;
  if (!url && node.file && typeof node.file === 'object') url = node.file.url || node.file.publicUrl || null;
  if (typeof url !== 'string' || !url.trim()) return null;
  url = url.trim();
  if (url.startsWith('//')) url = 'https:' + url;
  else if (url.startsWith('/')) url = baseUrl + url;
  return url;
}

async function uploadImage(imageCfg, file) {
  const cfg = imageCfg || {};
  const baseUrl = String(cfg.baseUrl || '').trim().replace(/\/+$/, '');
  if (!baseUrl) throw new Error('请先在设置中填写图床地址');
  const token = String(cfg.authCode || '').trim();
  if (!token) {
    throw new Error('请先在「设置 → 图床」中填写上传认证码或 API Token');
  }
  const { name, mime, buffer } = normalizeFile(file);
  const url = new URL(baseUrl + '/upload');
  url.searchParams.set('returnFormat', 'full');
  url.searchParams.set('responseFormat', 'object');
  if (cfg.channel) url.searchParams.set('uploadChannel', cfg.channel);
  if (cfg.channelName) url.searchParams.set('channelName', cfg.channelName);
  if (cfg.uploadFolder) url.searchParams.set('uploadFolder', cfg.uploadFolder);
  const headers = {};
  if (cfg.authMode === 'token') {
    headers.Authorization = 'Bearer ' + token;
  } else {
    url.searchParams.set('authCode', token);
  }
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mime }), name);
  let res;
  try {
    res = await fetch(url.toString(), {
      method: 'POST',
      headers,
      body: form,
      signal: AbortSignal.timeout(180000)
    });
  } catch (err) {
    const reason = err && err.name === 'TimeoutError' ? '请求超时' : (err && err.message ? err.message : String(err));
    throw new Error('连接图床失败：' + reason);
  }
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (err) { json = null; }
  if (res.status === 401 || res.status === 403) {
    throw new Error('图床认证失败（HTTP ' + res.status + '）：请检查上传认证码 / API Token 是否正确、是否具备上传权限');
  }
  if (!res.ok) {
    const detail = json && (json.message || json.error) ? (json.message || json.error) : text.slice(0, 300);
    throw new Error('图床上传失败（HTTP ' + res.status + '）：' + detail);
  }
  if (json && json.success === false) {
    throw new Error('图床上传失败：' + (json.message || json.error || '服务端返回失败'));
  }
  const uploadedUrl = pickUploadUrl(json, baseUrl);
  if (!uploadedUrl) {
    throw new Error('图床已响应，但无法从返回数据中解析图片地址：' + (text || '').slice(0, 300));
  }
  return { url: uploadedUrl, raw: json, name };
}

async function uploadImagePath(imageCfg, filePath) {
  const buffer = await fs.promises.readFile(filePath);
  const name = require('path').basename(filePath);
  const ext = name.toLowerCase().split('.').pop();
  const mimeMap = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', avif: 'image/avif' };
  return uploadImage(imageCfg, { name, mime: mimeMap[ext] || 'application/octet-stream', buffer });
}

async function testUpload(imageCfg) {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64');
  return uploadImage(imageCfg, { name: 'qezc-writer-test.png', mime: 'image/png', buffer: png });
}

module.exports = { uploadImage, uploadImagePath, testUpload, pickUploadUrl };
