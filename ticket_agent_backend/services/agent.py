from datetime import datetime
from typing import Any

from sqlalchemy.orm import Session

from config import get_settings
from models import AgentRun, Message, Ticket
from schemas import AgentDecision, MessageCreate, ToolCallPlan
from services.llm import LLMService
from services.policy import build_followup_tool_plan, build_initial_tool_plan, should_handoff
from services.tools import execute_tool


class AgentService:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.llm = LLMService()

    def handle_new_message(self, db: Session, payload: MessageCreate) -> Ticket:
        message = Message(
            user_id=payload.user_id,
            user_name=payload.user_name,
            phone=payload.phone,
            channel=payload.channel,
            content=payload.content,
        )
        db.add(message)
        db.flush()

        ticket = Ticket(
            message_id=message.id,
            title=self._build_title(payload.content),
            content=payload.content,
            status="ai_processing",
        )
        db.add(ticket)
        db.commit()
        db.refresh(ticket)

        self.run(db, ticket)
        db.refresh(ticket)
        return ticket

    def run(self, db: Session, ticket: Ticket) -> None:
        agent_run = AgentRun(
            ticket_id=ticket.id,
            model=self.settings.openai_model,
            input_payload={"content": ticket.content},
        )
        db.add(agent_run)
        db.commit()
        db.refresh(agent_run)

        try:
            decision = self.llm.classify_and_extract(ticket.content)
            agent_run.llm_decision = decision.model_dump()
            agent_run.confidence = decision.confidence

            ticket.category = decision.category
            ticket.confidence = decision.confidence
            ticket.extracted_fields = decision.extracted_fields
            ticket.ai_summary = decision.summary

            tool_results = self._execute_plan(db, ticket, agent_run, decision)

            if should_handoff(decision.confidence, self.settings.confidence_threshold) and not ticket.manual_required:
                handoff = ToolCallPlan(
                    name="create_ticket",
                    arguments={
                        "reason": "low_confidence",
                        "priority": "normal",
                        "summary": "AI 置信度低",
                        "suggestion": "请人工客服复核用户诉求、订单信息和处理方案。",
                    },
                )
                log = execute_tool(db, ticket, agent_run, handoff.name, handoff.arguments)
                tool_results.append(log.tool_result or {})

            final_decision = self.llm.build_final_suggestion(ticket.content, decision, tool_results)
            ticket.ai_summary = final_decision.get("summary") or ticket.ai_summary
            ticket.ai_suggestion = final_decision.get("suggestion")
            ticket.final_answer = final_decision.get("final_answer")
            ticket.status = final_decision.get("status") or ticket.status
            if ticket.manual_required:
                ticket.status = "waiting_manual"
            ticket.manual_required = ticket.status == "waiting_manual" or ticket.manual_required
            ticket.updated_at = datetime.utcnow()

            agent_run.final_decision = final_decision
            agent_run.status = "completed"
            agent_run.finished_at = datetime.utcnow()
            db.add_all([ticket, agent_run])
            db.commit()
        except Exception as exc:
            ticket.status = "failed"
            agent_run.status = "failed"
            agent_run.error_message = str(exc)
            agent_run.finished_at = datetime.utcnow()
            db.add_all([ticket, agent_run])
            db.commit()
            raise

    def _execute_plan(
        self,
        db: Session,
        ticket: Ticket,
        agent_run: AgentRun,
        decision: AgentDecision,
    ) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        queue = build_initial_tool_plan(decision)
        executed = 0

        while queue and executed < 6:
            plan = queue.pop(0)
            log = execute_tool(db, ticket, agent_run, plan.name, plan.arguments)
            result = log.tool_result or {}
            results.append(result)
            executed += 1

            if log.success:
                queue.extend(build_followup_tool_plan(decision, plan.name, result))

        return results

    def _build_title(self, content: str) -> str:
        text = content.strip().replace("\n", " ")
        return text[:40] or "客服问题"
