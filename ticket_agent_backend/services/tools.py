from datetime import datetime
from time import perf_counter
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from models import AgentRun, Logistics, Order, RefundPolicy, Ticket, ToolCall


def query_order(db: Session, arguments: dict[str, Any]) -> dict[str, Any]:
    order_no = arguments.get("order_no")
    phone = arguments.get("phone")
    conditions = []

    if order_no:
        conditions.append(Order.order_no == order_no)
    if phone:
        conditions.append(Order.user_phone == phone)

    if not conditions:
        return {"found": False, "message": "缺少订单号或手机号"}

    order = db.execute(select(Order).where(or_(*conditions))).scalar_one_or_none()
    if not order:
        return {"found": False, "message": "未查询到订单"}

    return {
        "found": True,
        "order": {
            "order_no": order.order_no,
            "phone": order.user_phone,
            "product_name": order.product_name,
            "amount": float(order.amount),
            "status": order.status,
            "paid_at": order.paid_at.isoformat() if order.paid_at else None,
        },
    }


def query_logistics(db: Session, arguments: dict[str, Any]) -> dict[str, Any]:
    order_no = arguments.get("order_no")
    logistics_no = arguments.get("logistics_no")

    conditions = []
    if order_no:
        conditions.append(Logistics.order_no == order_no)
    if logistics_no:
        conditions.append(Logistics.logistics_no == logistics_no)

    if not conditions:
        return {"found": False, "message": "缺少订单号或物流号"}

    logistics = db.execute(select(Logistics).where(or_(*conditions))).scalar_one_or_none()
    if not logistics:
        return {"found": False, "message": "未查询到物流信息"}

    return {
        "found": True,
        "logistics": {
            "order_no": logistics.order_no,
            "logistics_no": logistics.logistics_no,
            "carrier": logistics.carrier,
            "status": logistics.status,
            "latest_trace": logistics.latest_trace,
            "updated_at": logistics.updated_at.isoformat() if logistics.updated_at else None,
        },
    }


def check_refund_policy(db: Session, arguments: dict[str, Any]) -> dict[str, Any]:
    product_name = arguments.get("product_name") or ""
    order_status = arguments.get("order_status")
    refund_reason = arguments.get("refund_reason") or ""

    policies = db.execute(
        select(RefundPolicy).where(RefundPolicy.active.is_(True))
    ).scalars().all()
    matched_policy = next(
        (item for item in policies if item.product_keyword in product_name),
        None,
    )
    if matched_policy is None:
        matched_policy = next(iter(policies), None)

    refundable = order_status in {"paid", "shipped", "delivered"}
    requires_manual = order_status == "delivered" or "质量" in refund_reason

    return {
        "refundable": refundable,
        "requires_manual": requires_manual,
        "policy": matched_policy.policy_text if matched_policy else "暂无匹配退款规则",
        "reason": refund_reason,
    }


def create_ticket(db: Session, ticket: Ticket, arguments: dict[str, Any]) -> dict[str, Any]:
    ticket.manual_required = True
    ticket.status = "waiting_manual"
    ticket.priority = arguments.get("priority") or ticket.priority or "normal"
    ticket.ai_summary = arguments.get("summary") or ticket.ai_summary
    ticket.ai_suggestion = arguments.get("suggestion") or ticket.ai_suggestion
    ticket.updated_at = datetime.utcnow()
    db.add(ticket)
    db.flush()
    return {
        "created": True,
        "ticket_id": ticket.id,
        "status": ticket.status,
        "manual_required": ticket.manual_required,
    }


TOOL_REGISTRY = {
    "query_order": query_order,
    "query_logistics": query_logistics,
    "check_refund_policy": check_refund_policy,
}


def execute_tool(
    db: Session,
    ticket: Ticket,
    agent_run: AgentRun,
    tool_name: str,
    arguments: dict[str, Any],
) -> ToolCall:
    started = perf_counter()
    success = True
    result: dict[str, Any] | None = None
    error_message = None

    try:
        if tool_name == "create_ticket":
            result = create_ticket(db, ticket, arguments)
        else:
            tool = TOOL_REGISTRY[tool_name]
            result = tool(db, arguments)
    except Exception as exc:
        success = False
        error_message = str(exc)
        result = {"error": error_message}

    latency_ms = int((perf_counter() - started) * 1000)
    log = ToolCall(
        agent_run_id=agent_run.id,
        ticket_id=ticket.id,
        tool_name=tool_name,
        tool_arguments=arguments,
        tool_result=result,
        success=success,
        error_message=error_message,
        latency_ms=latency_ms,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log
