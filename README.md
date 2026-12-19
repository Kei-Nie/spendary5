# Spendary

移动优先的消费日记。每笔消费成为一颗圆点，组成当天的消费地图。

## 本地开发

需要 Node.js 24 和 npm。

```sh
npm ci
cp .env.example .env.local
# 填写 .env.local 中的 project URL 和 publishable key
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

## 邮箱账号

使用 Supabase 的邮箱和密码注册、登录及退出。注册需要两次一致的密码；若项目启用邮箱确认，完成确认后返回应用登录。

客户端仅使用 project URL 和 publishable key，不需要 service role 或 secret key。配置使用 `VITE_SUPABASE_URL` 和 `VITE_SUPABASE_PUBLISHABLE_KEY`，源码没有默认凭据。GitHub Actions 从同名 repository variables 读取配置，在构建时注入。Vite 会将这些公开配置写入浏览器资源；绝不能填入 secret key 或 service-role key。缺失配置或填写非 publishable key 时，构建会失败。

账号功能不改变消费存储：消费继续保存在 `spendary.expenses.v1`，同一浏览器中的账号共用这些记录。Supabase 已有 expenses table 及 owner 权限，但当前前端尚未连接这张表，没有消费云同步。退出仅退出当前浏览器的会话。

密码恢复入口为 `/spendary5/?reset-password=1`。支持验证此项目的重置邮件链接并设置新密码。完整邮件链接和密码不得写入日志或提交到仓库。
