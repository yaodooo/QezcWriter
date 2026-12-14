const fs = require('fs');
const { Client } = require('ssh2');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function sftpCall(sftp, method, ...args) {
  return new Promise((resolve, reject) => {
    sftp[method](...args, (err, result) => (err ? reject(err) : resolve(result)));
  });
}

class SshSession {
  constructor() {
    this.conn = null;
    this.sftp = null;
    this.ready = false;
    this.key = '';
    this.connecting = null;
    this.connectingKey = '';
  }

  configKey(cfg) {
    return [cfg.host, cfg.port, cfg.username, cfg.authType, cfg.password, cfg.privateKeyPath, cfg.passphrase].join('|');
  }

  validate(cfg) {
    if (!cfg || !cfg.host) throw new Error('请先在设置中填写 SSH 主机地址');
    if (!cfg.username) throw new Error('请先在设置中填写 SSH 用户名');
    if (cfg.authType === 'key') {
      if (!cfg.privateKeyPath) throw new Error('请先在设置中选择私钥文件');
    } else if (!cfg.password) {
      throw new Error('请先在设置中填写 SSH 密码');
    }
  }

  reset() {
    if (this.conn) {
      try { this.conn.removeAllListeners('close'); this.conn.removeAllListeners('end'); this.conn.end(); } catch (err) { /* ignore */ }
    }
    this.conn = null;
    this.sftp = null;
    this.ready = false;
    this.key = '';
  }

  close() {
    this.reset();
  }

  async connect(cfg) {
    this.validate(cfg);
    const key = this.configKey(cfg);
    if (this.ready && this.conn && this.key === key) return;
    if (this.connecting && this.connectingKey === key) return this.connecting;
    this.reset();
    this.connectingKey = key;
    this.connecting = (async () => {
      let lastErr = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          await this.doConnect(cfg);
          return;
        } catch (err) {
          lastErr = err;
          this.reset();
          if (attempt < 2) await sleep(2000);
        }
      }
      throw new Error('SSH 连接失败：' + (lastErr && lastErr.message ? lastErr.message : String(lastErr)));
    })();
    try {
      await this.connecting;
    } finally {
      this.connecting = null;
      this.connectingKey = '';
    }
  }

  doConnect(cfg) {
    return new Promise((resolve, reject) => {
      const conn = new Client();
      const opts = {
        host: cfg.host,
        port: Number(cfg.port) || 22,
        username: cfg.username,
        keepaliveInterval: 15000,
        keepaliveCountMax: 4,
        readyTimeout: 30000
      };
      if (cfg.authType === 'key') {
        let keyData;
        try {
          keyData = fs.readFileSync(cfg.privateKeyPath);
        } catch (err) {
          reject(new Error('读取私钥文件失败：' + err.message));
          return;
        }
        opts.privateKey = keyData;
        if (cfg.passphrase) opts.passphrase = cfg.passphrase;
      } else {
        opts.password = cfg.password;
      }
      let settled = false;
      const finish = (err) => {
        if (settled) return;
        settled = true;
        conn.removeListener('ready', onReady);
        conn.removeListener('error', onError);
        if (err) {
          this.ready = false;
          try { conn.end(); } catch (e) { /* ignore */ }
        } else {
          this.conn = conn;
          this.sftp = null;
          this.ready = true;
          this.key = this.configKey(cfg);
          resolve();
        }
      };
      const onReady = () => finish(null);
      const onError = (err) => finish(err || new Error('连接失败'));
      conn.on('ready', onReady);
      conn.once('error', onError);
      conn.on('error', () => { /* 连接建立后的错误由 close 事件处理 */ });
      conn.on('close', () => {
        if (this.conn === conn) {
          this.conn = null;
          this.sftp = null;
          this.ready = false;
          this.key = '';
        }
      });
      this.conn = conn;
      this.key = this.configKey(cfg);
      try {
        conn.connect(opts);
      } catch (err) {
        finish(err);
      }
    });
  }

  exec(command, timeoutMs = 120000) {
    if (!this.conn || !this.ready) return Promise.reject(new Error('SSH 尚未连接'));
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('远程命令执行超时（' + Math.round(timeoutMs / 1000) + ' 秒）'));
      }, timeoutMs);
      this.conn.exec(command, (err, stream) => {
        if (err) {
          clearTimeout(timer);
          if (!settled) { settled = true; reject(err); }
          return;
        }
        let stdout = '';
        let stderr = '';
        stream.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
        stream.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
        stream.on('close', (code, signal) => {
          clearTimeout(timer);
          if (settled) return;
          settled = true;
          const exitCode = typeof code === 'number' ? code : (signal ? 128 : 0);
          resolve({ code: exitCode, stdout, stderr, output: (stdout + stderr).trim() });
        });
        stream.on('error', (streamErr) => {
          clearTimeout(timer);
          if (!settled) { settled = true; reject(streamErr); }
        });
      });
    });
  }

  async getSftp() {
    if (!this.conn || !this.ready) throw new Error('SSH 尚未连接');
    if (this.sftp) return this.sftp;
    const sftp = await new Promise((resolve, reject) => {
      this.conn.sftp((err, result) => (err ? reject(err) : resolve(result)));
    });
    sftp.on('close', () => { if (this.sftp === sftp) this.sftp = null; });
    this.sftp = sftp;
    return sftp;
  }

  async readdir(remotePath) {
    const sftp = await this.getSftp();
    return sftpCall(sftp, 'readdir', remotePath);
  }

  async readFile(remotePath) {
    const sftp = await this.getSftp();
    return sftpCall(sftp, 'readFile', remotePath);
  }

  async writeFile(remotePath, data) {
    const sftp = await this.getSftp();
    return sftpCall(sftp, 'writeFile', remotePath, data);
  }

  async unlink(remotePath) {
    const sftp = await this.getSftp();
    return sftpCall(sftp, 'unlink', remotePath);
  }
}

module.exports = { SshSession, sftpCall };
