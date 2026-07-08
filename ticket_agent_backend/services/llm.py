import json
import re
from typing import Any

from openai import OpenAI

from config import get_settings
from schemas import AgentDecision, ToolCallPlan


TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "query_order",
            "description": "根据订单号或手机号查询订单",
            "parameters": {
                "type": "object",
                "properties": {
                    "order_no": {"type": "string"},
                    "phone": {"type": "string"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "query_logistics",
            "description": "根据订单号或物流号查询物流状态",
            "parameters": {
                "type": "object",
                "properties": {
                    "order_no": {"type": "string"},
                    "logistics_no": {"type": "string"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "check_refund_policy",
            "description": "根据商品、订单状态和退款原因检查退款规则",
            "parameters": {
                "type": "object",
                "properties": {
                    "order_no": {"type": "string"},
                    "product_name": {"type": "string"},
                    "order_status": {"type": "string"},
                    "refund_reason": {"type": "string"},
                },
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "create_ticket",
            "description": "创建人工客服处理工单",
            "parameters": {
                "type": "object",
                "properties": {
                    "reason": {"type": "string"},
                    "priority": {"type": "string"},
                    "summary": {"type": "string"},
                    "suggestion": {"type": "string"},
                },
                "required": ["reason", "summary", "suggestion"],
            },
        },
    },
]


DECISION_SCHEMA = {
    "name": "ticket_agent_decision",
    "schema": {
        "type": "object",
        "additionalProperties": False,
        "properties": {
            "category": {
                "type": "string",
                "enum": [
                    "order_query",
                    "logistics_query",
                    "refund_request",
                    "invoice_request",
                    "account_issue",
                    "product_consultation",
                    "product_issue",
                    "complaint",
                    "other",
                ],
            },
            "confidence": {"type": "number"},
            "extracted_fields": {
                "type": "object",
                "additionalProperties": True,
                "properties": {
                    "order_no": {"type": ["string", "null"]},
                    "phone": {"type": ["string", "null"]},
                    "product_name": {"type": ["string", "null"]},
                    "refund_reason": {"type": ["string", "null"]},
                    "logistics_no": {"type": ["string", "null"]},
                },
            },
            "missing_fields": {
                "type": "array",
                "items": {"type": "string"},
            },
            "need_manual": {"type": "boolean"},
            "tool_calls": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": False,
                    "properties": {
                        "name": {
                            "type": "string",
                            "enum": [
                                "query_order",
                                "query_logistics",
                                "check_refund_policy",
                                "create_ticket",
                            ],
                        },
                        "arguments": {"type": "object", "additionalProperties": True},
                    },
                    "required": ["name", "arguments"],
                },
            },
            "summary": {"type": "string"},
        },
        "required": [
            "category",
            "confidence",
            "extracted_fields",
            "missing_fields",
            "need_manual",
            "tool_calls",
            "summary",
        ],
    },
    "strict": False,
}


class LLMService:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.client = None
        if self.settings.openai_api_key:
            kwargs: dict[str, Any] = {"api_key": self.settings.openai_api_key}
            if self.settings.openai_base_url:
                kwargs["base_url"] = self.settings.openai_base_url
            self.client = OpenAI(**kwargs)

    def classify_and_extract(self, content: str) -> AgentDecision:
        if self.client is None:
            return self._fallback_decision(content)

        response = self.client.chat.completions.create(
            model=self.settings.openai_model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "你是客服工单 Agent。你必须识别意图，抽取订单号、手机号、"
                        "商品名、退款原因、物流号，并返回结构化 JSON。"
                    ),
                },
                {"role": "user", "content": content},
            ],
            tools=TOOL_DEFINITIONS,
            tool_choice="auto",
            response_format={"type": "json_schema", "json_schema": DECISION_SCHEMA},
        )
        message = response.choices[0].message

        if message.tool_calls:
            fallback = self._fallback_decision(content)
            fallback.tool_calls = [
                ToolCallPlan(
                    name=tool.function.name,
                    arguments=json.loads(tool.function.arguments or "{}"),
                )
                for tool in message.tool_calls
            ]
            return fallback

        if not message.content:
            return self._fallback_decision(content)

        data = json.loads(message.content)
        return AgentDecision.model_validate(data)

    def build_final_suggestion(
        self,
        content: str,
        decision: AgentDecision,
        tool_results: list[dict[str, Any]],
    ) -> dict[str, Any]:
        if self.client is None:
            return self._fallback_final_suggestion(decision, tool_results)

        response = self.client.chat.completions.create(
            model=self.settings.openai_model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "你是客服主管，请基于用户问题、意图分类和工具结果，输出处理建议。"
                        "返回 JSON，字段为 summary、suggestion、final_answer、status。"
                    ),
                },
                {
                    "role": "user",
                    "content": json.dumps(
                        {
                            "content": content,
                            "decision": decision.model_dump(),
                            "tool_results": tool_results,
                        },
                        ensure_ascii=False,
                    ),
                },
            ],
            response_format={"type": "json_object"},
        )
        content_text = response.choices[0].message.content or "{}"
        return json.loads(content_text)

    def _fallback_decision(self, content: str) -> AgentDecision:
        fields = self._extract_fields(content)
        lowered = content.lower()

        category = "other"
        confidence = 0.55
        need_manual = False
        if any(word in content for word in ["投诉", "差评", "举报", "升级处理"]):
            category = "complaint"
            confidence = 0.86
            need_manual = True
        elif any(word in content for word in ["账号", "账户", "登录", "限制下单", "封号", "风控"]):
            category = "account_issue"
            confidence = 0.84 if fields.get("user_id") or fields.get("phone") else 0.72
            need_manual = True
        elif any(word in content for word in ["发票", "抬头", "税号"]):
            category = "invoice_request"
            confidence = 0.86 if fields.get("order_no") else 0.7
            need_manual = True
        elif any(word in content for word in ["退款", "退货", "不想要", "质量问题", "换货"]):
            category = "refund_request"
            confidence = 0.88 if fields.get("order_no") or fields.get("phone") else 0.68
            need_manual = True
        elif any(word in content for word in ["物流", "快递", "到哪", "配送"]):
            category = "logistics_query"
            confidence = 0.85 if fields.get("order_no") or fields.get("logistics_no") else 0.66
        elif any(word in content for word in ["能不能", "支持", "适合", "尺寸", "颜色", "库存", "保修", "材质"]):
            category = "product_consultation"
            confidence = 0.82 if fields.get("product_name") else 0.74
        elif any(word in content for word in ["订单", "购买", "支付"]) or "order" in lowered:
            category = "order_query"
            confidence = 0.82 if fields.get("order_no") or fields.get("phone") else 0.64

        missing_fields = []
        if category in {"order_query", "logistics_query", "refund_request", "invoice_request"}:
            if not fields.get("order_no") and not fields.get("phone"):
                missing_fields.append("order_no_or_phone")
        if category == "logistics_query" and not fields.get("logistics_no") and not fields.get("order_no"):
            missing_fields.append("logistics_no_or_order_no")
        if category == "invoice_request" and not fields.get("invoice_title"):
            missing_fields.append("invoice_title")

        tool_calls: list[ToolCallPlan] = []
        if category == "order_query":
            tool_calls.append(ToolCallPlan(name="query_order", arguments=fields))
        if category == "logistics_query":
            if fields.get("order_no") or fields.get("logistics_no"):
                tool_calls.append(ToolCallPlan(name="query_logistics", arguments=fields))
            else:
                tool_calls.append(ToolCallPlan(name="query_order", arguments=fields))
        if category == "refund_request":
            tool_calls.append(ToolCallPlan(name="query_order", arguments=fields))
        if category in {"invoice_request", "complaint", "account_issue"}:
            priority = "high" if category in {"complaint", "account_issue"} else "normal"
            tool_calls.append(
                ToolCallPlan(
                    name="create_ticket",
                    arguments={
                        "reason": category,
                        "priority": priority,
                        "summary": f"用户问题分类为 {category}",
                        "suggestion": "请人工客服复核并处理。",
                    },
                )
            )

        return AgentDecision(
            category=category,
            confidence=confidence,
            extracted_fields=fields,
            missing_fields=missing_fields,
            need_manual=need_manual or confidence < self.settings.confidence_threshold,
            tool_calls=tool_calls,
            summary=f"识别为 {category}",
        )

    def _extract_fields(self, content: str) -> dict[str, Any]:
        order_match = re.search(r"(?:订单号|订单|order)[：:\s]*([A-Za-z0-9][A-Za-z0-9_-]{5,})", content, re.I)
        phone_match = re.search(r"1[3-9]\d{9}", content)
        logistics_match = re.search(r"(?:物流号|快递单号)[：:\s]*([A-Za-z0-9][A-Za-z0-9_-]{5,})", content)
        if logistics_match is None:
            logistics_match = re.search(r"\b((?:SF|YT|JD|ZTO|STO)[A-Za-z0-9]{6,})\b", content, re.I)
        user_match = re.search(r"(?:用户|账号|账户|user_id)[：:\s]*([A-Za-z0-9_]{3,})", content, re.I)
        tax_match = re.search(r"(?:税号|纳税人识别号)[：:\s]*([A-Z0-9]{8,20})", content, re.I)
        invoice_title_match = re.search(r"发票抬头(?:是|为|：|:|\s)*([\u4e00-\u9fa5A-Za-z0-9_]{2,40})", content)

        product_name = None
        for keyword in ["蓝牙耳机", "运动鞋", "手机壳", "咖啡机", "羽绒服", "行李箱", "洗面奶"]:
            if keyword in content:
                product_name = keyword
                break
        if product_name is None:
            product_match = re.search(r"(?:商品|购买的|买的)[：:\s]*([\u4e00-\u9fa5A-Za-z0-9_]{2,30})", content)
            if product_match:
                product_name = product_match.group(1)

        refund_reason = None
        if "不想要" in content:
            refund_reason = "不想要了"
        elif "质量" in content:
            refund_reason = "质量问题"
        elif "破损" in content:
            refund_reason = "商品破损"
        elif "发错" in content:
            refund_reason = "商家发错商品"
        elif "没收到" in content:
            refund_reason = "未收到商品"

        return {
            "order_no": order_match.group(1) if order_match else None,
            "phone": phone_match.group(0) if phone_match else None,
            "user_id": user_match.group(1) if user_match else None,
            "product_name": product_name,
            "refund_reason": refund_reason,
            "logistics_no": logistics_match.group(1) if logistics_match else None,
            "invoice_title": invoice_title_match.group(1) if invoice_title_match else None,
            "tax_no": tax_match.group(1) if tax_match else None,
        }

    def _fallback_final_suggestion(
        self,
        decision: AgentDecision,
        tool_results: list[dict[str, Any]],
    ) -> dict[str, Any]:
        status = "resolved"
        suggestion = "可根据工具查询结果回复用户。"

        if decision.confidence < self.settings.confidence_threshold or decision.need_manual:
            status = "waiting_manual"
            suggestion = "置信度低，建议人工客服复核用户诉求和关键信息。"
        elif decision.category in {"refund_request", "complaint", "account_issue", "invoice_request"}:
            status = "waiting_manual"
            suggestion = "该问题已进入人工处理队列，请客服结合工具结果复核。"
        elif any(result.get("found") is False for result in tool_results):
            status = "waiting_manual"
            suggestion = "关键信息未查询到，建议人工补充核实。"

        return {
            "summary": decision.summary,
            "suggestion": suggestion,
            "final_answer": suggestion,
            "status": status,
        }
