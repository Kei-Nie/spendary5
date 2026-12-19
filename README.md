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

消费记录保存在 Supabase 的 `public.expenses` 中。不同浏览器登录同一账号后，刷新或点击「同步记录」可读取同一天的云端数据。页面重新获得焦点时也会同步。未登录时不能读取、添加或删除消费。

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

消费通过当前用户会话读取、插入和删除。`owner_id` 与 `created_at` 由数据库生成；前端不提交 owner_id，也不使用 UPDATE/upsert。读取与删除同时使用 owner 条件，数据库 RLS 继续强制用户隔离。退出或切换账号会卸载旧账号日记，取消旧读取请求并清空界面。退出仅退出当前浏览器的会话。

保留旧的 `spendary.expenses.v1` localStorage 数据，不再将其作为日记数据读取、写入或自动导入；页面仅检测有无旧记录并提示。旧数据没有账号归属，不能自动混入任何账号。

数据库字段映射：`expense_date` 对应日记日期，`created_at` 格式化为当前浏览器的本地时间；兼容数据库中的娱乐、生活分类。消费查询按天分页读取，避免默认行数上限截断总额。

密码恢复入口为 `/spendary5/?reset-password=1`。支持验证此项目的重置邮件链接并设置新密码。完整邮件链接和密码不得写入日志或提交到仓库。
