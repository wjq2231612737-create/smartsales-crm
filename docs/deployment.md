# 部署手册

## 发布前准备

1. 在 Supabase 创建生产项目，并保留项目引用、公开 URL、公开密钥和服务角色密钥。
2. 在部署平台创建 Web 项目。Vercel 可直接识别 Next.js 项目。
3. 在部署平台配置以下环境变量：`NEXT_PUBLIC_APP_URL`、`NEXT_PUBLIC_SUPABASE_URL`、公开 Supabase 密钥、`SUPABASE_SERVICE_ROLE_KEY`。如需 AI，再配置 `OPENAI_API_KEY` 和可选的 `OPENAI_MODEL`。
4. 生产 `NEXT_PUBLIC_APP_URL` 必须与实际 HTTPS 域名完全一致。它用于写请求的来源校验。

## 数据库发布

先在安全环境备份生产数据库。随后从本地项目目录执行：

```powershell
pnpm exec supabase login
pnpm exec supabase link --project-ref <project-ref>
pnpm exec supabase db push
```

执行后在 Supabase 控制台确认 migration 已应用、RLS 已启用、管理员账号已经建立。演示种子数据只适用于本地开发，生产环境应通过受控流程创建首位管理员。

## 应用发布

1. 将分支推送到 GitHub 私有仓库。
2. 在 Vercel 导入仓库，框架选择 Next.js。
3. 添加生产环境变量，部署并绑定 HTTPS 域名。
4. 将 `NEXT_PUBLIC_APP_URL` 更新为最终域名后再次部署。
5. 通过管理员、经理、销售三种账号验证登录、客户创建、商机迁移、任务完成与权限边界。

Next.js 内容安全策略的 nonce 模式遵循 [官方 CSP 指南](https://nextjs.org/docs/app/guides/content-security-policy)。

## 发布验证

1. 访问登录页并完成一次会话刷新。
2. 创建客户、跟进、商机和任务，确认审计记录出现。
3. 使用销售账号尝试访问另一位销售负责的客户，期望获得未找到响应。
4. 打开客户 AI 标签页。已配置密钥时验证结构化结果，未配置时验证安全提示。
5. 在 390 像素宽度下检查登录、客户详情、任务与商机页面没有横向滚动。

## 回滚

应用代码可在部署平台回滚到上一个稳定版本。数据库 migration 采用前向演进原则：发生问题时，先停止相关入口，再新增一条修复 migration。不要直接删除生产 migration。若需要恢复数据，按最近一次备份和 Supabase 的恢复流程操作。

## 参考

1. [Supabase CLI 本地开发](https://supabase.com/docs/guides/local-development/cli/getting-started)
2. [Supabase 数据库迁移](https://supabase.com/docs/guides/deployment/database-migrations)
3. [Vercel Next.js 部署](https://vercel.com/docs/frameworks/full-stack/nextjs)
