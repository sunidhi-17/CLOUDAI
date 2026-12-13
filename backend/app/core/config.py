"""Application configuration using Pydantic Settings."""

from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional


class Settings(BaseSettings):
    # Application
    PROJECT_NAME: str = "Cloud Sentinel AI"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    
    # Server
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    
    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./sentinel.db"
    
    # AWS
    AWS_REGION: str = "us-east-1"
    AWS_MOCK_MODE: bool = True
    
    # AI / Gemini
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "models/gemini-1.5-flash"
    GEMINI_TEMPERATURE: float = 0.0
    
    # Security
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    
    # Logging
    LOG_LEVEL: str = "INFO"
    
    # Rate limiting
    RATE_LIMIT_REQUESTS: int = 100
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    
    # Scan settings
    MAX_SCAN_TIMEOUT_SECONDS: int = 300
    MAX_REMEDIATION_ATTEMPTS: int = 3
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )


settings = Settings()