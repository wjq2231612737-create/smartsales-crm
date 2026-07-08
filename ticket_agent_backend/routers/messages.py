from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from schemas import MessageCreate, SubmitMessageResponse
from services.agent import AgentService


router = APIRouter(prefix="/messages", tags=["messages"])


@router.post("", response_model=SubmitMessageResponse)
def submit_message(payload: MessageCreate, db: Session = Depends(get_db)) -> SubmitMessageResponse:
    ticket = AgentService().handle_new_message(db, payload)
    return SubmitMessageResponse(
        message_id=ticket.message_id,
        ticket_id=ticket.id,
        status=ticket.status,
        category=ticket.category,
        confidence=ticket.confidence,
    )
