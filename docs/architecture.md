# 系统架构

## 目标

SmartSales CRM 将销售日常工作放在同一数据边界内：客户信息、联系人、跟进、商机和任务均归属组织。页面通过领域服务访问数据，数据库 RLS 再次校验组织、角色和归属关系。

## 分层

| 层 | 位置 | 职责 |
| --- | --- | --- |
| 页面与组件 | `app/`、`components/` | 服务端读取、交互表单、响应式展示和可访问性 |
| API | `app/api/`、`lib/api/` | 统一响应格式、来源校验、请求标识和错误映射 |
| 领域服务 | `services/`、`lib/ai/` | 业务规则、权限前置判断、数据映射和审计调用 |
| 数据访问 | `lib/supabase/` | 会话客户端、管理员客户端、代理刷新会话 |
| 数据库 | `supabase/migrations/` | 表、索引、RLS、触发器、RPC 和种子数据 |

## 请求路径

```text
用户操作
  → 客户端表单验证
  → /api/* 路由
  → withApiRoute 统一处理
  → requireSession 读取身份与组织
  → 领域服务执行规则
  → Supabase 查询或 RPC
  → Postgres RLS 与审计触发器
  → { data, meta, request_id } 或安全错误响应
```

写请求会检查 `Origin`，默认拒绝跨站来源。代理为页面生成一次性 CSP nonce，根布局使用动态渲染消费该 nonce。相关实现可见 `proxy.ts`、`lib/security/origin.ts` 与 `lib/api/route.ts`。

## 领域模型

```text
organization
  └─ profiles，角色：admin / manager / sales
       ├─ customers
       │   ├─ contacts
       │   ├─ follow_ups
       │   ├─ opportunities
       │   └─ tasks
       ├─ audit_logs
       ├─ ai_requests
       └─ ai_generations
```

客户删除采用软删除。业务查询会排除已删除记录。商机阶段迁移通过受控 RPC 处理，客户软删除同样通过受控 RPC 处理，避免绕开行级安全与审计逻辑。

## 页面与路由

| 页面 | 主要能力 |
| --- | --- |
| `/dashboard` | 指标、待办、近期活动与漏斗概览 |
| `/customers` | 客户检索、筛选、分页与维护 |
| `/customers/[id]` | 概览、联系人、跟进、商机、任务和 AI 助手 |
| `/opportunities` | 按阶段查看并迁移商机 |
| `/tasks` | 我的任务、团队任务、今日和逾期任务 |
| `/team` | 管理员维护成员角色与状态 |
| `/activity` | 管理员查看审计记录 |

所有 API 使用统一的成功和失败封装。未知资源与无权访问的资源均返回安全的 404 响应，避免暴露跨租户对象是否存在。

## 可维护性约定

1. 新增业务规则先写或更新领域服务测试。
2. 权限变更同时更新应用前置判断、RLS 策略和 `docs/permissions.md`。
3. 数据库结构变更以新的 Supabase migration 交付，避免改写已在生产执行的 migration。
4. 每次新增页面流程至少覆盖一个端到端关键路径。
