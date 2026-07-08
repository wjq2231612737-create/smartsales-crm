from datetime import datetime

from fastapi import FastAPI
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine
from models import Logistics, Order, RefundPolicy
from routers import messages, tickets


app = FastAPI(title="ticket_agent_backend")

app.include_router(messages.router, prefix="/api/v1")
app.include_router(tickets.router, prefix="/api/v1")


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    seed_demo_data()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


def seed_demo_data() -> None:
    db: Session = SessionLocal()
    try:
        exists = db.execute(select(Order).limit(1)).scalar_one_or_none()
        if exists:
            return

        order = Order(
            order_no="A123456",
            user_phone="13800138000",
            product_name="蓝牙耳机",
            amount=199.00,
            status="delivered",
            paid_at=datetime.utcnow(),
        )
        logistics = Logistics(
            order_no="A123456",
            logistics_no="SF123456789",
            carrier="SF",
            status="delivered",
            latest_trace="包裹已签收",
        )
        policy = RefundPolicy(
            product_keyword="蓝牙耳机",
            policy_text="签收 7 天内可申请退款，质量问题需要人工客服复核凭证。",
            active=True,
        )
        db.add_all([order, logistics, policy])
        db.commit()
    finally:
        db.close()
