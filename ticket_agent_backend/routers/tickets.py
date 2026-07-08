from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Ticket
from schemas import TicketDetail, TicketListItem, TicketListResponse, TicketStatusUpdate


router = APIRouter(prefix="/tickets", tags=["tickets"])


@router.get("", response_model=TicketListResponse)
def list_tickets(
    status: str | None = None,
    category: str | None = None,
    manual_required: bool | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> TicketListResponse:
    filters = []
    if status:
        filters.append(Ticket.status == status)
    if category:
        filters.append(Ticket.category == category)
    if manual_required is not None:
        filters.append(Ticket.manual_required.is_(manual_required))

    total_query = select(func.count()).select_from(Ticket)
    list_query = select(Ticket).order_by(Ticket.created_at.desc()).limit(limit).offset(offset)
    if filters:
        total_query = total_query.where(*filters)
        list_query = list_query.where(*filters)

    total = db.execute(total_query).scalar_one()
    tickets = db.execute(list_query).scalars().all()
    return TicketListResponse(
        items=[TicketListItem.model_validate(ticket) for ticket in tickets],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{ticket_id}", response_model=TicketDetail)
def get_ticket(ticket_id: str, db: Session = Depends(get_db)) -> TicketDetail:
    ticket = db.execute(
        select(Ticket)
        .where(Ticket.id == ticket_id)
        .options(selectinload(Ticket.tool_calls), selectinload(Ticket.agent_runs))
    ).scalar_one_or_none()
    if ticket is None:
        raise HTTPException(status_code=404, detail="ticket not found")
    return TicketDetail.model_validate(ticket)


@router.patch("/{ticket_id}/status", response_model=TicketDetail)
def update_ticket_status(
    ticket_id: str,
    payload: TicketStatusUpdate,
    db: Session = Depends(get_db),
) -> TicketDetail:
    ticket = db.execute(
        select(Ticket)
        .where(Ticket.id == ticket_id)
        .options(selectinload(Ticket.tool_calls), selectinload(Ticket.agent_runs))
    ).scalar_one_or_none()
    if ticket is None:
        raise HTTPException(status_code=404, detail="ticket not found")

    if payload.action == "accept_suggestion":
        ticket.status = "resolved"
        ticket.manual_required = False
    elif payload.action == "handoff":
        ticket.status = "waiting_manual"
        ticket.manual_required = True
    elif payload.action == "close":
        ticket.status = "closed"
        ticket.manual_required = False

    ticket.updated_at = datetime.utcnow()
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return TicketDetail.model_validate(ticket)
