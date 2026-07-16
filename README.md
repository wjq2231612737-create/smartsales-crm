# SmartSales CRM

[![CI](https://github.com/wjq2231612737-create/smartsales-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/wjq2231612737-create/smartsales-crm/actions/workflows/ci.yml)
[![Node.js 24](https://img.shields.io/badge/node-24-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm 11](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)

面向小型销售团队的中文 CRM。它将客户资料、联系人、跟进记录、销售商机、任务、团队管理、审计记录和 AI 销售辅助集中在一个多租户工作台中。

![销售工作台截图](docs/screenshots/dashboard.png)

## 核心能力

1. 客户管理。支持筛选、搜索、分页、新建、编辑、软删除和客户详情工作区。
2. 销售协作。客户详情可管理联系人、跟进、关联商机、关联任务和 AI 助手。
3. 商机与任务。提供销售漏斗、阶段迁移、金额与概率、到期提醒、完成状态和优先级。
4. 团队与审计。管理员可管理成员状态和角色，审计页可追溯关键写入操作。
5. 角色权限。管理员、经理和销售拥有清晰的可见范围，数据库行级安全策略作为最终保护层。
6. AI 辅助。可生成客户摘要与跟进建议。未配置密钥时界面会明确提示，不影响 CRM 其它功能。

## 系统结构

```text
浏览器
  │
Next.js 页面和表单
  │
Next.js API 路由与领域服务
  │
Supabase Auth、Postgres、RLS、审计触发器和受控 RPC
  │
OpenAI Responses API，可选
```

详细设计见 [系统架构](docs/architecture.md)、[权限矩阵](docs/permissions.md) 和 [AI 数据流](docs/ai-data-flow.md)。

## 仓库结构

```text
app/              Next.js 路由、页面与 API
components/       可复用界面组件
services/         CRM 领域服务
lib/              认证、校验、权限、AI 与 Supabase 基础能力
supabase/         数据库 migration、种子数据与 RLS 测试
tests/            单元、集成与端到端测试
docs/             架构、权限、AI、部署与产品设计文档
.github/          CI、Issue 模板、PR 模板与依赖更新配置
```

## 技术栈

| 范围 | 采用技术                                       |
| ---- | ---------------------------------------------- |
| Web  | Next.js 16、React 19、TypeScript、Tailwind CSS |
| 数据 | Supabase Auth、Postgres、RLS、pgTAP            |
| AI   | OpenAI Responses API 与 Zod 结构化输出         |
| 质量 | Vitest、Testing Library、Playwright、ESLint    |

## 本地启动

前置条件：Docker Desktop、Node.js 24、pnpm 11。项目内已锁定依赖版本，Windows 环境建议使用 PowerShell。

1. 安装依赖。

   ```powershell
   pnpm install --frozen-lockfile
   ```

2. 创建本地环境文件。

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. 启动本地 Supabase，并将命令输出中的 API URL、匿名密钥和服务角色密钥填入 `.env.local`。

   ```powershell
   pnpm supabase:start
   pnpm exec supabase status
   ```

4. 创建数据库结构、RLS、演示数据和数据库测试环境。

   ```powershell
   pnpm supabase:reset
   ```

5. 启动应用。

   ```powershell
   pnpm dev --hostname 127.0.0.1
   ```

打开 `http://127.0.0.1:3000`，系统会跳转到登录页。

## 演示账号

| 角色   | 邮箱                      | 密码          |
| ------ | ------------------------- | ------------- |
| 管理员 | `admin@smartsales.demo`   | `Admin123!`   |
| 经理   | `manager@smartsales.demo` | `Manager123!` |
| 销售   | `sales@smartsales.demo`   | `Sales123!`   |

这些账号仅供本地演示。生产环境应通过 Supabase Auth 创建真实成员，并替换演示数据。

## 环境变量

| 变量                                   | 用途                         | 必填     |
| -------------------------------------- | ---------------------------- | -------- |
| `NEXT_PUBLIC_APP_URL`                  | 当前应用的完整公开地址       | 是       |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase 项目 URL            | 是       |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase 公开发布密钥        | 任选其一 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | 兼容旧项目的匿名密钥         | 任选其一 |
| `SUPABASE_SERVICE_ROLE_KEY`            | 仅服务端用于管理员操作的密钥 | 是       |
| `OPENAI_API_KEY`                       | AI 功能密钥                  | 否       |
| `OPENAI_MODEL`                         | AI 模型，默认 `gpt-5.6`      | 否       |

公开变量可进入浏览器。服务角色密钥和 OpenAI 密钥只能保存在部署平台的服务端环境变量中，绝不提交到仓库。

## 验证命令

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm test:db
pnpm check
```

端到端测试会重置本地数据库，并使用 Chrome 执行管理员、经理、销售和移动端关键流程。

## 部署与运维

生产部署步骤、变量配置、数据库迁移、验证和回滚说明见 [部署手册](docs/deployment.md)。

项目还提供：

1. [架构与接口说明](docs/architecture.md)
2. [权限与数据边界](docs/permissions.md)
3. [AI 数据与安全说明](docs/ai-data-flow.md)
4. [截图维护说明](docs/screenshots/README.md)
5. [产品规格](docs/specifications/2026-07-15-smartsales-crm-design.md)

## 协作与安全

提交规范、分支建议和本地验证流程见 [贡献指南](CONTRIBUTING.md)。发现安全问题时，请遵循 [安全策略](SECURITY.md) 私下报告，不要在 Issue 中公开密钥、客户数据或可利用细节。

## 当前边界

MVP 已覆盖核心销售流程。文件附件、邮件和日历同步、批量导入导出、消息通知及 BI 报表属于后续迭代范围。

## 后续继续开发

新任务可直接引用本 README 与 `docs/`。推荐先执行本地启动步骤，再查看产品规格与架构文档，然后按领域服务、路由、页面、测试的顺序扩展功能。
