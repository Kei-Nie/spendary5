# Spendary

移动优先的消费日记。每笔消费成为一颗圆点，组成当天的消费地图。

## 本地开发

需要 Node.js 24 和 npm。

```sh
npm ci
npm run dev
```

消费记录保存在当前浏览器的 localStorage 中，不上传到服务器。不同域名、浏览器和设备之间不会同步。清除浏览器站点数据会删除记录。

## 构建与检查

```sh
npm run lint
npm run build
npm run preview
```

Vite 的 base 为 `/spendary5/`，开发和预览时访问终端显示地址下的 `/spendary5/`。

## GitHub Pages

- 仓库：https://github.com/Kei-Nie/spendary5
- 公开页面：https://kei-nie.github.io/spendary5/
- 默认部署分支：`codex/deploy-pages`
- 工作流：`.github/workflows/deploy.yml`

推送到部署分支或在 Actions 中手动运行工作流，会安装依赖、执行 lint 和 build，并将 `dist` 发布到 GitHub Pages。仓库 Settings → Pages 的 Source 应设为 GitHub Actions。
