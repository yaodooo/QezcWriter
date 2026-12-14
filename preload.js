const { contextBridge, ipcRenderer } = require('electron');

async function call(channel, ...args) {
  const res = await ipcRenderer.invoke(channel, ...args);
  if (!res || res.ok !== true) throw new Error((res && res.error) || '操作失败');
  return res.data;
}

contextBridge.exposeInMainWorld('qezc', {
  getConfig: () => call('config:get'),
  saveConfig: (patch) => call('config:save', patch),
  chooseDir: () => call('dialog:chooseDir'),
  chooseImages: () => call('dialog:chooseImages'),
  chooseFile: (title) => call('dialog:chooseFile', title),
  listArticles: () => call('articles:list'),
  readArticle: (rel) => call('articles:read', rel),
  saveArticle: (payload) => call('articles:save', payload),
  deleteArticle: (rel) => call('articles:delete', rel),
  deleteRemoteArticle: (payload) => call('articles:deleteRemote', payload),
  saveArticleSync: (payload) => {
    const res = ipcRenderer.sendSync('articles:saveSync', payload);
    return res;
  },
  pullArticles: () => call('articles:pull'),
  publishArticle: (payload) => call('articles:publish', payload),
  testSsh: (override) => call('ssh:test', override),
  testImage: (override) => call('image:test', override),
  uploadImage: (payload) => call('image:upload', payload),
  uploadImagePaths: (paths) => call('image:uploadPaths', paths),
  openLibrary: () => call('library:open'),
  openExternal: (url) => call('app:openExternal', url)
});
