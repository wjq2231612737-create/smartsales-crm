import os
import sys
from collections.abc import Generator
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from config import get_settings
from database import Base
from models import Logistics, Order, RefundPolicy


@pytest.fixture(autouse=True)
def disable_openai() -> Generator[None, None, None]:
    previous = os.environ.pop("OPENAI_API_KEY", None)
    get_settings.cache_clear()
    yield
    if previous is not None:
        os.environ["OPENAI_API_KEY"] = previous
    get_settings.cache_clear()


@pytest.fixture
def db_session() -> Generator[Session, None, None]:
    engine = create_engine("sqlite+pysqlite:///:memory:", future=True)
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
    session = session_factory()
    try:
        seed_data(session)
        yield session
    finally:
        session.close()
        engine.dispose()


def seed_data(session: Session) -> None:
    session.add_all(
        [
            Order(
                order_no="A10002",
                user_phone="13800138000",
                product_name="蓝牙耳机",
                amount=199.00,
                status="delivered",
            ),
            Order(
                order_no="A10015",
                user_phone="13800138000",
                product_name="行李箱",
                amount=399.00,
                status="paid",
            ),
            Order(
                order_no="A20001",
                user_phone="13800138000",
                product_name="蓝牙耳机",
                amount=199.00,
                status="shipped",
            ),
            Logistics(
                order_no="A20001",
                logistics_no="SF123456789",
                carrier="SF",
                status="in_transit",
                latest_trace="包裹已到达上海转运中心",
            ),
            RefundPolicy(
                product_keyword="蓝牙耳机",
                policy_text="签收七天内可申请退款，质量问题需要人工复核凭证。",
                active=True,
            ),
        ]
    )
    session.commit()
