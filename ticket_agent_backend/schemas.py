from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class MessageCreate(BaseModel):
    user_id: str | None = None
    user_name: str | None = None
    phone: str | None = None
    channel: str = "web"
    content: str = Field(min_length=1, max_length=5000)


class SubmitMessageResponse(BaseModel):
    message_id: str
    ticket_id: str
    status: str
    category: str | None = None
    confidence: float | None = None


class ToolCallPlan(BaseModel):
    name: Literal["query_order", "query_logistics", "check_refund_policy", "create_ticket"]
    arguments: dict[str, Any] = Field(default_factory=dict)


class AgentDecision(BaseModel):
    category: str = "other"
    confidence: float = 0.0
    extracted_fields: dict[str, Any] = Field(default_factory=dict)
    missing_fields: list[str] = Field(default_factory=list)
    need_manual: bool = False
    tool_calls: list[ToolCallPlan] = Field(default_factory=list)
    summary: str = ""


class ToolCallOut(BaseModel):
    id: str
    tool_name: str
    tool_arguments: dict[str, Any]
    tool_result: dict[str, Any] | None
    success: bool
    error_message: str | None
    latency_ms: int | None
    created_at: datetime

    model_config = {"from_attributes": True}


class AgentRunOut(BaseModel):
    id: str
    model: str
    llm_decision: dict[str, Any] | None
    final_decision: dict[str, Any] | None
    confidence: float | None
    status: str
    error_message: str | None
    created_at: datetime
    finished_at: datetime | None

    model_config = {"from_attributes": True}


class TicketListItem(BaseModel):
    id: str
    title: str
    category: str | None
    status: str
    priority: str
    confidence: float | None
    manual_required: bool
    ai_summary: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TicketDetail(TicketListItem):
    content: str
    extracted_fields: dict[str, Any] | None
    ai_suggestion: str | None
    final_answer: str | None
    message_id: str
    tool_calls: list[ToolCallOut] = Field(default_factory=list)
    agent_runs: list[AgentRunOut] = Field(default_factory=list)


class TicketListResponse(BaseModel):
    items: list[TicketListItem]
    total: int
    limit: int
    offset: int


class TicketStatusUpdate(BaseModel):
    action: Literal["accept_suggestion", "handoff", "close"]
    status: Literal["resolved", "waiting_manual", "closed"]
