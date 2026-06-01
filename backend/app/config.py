from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    SECRET_KEY: str = "knowledge-base-secret-key-change-in-production-64chars!!"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_HOURS: int = 24
    DATABASE_URL: str = "sqlite:///./knowledge_base.db"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
