from typing import Any

from schemas import AgentDecision, ToolCallPlan


def should_handoff(confidence: float, threshold: float) -> bool:
    return confidence < threshold


def build_initial_tool_plan(decision: AgentDecision) -> list[ToolCallPlan]:
    if decision.tool_calls:
        return decision.tool_calls

    fields = decision.extracted_fields
    category = decision.category

    if category == "logistics_query":
        if not fields.get("order_no") and not fields.get("logistics_no") and fields.get("phone"):
            return [
                ToolCallPlan(
                    name="query_order",
                    arguments={
                        "phone": fields.get("phone"),
                    },
                )
            ]
        return [
            ToolCallPlan(
                name="query_logistics",
                arguments={
                    "order_no": fields.get("order_no"),
                    "logistics_no": fields.get("logistics_no"),
                    "phone": fields.get("phone"),
                },
            )
        ]

    if category == "refund_request":
        return [
            ToolCallPlan(
                name="query_order",
                arguments={
                    "order_no": fields.get("order_no"),
                    "phone": fields.get("phone"),
                },
            )
        ]

    if category == "order_query":
        return [
            ToolCallPlan(
                name="query_order",
                arguments={
                    "order_no": fields.get("order_no"),
                    "phone": fields.get("phone"),
                },
            )
        ]

    return []


def build_followup_tool_plan(
    decision: AgentDecision,
    previous_tool: str,
    previous_result: dict[str, Any],
) -> list[ToolCallPlan]:
    fields = decision.extracted_fields

    if previous_tool == "query_order" and decision.category == "refund_request":
        order = previous_result.get("order") or {}
        return [
            ToolCallPlan(
                name="check_refund_policy",
                arguments={
                    "order_no": order.get("order_no") or fields.get("order_no"),
                    "product_name": order.get("product_name") or fields.get("product_name"),
                    "order_status": order.get("status"),
                    "refund_reason": fields.get("refund_reason"),
                },
            )
        ]

    if previous_tool == "query_order" and decision.category == "logistics_query":
        order = previous_result.get("order") or {}
        if order.get("order_no"):
            return [
                ToolCallPlan(
                    name="query_logistics",
                    arguments={
                        "order_no": order.get("order_no"),
                        "logistics_no": fields.get("logistics_no"),
                    },
                )
            ]

    if previous_tool == "check_refund_policy" and decision.category == "refund_request":
        return [
            ToolCallPlan(
                name="create_ticket",
                arguments={
                    "reason": "refund_request",
                    "priority": "normal",
                    "summary": "用户发起退款请求",
                    "suggestion": previous_result.get("policy") or "请人工复核退款条件",
                },
            )
        ]

    return []
