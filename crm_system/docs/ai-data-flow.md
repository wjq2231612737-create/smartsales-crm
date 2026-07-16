# AI 数据流与安全

## 提供的能力

客户详情的 AI 标签页提供两项辅助能力：客户销售摘要和下一次跟进建议。输出经 Zod schema 校验后才返回界面。

## 数据流

```text
已登录用户
  → POST /api/ai/customer_summary 或 /api/ai/follow_up_suggestion
  → 会话与来源校验
  → 客户可见性校验
  → 最小化上下文
  → OpenAI Responses API 结构化输出
  → Zod 校验与一次重试
  → 保存请求状态、模型信息、token 使用量和结果
```

## 发送的数据

仅发送与当前客户销售判断有关的已授权信息：客户名称、公司、来源、等级、状态、截断后的销售备注、最近 10 条跟进、未关闭商机和未完成任务。邮箱、电话和地址不会进入 AI 上下文。

字段会进行长度限制。提示词要求只依据上下文生成内容，禁止补造事实、推断个人隐私、承诺价格或合同条款。

## 可靠性控制

| 控制 | 实现 |
| --- | --- |
| 输出结构 | Responses API 结构化输出与 Zod schema |
| 超时 | 每次请求 20 秒 |
| 重试 | 首次输出校验失败时重试一次 |
| 限流 | 数据库 RPC 按用户、客户与生成类型保留请求记录并控制频率 |
| 审计 | 保存请求状态、模型、提示词版本、耗时和 token 用量 |
| 故障处理 | 统一返回安全的 AI 不可用错误 |

## 配置与隐私

`OPENAI_API_KEY` 仅存在于服务端环境变量中。缺少密钥时，CRM 的客户、商机、任务和团队功能仍可使用，AI 标签页会说明配置状态。生产环境应依据公司数据治理政策评审允许发送给模型的字段与保留期限。

OpenAI 的结构化输出和模型配置说明见 [官方 API 文档](https://developers.openai.com/api/docs/guides/structured-outputs) 与 [模型选择指南](https://developers.openai.com/api/docs/guides/latest-model)。
