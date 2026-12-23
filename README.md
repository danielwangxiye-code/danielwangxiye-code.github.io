# Daniel · GitHub Pages

这是可独立部署的静态主页。页面由 HTML、CSS 和原生 JavaScript 组成，图片和字体都在 `art/`。网站运行时不需要 Node.js、数据库、后端接口或 API 密钥。Node.js 24 仅用于本地校验、预览和 GitHub Actions 构建，无需安装 npm 包。

## 本地预览

在含有 `index.html` 和 `.github/` 的目录中执行下面的命令。

```sh
node scripts/pages.mjs --preview
```

打开 [本地预览](http://127.0.0.1:8814/daniel/)。该服务只监听本机，用 `Ctrl+C` 停止。修改文件后重新启动即可。用 `node scripts/pages.mjs --preview 8815 /` 可以模拟根网址。也可以直接双击 `index.html` 查看页面。

## 首次发布

1. 在 GitHub 新建一个用于主页的仓库，或选择已有的专用仓库。只提交这个文件夹内的内容，让 `index.html`、`art/`、`scripts/` 和 `.github/` 直接位于仓库根目录。不要提交 ZIP 本身。在 macOS 的 Finder 中按 `⌘⇧.` 可显示隐藏目录。使用 Git 或 GitHub Desktop 可避免漏掉工作流。
2. 在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。仓库已带有 [部署工作流](.github/workflows/pages.yml)，可以跳过模板选择。[GitHub 发布源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. 向仓库默认分支推送，或在 **Actions → Deploy Daniel to GitHub Pages → Run workflow** 选择默认分支运行。若首次推送早于 Pages 设置，完成设置后手动运行一次即可。发布成功后通过 **github-pages** 环境的链接打开网站。

主页使用相对路径。名为 `daniel` 的普通项目可使用 `https://用户名.github.io/daniel/`，名为 `用户名.github.io` 的个人站点仓库可使用根网址。无需修改资源路径或设置自定义域名。

## 构建与维护

- `node scripts/pages.mjs` 校验脚本和资源，在 `dist/` 生成可直接托管的静态文件。构建会拒绝缺失的引用、链接文件、意外的残留文件以及部分常见凭据格式。构建出错时按报错检查文件，脚本不会自动清空已有目录。
- 工作流只上传 `dist/`，部署任务在构建成功后运行。工作流使用 GitHub 提供的短期授权，无需添加个人访问令牌。请勿把密钥、环境变量文件或私人照片放入仓库。提交前仍应检查暂存的改动。[GitHub Pages 工作流说明](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- `sites.js` 是游戏清单。保留了[狼人杀](https://moonveil-wolves.danielwangxiye.chatgpt.site/)和[麻将](https://chuanma-table-826315.danielwangxiye.chatgpt.site/)原有的外部入口。只有点击进入游戏才会前往它们的站点，游戏大厅和房间服务由各自的站点运行。
- 整体版式在 `index.html` 和 `style.css`，人物在 `clay.js`，星空在 `stars.js` 与 `sky-effects.js`，相册和画片在 `portfolio.js` 与 `gallery.js`。添加新资源时，沿用 `art/文件名.webp`、`art/文件名.svg` 或 `art/文件名.woff2` 的直接引用方式。新增文件类型和脚本入口时同步更新 `scripts/pages.mjs` 和 `.gitignore`。
- 保留字体许可 [Kanit](art/Kanit-OFL.txt) 和 [Noto Serif SC](art/OFL.txt)。
