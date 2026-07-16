# 贡献指南

## 本地准备

需要 Node.js 24、pnpm 11 与 Docker Desktop。安装依赖并创建本地环境文件：

```powershell
corepack enable
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm supabase:start
pnpm supabase:reset
```

详细的变量说明和演示账号见 [README](README.md)。

## 开发流程

1. 从 `main` 创建描述清晰的分支。
2. 将业务逻辑放入 `services/` 或 `lib/`，页面和组件保持职责清晰。
3. 涉及权限或数据访问时，同时更新 RLS、领域服务和对应测试。
4. 提交前执行质量检查。

```powershell
pnpm check
pnpm test:db
pnpm test:e2e
```

端到端测试会重置本地 Supabase 数据库。请勿在测试环境填入真实客户信息。

## 提交与拉取请求

提交信息采用 Conventional Commits 风格，例如 `feat: add customer import` 或 `fix: protect task update`。每个拉取请求应说明用户影响、验证方式和必要的迁移步骤。不要提交 `.env.local`、密钥、真实客户数据或构建产物。
