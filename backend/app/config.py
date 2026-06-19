from pydantic_settings import BaseSettings

import os
import secrets

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

_SECRET_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".secret_key")


def _get_or_create_secret_key():
    if os.path.exists(_SECRET_FILE):
        with open(_SECRET_FILE, "r") as f:
            return f.read().strip()
    key = secrets.token_hex(32)
    with open(_SECRET_FILE, "w") as f:
        f.write(key)
    return key


class Settings(BaseSettings):
    DATABASE_URL: str = f"sqlite:///{os.path.join(BASE_DIR, 'stock_control.db')}"
    SECRET_KEY: str = os.getenv("SECRET_KEY", _get_or_create_secret_key())
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    class Config:
        env_file = ".env"


settings = Settings()
