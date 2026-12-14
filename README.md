# QezcWriter

一个本地优先的 Windows Markdown 写作桌面应用：本地编辑、实时预览、主题切换、图床上传，以及通过 SSH 一键发布到 Hugo（PaperMod）站点。

## 功能

- **Markdown 写作**：CodeMirror 编辑器（行号、自动括号、行内高亮、Markdown 语法提示 `Ctrl+Space`）、markdown-it 实时预览、GitHub 风格语法高亮（highlight.js）。
- **工具栏与快捷键**：H1–H3、粗体、斜体、删除线、引用、行内代码、代码块、链接、图片、表格、无序/有序/任务列表、分割线；`Ctrl+S` 保存，`Ctrl+Enter` 发布。
- **文章元数据**：标题、slug、发布时间、可见性（公开/隐藏）、标签、分类、描述、自定义 URL。自动生成 YAML frontmatter，slug 即文件名。
- **主题**：纸白、暖纸、松绿、海盐、樱粉、暮色、午夜蓝，共 7 套，随配置持久化。
- **布局**：分栏 / 仅编辑 / 仅预览，可随时切换并记忆。
- **图床**：集成 CloudFlare-ImgBed（`POST /upload`），支持选择图片、粘贴、拖拽上传，上传后自动插入 Markdown 图片语法；图床地址、认证码/Token、上传渠道均可配置。
- **一键发布**：通过 SSH/SFTP 上传文章到 `content/posts` 或 `content/hidden`，调用远端 `publish.sh` 构建并部署站点，返回线上文章链接。
- **同步与搜索**：从服务器拉取全部文章、按标题/标签/slug 搜索、按公开/隐藏筛选。
- **删除文章**：在文章编辑区点击「删除」弹出确认框，可自行勾选是否「同时删除服务器上的文章」。不勾选时仅删除本地文件；勾选后还会删除服务器上的 Markdown 文件并执行 `publish.sh` 重新构建站点。删除后不可恢复。
- **离线可用**：所有资源和文章库均为本地文件，断网也能写作与保存。

## 使用

直接运行打包后的 `QezcWriter.exe`：

```
dist\QezcWriter-win32-x64\QezcWriter.exe
```

首次使用请点击右上角 **设置**：

1. **发布设置 · SSH**：填写站点地址（如 `https://example.com`）、SSH 主机、端口、用户名、密码（或私钥）、远端 Hugo 项目路径（如 `/var/www/hugo-blog`），点击「测试连接」。
2. **图床设置 · CloudFlare-ImgBed（可选）**：填写图床地址（如 `https://img.example.com`）、上传认证码/API Token（图床后台 → 系统设置）、上传渠道和渠道名称（选填），点击「测试上传」。
3. **本地文章库**：选择本地文章库目录（默认在用户文档目录下），或直接在侧栏「从服务器同步」拉取线上文章。

配置保存在 `%APPDATA%\QezcWriter\config.json`（开发测试时可用环境变量 `QEZC_USER_DATA` 指定独立目录）。SSH 密码、私钥口令、图床上传认证码仅保存在本机配置文件中，**请勿**将 `config.json` 分享给他人或提交到版本库。

## 开发

```bash
npm install
npm start
```

打包（需要网络下载 Electron 或配置镜像）：

```bash
npm run pack
```

项目结构：

- `main.js`：Electron 主进程与 IPC（配置、文章读写、SSH 发布/同步、图床上传）。
- `preload.js`：`window.qezc` 安全桥接。
- `lib/store.js`：配置读写与默认值。
- `lib/frontmatter.js`：YAML frontmatter 解析/序列化。
- `lib/articles.js`：本地文章 CRUD。
- `lib/ssh.js`：SSH/SFTP 连接、远程命令执行。
- `lib/images.js`：CloudFlare-ImgBed 上传接口。
- `renderer/`：界面（`index.html`、`styles.css`、`app.js`）与本地化依赖（CodeMirror、markdown-it、highlight.js）。
- `assets/`：应用图标。

## 发布流程说明

发布时应用会把当前文章写入远端 Hugo 项目的 `content/posts/<slug>.md`（隐藏文章写入 `content/hidden/<slug>.md`），随后在项目目录执行 `bash publish.sh`（180 秒超时）。若文章从公开改为隐藏或反之，会同步删除另一侧的旧文件。构建失败时应用会展示命令输出。文章链接默认按 `站点地址/archives/<slug>.html` 生成；如你的 Hugo 永久链接格式不同，可修改 `main.js` 中的链接拼接逻辑。

远端 Hugo 项目需要在根目录自行提供 `publish.sh`，用于把源码构建并部署为线上站点。

删除文章时若勾选「同时删除服务器上的文章」，应用会删除服务器上对应当前 slug/可见性的文件（以及上次发布记录中的旧路径），然后执行 `bash publish.sh` 重新构建站点。若服务器上未找到该文章的文件，则只删除本地文件并在提示中说明；若远程文件已删除但站点构建失败，应用会展示构建输出，需登录服务器手动重新构建。

## 注意

- 发布前会校验标题、slug 格式（仅字母、数字、`-`、`_`）和 slug 冲突。
- 删除远程文章和本地文章均不可恢复，请谨慎操作。
- 本项目默认配置不包含任何个人服务器地址、域名、路径或凭据，首次使用请在「设置」中填写自己的信息。

## 许可证

MIT，详见 [LICENSE](LICENSE)。
