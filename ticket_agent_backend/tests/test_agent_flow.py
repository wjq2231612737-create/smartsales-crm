from sqlalchemy import select

from models import Message, Ticket, ToolCall
from schemas import AgentDecision, MessageCreate, ToolCallPlan
from services.agent import AgentService
from services.llm import LLMService


def tool_names_for_ticket(db_session, ticket_id: str) -> list[str]:
    return [
        item.tool_name
        for item in db_session.execute(
            select(ToolCall).where(ToolCall.ticket_id == ticket_id).order_by(ToolCall.created_at)
        ).scalars()
    ]


def test_refund_flow_calls_order_policy_and_handoff_tools(db_session) -> None:
    payload = MessageCreate(
        user_id="user_001",
        phone="13800138000",
        content="订单 A10002 的蓝牙耳机有质量问题，我要退款",
    )

    ticket = AgentService().handle_new_message(db_session, payload)
    tools = tool_names_for_ticket(db_session, ticket.id)

    assert ticket.category == "refund_request"
    assert ticket.extracted_fields["order_no"] == "A10002"
    assert ticket.extracted_fields["refund_reason"] == "质量问题"
    assert tools == ["query_order", "check_refund_policy", "create_ticket"]
    assert ticket.manual_required is True
    assert ticket.status == "waiting_manual"


def test_logistics_flow_calls_logistics_tool_and_resolves(db_session) -> None:
    payload = MessageCreate(
        user_id="user_001",
        phone="13800138000",
        content="快递单号 SF123456789 到哪里了",
    )

    ticket = AgentService().handle_new_message(db_session, payload)
    tools = tool_names_for_ticket(db_session, ticket.id)

    assert ticket.category == "logistics_query"
    assert ticket.extracted_fields["logistics_no"] == "SF123456789"
    assert tools == ["query_logistics"]
    assert ticket.manual_required is False
    assert ticket.status == "resolved"


def test_low_confidence_flow_creates_manual_ticket(db_session) -> None:
    payload = MessageCreate(
        user_id="user_002",
        content="我买的东西不满意，帮我处理一下",
    )

    ticket = AgentService().handle_new_message(db_session, payload)
    tools = tool_names_for_ticket(db_session, ticket.id)

    assert ticket.category == "other"
    assert ticket.confidence is not None
    assert ticket.confidence < 0.75
    assert tools == ["create_ticket"]
    assert ticket.manual_required is True
    assert ticket.status == "waiting_manual"


def test_tool_call_log_records_arguments_and_result(db_session) -> None:
    payload = MessageCreate(
        user_id="user_003",
        phone="13800138000",
        content="订单 A10015 支付成功了吗",
    )

    ticket = AgentService().handle_new_message(db_session, payload)
    tool_call = db_session.execute(
        select(ToolCall).where(ToolCall.ticket_id == ticket.id)
    ).scalar_one()

    assert tool_call.tool_name == "query_order"
    assert tool_call.tool_arguments["order_no"] == "A10015"
    assert tool_call.tool_result["found"] is True
    assert tool_call.success is True
    assert tool_call.latency_ms is not None


def test_agent_uses_structured_decision_from_llm(db_session, monkeypatch) -> None:
    def fake_decision(self, content: str) -> AgentDecision:
        return AgentDecision(
            category="complaint",
            confidence=0.93,
            extracted_fields={"order_no": "A90001"},
            need_manual=True,
            tool_calls=[
                ToolCallPlan(
                    name="create_ticket",
                    arguments={
                        "reason": "complaint",
                        "priority": "high",
                        "summary": "用户投诉升级",
                        "suggestion": "请主管客服跟进。",
                    },
                )
            ],
            summary="识别为 complaint",
        )

    monkeypatch.setattr(LLMService, "classify_and_extract", fake_decision)
    message = Message(user_id="user_004", content="我要投诉")
    db_session.add(message)
    db_session.flush()
    ticket = Ticket(message_id=message.id, title="我要投诉", content="我要投诉")
    db_session.add(ticket)
    db_session.commit()

    AgentService().run(db_session, ticket)
    tools = tool_names_for_ticket(db_session, ticket.id)

    assert ticket.category == "complaint"
    assert ticket.manual_required is True
    assert ticket.status == "waiting_manual"
    assert tools == ["create_ticket"]
