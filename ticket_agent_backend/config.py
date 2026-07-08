from functools import lru_cache
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ticket_agent_backend"
    database_url: str = (
        "mysql+pymysql://ticket_user:ticket_password@mysql:3306/"
        "ticket_agent?charset=utf8mb4"
    )
    openai_api_key: Optional[str] = None
    openai_base_url: Optional[str] = None
    openai_model: str = "gpt-4o-mini"
    confidence_threshold: float = 0.75

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


@lru_cache
def get_settings() -> Settings:
    return Settings()
