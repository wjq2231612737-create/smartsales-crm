import json
from pathlib import Path

import pytest

from services.llm import LLMService


CASES = json.loads(
    Path("tests/fixtures/mock_customer_questions.json").read_text(encoding="utf-8")
)


@pytest.mark.parametrize("case", CASES, ids=[item["id"] for item in CASES])
def test_fallback_classification_fields_tools_and_review(case: dict) -> None:
    decision = LLMService().classify_and_extract(case["question"])

    assert decision.category == case["expected_category"]
    assert decision.need_manual is case["expected_need_manual"]

    for field_name, expected_value in case["expected_fields"].items():
        assert decision.extracted_fields.get(field_name) == expected_value

    actual_tools = [tool.name for tool in decision.tool_calls]
    assert actual_tools == case["expected_tool_calls"]

    if case["expected_need_manual"]:
        assert decision.confidence < 0.75 or actual_tools == ["create_ticket"] or decision.category == "refund_request"


def test_low_confidence_request_has_missing_context() -> None:
    decision = LLMService().classify_and_extract("我买的东西不满意，帮我处理一下")

    assert decision.category == "other"
    assert decision.confidence < 0.75
    assert decision.need_manual is True
    assert decision.tool_calls == []
