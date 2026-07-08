# AI 工单处理 Agent 后端

## 项目介绍

本项目是一个面向电商客服场景的 AI 工单处理 Agent。系统接收用户原始问题，保存消息和工单，调用大模型完成意图分类与字段抽取，并根据结构化决策调用业务工具。工具结果会进入工单上下文，系统最终生成处理建议，并把低置信度或高风险问题转入人工处理。

当前后端使用 FastAPI、SQLAlchemy、MySQL、OpenAI function calling 和 JSON Schema。没有配置大模型密钥时，系统会启用本地规则兜底，方便演示和测试。

## 架构图说明

```text
用户问题
  ↓
FastAPI 消息接口
  ↓
消息表与工单表
  ↓
Agent 服务
  ↓
LLM 分类与字段抽取
  ↓
工具调度层
  ↓
订单查询  物流查询  退款规则  创建人工工单
  ↓
工具调用日志
  ↓
AI 建议与工单状态
  ↓
后台列表与详情页
```

## 核心功能

1. 用户提交客服问题。
2. 保存原始消息。
3. AI 自动分类，覆盖订单、物流、退款、发票、投诉、账户、商品咨询等场景。
4. 抽取订单号、手机号、商品名、退款原因、物流号、发票抬头、税号、用户账号等字段。
5. 使用结构化 JSON 表示模型决策。
6. 根据模型决策调用 query_order、query_logistics、check_refund_policy、create_ticket。
7. 保存每次工具调用的入参、结果、耗时和异常。
8. 生成 AI 处理建议。
9. 低置信度或高风险场景自动转人工。
10. 提供工单列表、详情和状态更新接口。

## 功能截图占位

1. 后台工单列表截图：docs/screenshots/dashboard.png
2. 工单详情与工具调用时间线截图：docs/screenshots/ticket_detail.png
3. 用户问题测试入口截图：docs/screenshots/submit_panel.png
4. 人工处理按钮截图：docs/screenshots/actions.png

## 启动方式

### Docker Compose

```powershell
cd C:\Codex_Workspace\ticket_agent_backend
docker compose build
docker compose up
```

服务启动后访问：

```text
http://localhost:8000/docs
```

### 配置大模型

```powershell
$env:OPENAI_API_KEY="你的密钥"
docker compose up
```

如果不配置密钥，系统会使用本地规则兜底，仍可完成演示和测试。

### 运行测试

```powershell
cd C:\Codex_Workspace\ticket_agent_backend
.\.venv\Scripts\pytest.exe
```

## 核心 API

### 提交客服问题

```text
POST /api/v1/messages
```

请求示例：

```json
{
  "user_id": "user_001",
  "phone": "13800138000",
  "channel": "web",
  "content": "订单 A10002 的蓝牙耳机有质量问题，我要退款"
}
```

### 查询工单列表

```text
GET /api/v1/tickets
```

支持参数：

```text
status
category
manual_required
limit
offset
```

### 查询工单详情

```text
GET /api/v1/tickets/{ticket_id}
```

返回内容包括：

1. 用户原始问题。
2. AI 分类。
3. 字段抽取结果。
4. AI 建议。
5. Agent 执行记录。
6. 工具调用日志。

### 更新工单状态

```text
PATCH /api/v1/tickets/{ticket_id}/status
```

请求示例：

```json
{
  "action": "handoff",
  "status": "waiting_manual"
}
```

## 测试材料

模拟客服问题位于：

```text
tests/fixtures/mock_customer_questions.json
```

当前包含 20 条样本，覆盖：

1. 物流查询。
2. 退款和换货。
3. 发票申请。
4. 投诉升级。
5. 账户异常。
6. 商品咨询。
7. 订单和支付查询。
8. 低置信度兜底。

测试文件：

```text
tests/test_llm_classification.py
tests/test_agent_flow.py
```

测试覆盖：

1. 分类结果。
2. 字段抽取。
3. 工具调用计划。
4. 工具调用日志。
5. 低置信度转人工。
6. 退款类问题进入人工复核。
7. 结构化模型决策接入 Agent。

## 技术难点

1. 结构化输出稳定性  
   大模型输出通过 JSON Schema 约束，后端使用 Pydantic 校验，避免自由文本进入业务流程。

2. 工具调用可追踪  
   每次工具调用都会记录工具名、入参、结果、耗时和异常，方便排查模型决策和业务工具问题。

3. 人工审核策略  
   退款、投诉、账户处罚、低置信度问题会进入人工队列，降低自动处理带来的业务风险。

4. 多场景字段抽取  
   不同意图依赖不同字段，例如物流号、订单号、发票抬头、税号、账号和退款原因，字段缺失会影响置信度和处理路径。

5. 可测试的 Agent 流程  
   本地规则兜底让测试不依赖外部大模型服务，可以稳定验证分类、抽取、工具调用和状态流转。

## 可优化方向

1. 引入异步队列，把 Agent 执行从提交接口中解耦。
2. 增加工单 SLA、优先级策略和客服分配规则。
3. 将退款规则、发票规则和账户规则做成可配置策略中心。
4. 接入真实订单、物流、发票和账号风控系统。
5. 增加人工反馈闭环，用客服处理结果优化分类和建议。
6. 增加 RAG 知识库，支持商品规则、售后政策和活动说明问答。
7. 增加更细粒度的审计日志和敏感字段脱敏。
8. 增加前端可视化链路追踪，展示每次 Agent 决策依据。

## 简历项目描述

设计并实现电商客服 AI 工单处理 Agent，基于 FastAPI、MySQL、React 和大模型 function calling 构建自动化客服后台。系统支持用户问题提交、意图分类、结构化字段抽取、订单和物流查询、退款规则校验、人工工单创建、工具调用日志留存和后台工单处理。通过 JSON Schema 与 Pydantic 保证模型输出稳定性，通过低置信度与高风险策略控制自动化边界，并编写 20 条业务样本和单元测试覆盖分类、抽取、工具调用和人工审核流程。

## 面试口述项目讲解

这个项目解决的是电商客服问题进入后台后的自动分流和辅助处理。用户提交问题后，后端会先保存原始消息和工单，再由 Agent 调用大模型完成意图分类和关键字段抽取，例如订单号、手机号、商品名、退款原因和物流号。模型输出会被限制成结构化 JSON，后端根据结果选择调用订单查询、物流查询、退款规则校验或创建人工工单等工具。每次工具调用都会落库，客服在后台可以看到 AI 分类、提取字段、工具调用链路和处理建议。退款、投诉、账户处罚和低置信度问题会自动转人工，保证业务风险可控。为了便于演示和测试，我还实现了本地规则兜底，并用 20 条模拟客服问题验证分类、抽取、工具调用和人工审核逻辑。
