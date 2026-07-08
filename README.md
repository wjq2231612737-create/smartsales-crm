# AI Ticket Agent

电商客服 AI 工单处理系统，包含 FastAPI 后端、React 运营后台、MySQL 数据库和 Docker Compose 部署配置。系统用于接收用户客服问题，自动完成意图分类、字段抽取、工具调用、工具日志保存和人工审核分流。

## 功能概览

1. 用户提交客服问题。
2. AI 自动识别物流、退款、发票、投诉、账户、商品咨询等场景。
3. 抽取订单号、手机号、商品名、退款原因、物流号、发票抬头、税号等字段。
4. 根据结构化决策调用订单查询、物流查询、退款规则校验和创建人工工单工具。
5. 保存每次工具调用入参、结果、耗时和异常。
6. 退款、投诉、账户风险和低置信度问题自动转人工。
7. 客服后台展示工单列表、AI 建议、提取字段、工具调用记录和处理状态。
8. 支持接受建议、转人工和关闭工单。

## 技术栈

1. 后端：Python、FastAPI、SQLAlchemy、Pydantic。
2. 数据库：MySQL，测试环境支持 SQLite。
3. 前端：React、TypeScript、Vite、Lucide Icons。
4. AI 能力：大模型 function calling、结构化 JSON 输出、本地规则兜底。
5. 部署：Docker Compose、Nginx。
6. 测试：pytest，包含 20 条模拟客服问题。

## 项目结构

```text
.
  ticket_agent_backend/
    main.py
    models.py
    schemas.py
    routers/
    services/
    tests/
    docs/
    Dockerfile
  ticket_agent_frontend/
    src/
      api/
      components/
      App.tsx
      styles.css
    Dockerfile
    nginx.conf
  docker-compose.yml
  RESUME.md
```

## 架构说明

```text
React 客服后台
  ↓
FastAPI API
  ↓
消息表与工单表
  ↓
Agent 服务
  ↓
LLM 分类与字段抽取
  ↓
工具调度层
  ↓
订单查询  物流查询  退款规则  人工工单
  ↓
工具调用日志
  ↓
AI 建议与工单状态
```

## 本地 Docker 部署

先确保 Docker 可以拉取基础镜像：

```powershell
docker pull python:3.11-slim
docker pull node:20-alpine
docker pull nginx:1.27-alpine
docker pull mysql:8.4
```

启动完整项目：

```powershell
cd C:\Codex_Workspace
docker compose up -d --build
```

访问地址：

```text
前端：http://127.0.0.1:5173
后端：http://127.0.0.1:8000
接口文档：http://127.0.0.1:8000/docs
```

查看日志：

```powershell
docker compose logs -f api
docker compose logs -f frontend
```

停止服务：

```powershell
docker compose down
```

清空数据库：

```powershell
docker compose down -v
```

## 本地开发运行

后端：

```powershell
cd C:\Codex_Workspace\ticket_agent_backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

前端：

```powershell
cd C:\Codex_Workspace\ticket_agent_frontend
npm install
npm run dev
```

## 核心 API

提交客服问题：

```text
POST /api/v1/messages
```

查询工单列表：

```text
GET /api/v1/tickets
```

查询工单详情：

```text
GET /api/v1/tickets/{ticket_id}
```

更新工单状态：

```text
PATCH /api/v1/tickets/{ticket_id}/status
```

## 测试

```powershell
cd C:\Codex_Workspace\ticket_agent_backend
.\.venv\Scripts\pytest.exe
```

当前测试覆盖：

1. 20 条模拟客服问题分类。
2. 关键字段抽取。
3. 工具调用计划。
4. 工具调用日志。
5. 退款和低置信度转人工。
6. Agent 主流程状态流转。

## 展示材料

1. 后端详细 README：ticket_agent_backend/README.md
2. 模拟客服问题：ticket_agent_backend/docs/mock_cases.md
3. 简历和面试文案：RESUME.md
4. 截图占位：ticket_agent_backend/docs/screenshots/
