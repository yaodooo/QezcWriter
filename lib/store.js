const fs = require('fs');
const path = require('path');
const os = require('os');

let configFile = null;

function defaultConfig() {
  return {
    libraryPath: path.join(os.homedir(), 'Documents', 'QezcWriter'),
    siteUrl: '',
    theme: 'paper',
    layout: 'split',
    ssh: {
      host: '',
      port: 22,
      username: '',
      authType: 'password',
      password: '',
      privateKeyPath: '',
      passphrase: '',
      basePath: ''
    },
    image: {
      baseUrl: '',
      authMode: 'authCode',
      authCode: '',
      channel: '',
      channelName: '',
      uploadFolder: ''
    }
  };
}

function mergeConfig(base, patch) {
  const out = {
    ...base,
    ...(patch || {}),
    ssh: { ...base.ssh, ...((patch && patch.ssh) || {}) },
    image: { ...base.image, ...((patch && patch.image) || {}) }
  };
  out.libraryPath = String(out.libraryPath || '').trim() || base.libraryPath;
  out.siteUrl = String(out.siteUrl || '').trim().replace(/\/+$/, '');
  out.theme = String(out.theme || 'paper');
  out.layout = ['split', 'editor', 'preview'].includes(out.layout) ? out.layout : 'split';
  out.ssh.port = Number(out.ssh.port) || 22;
  out.ssh.host = String(out.ssh.host || '').trim();
  out.ssh.username = String(out.ssh.username || '').trim();
  out.ssh.basePath = String(out.ssh.basePath || '').trim().replace(/\/+$/, '');
  out.ssh.authType = out.ssh.authType === 'key' ? 'key' : 'password';
  out.image.baseUrl = String(out.image.baseUrl || '').trim().replace(/\/+$/, '');
  out.image.authMode = out.image.authMode === 'token' ? 'token' : 'authCode';
  out.image.channel = String(out.image.channel || '').trim();
  out.image.channelName = String(out.image.channelName || '').trim();
  out.image.uploadFolder = String(out.image.uploadFolder || '').trim().replace(/^\/+|\/+$/g, '');
  return out;
}

function init(userDataDir) {
  fs.mkdirSync(userDataDir, { recursive: true });
  configFile = path.join(userDataDir, 'config.json');
}

function load() {
  const base = defaultConfig();
  try {
    if (configFile && fs.existsSync(configFile)) {
      const raw = fs.readFileSync(configFile, 'utf8');
      const parsed = raw.trim() ? JSON.parse(raw) : {};
      return mergeConfig(base, parsed);
    }
  } catch (err) {
    // 配置文件损坏时回退到默认配置，不覆盖原文件
    console.error('读取配置失败:', err.message);
  }
  return base;
}

function save(patch) {
  const current = load();
  const next = mergeConfig(current, { ...patch, ssh: { ...current.ssh, ...((patch && patch.ssh) || {}) }, image: { ...current.image, ...((patch && patch.image) || {}) } });
  fs.mkdirSync(path.dirname(configFile), { recursive: true });
  const tmp = configFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmp, configFile);
  return next;
}

module.exports = { init, load, save, defaultConfig };
