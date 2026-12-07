import os
from pathlib import Path
from dotenv import load_dotenv
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env")

def _get_database_url() -> str:
    url = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR.as_posix()}/data/innova.db").strip()
    if url.startswith("postgres://"):
        url = "postgresql+psycopg2://" + url[len("postgres://"):]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg2://" + url[len("postgresql://"):]
    return url

class Settings(BaseModel):
    PROJECT_NAME: str = "INNOVA SYSTÈME"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    SECRET_KEY: str = os.getenv("SECRET_KEY", "innova-super-secret-key-change-in-production-2026-dz")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30  # 30 days
    
    # Database
    DATABASE_URL: str = _get_database_url()
    
    # File storage (use /tmp on Vercel read-only filesystem)
    UPLOAD_DIR: Path = (Path("/tmp/innova") if os.getenv("VERCEL") else BASE_DIR) / "uploads"
    BACKUP_DIR: Path = (Path("/tmp/innova") if os.getenv("VERCEL") else BASE_DIR) / "backups"
    
    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8000",
        "capacitor://localhost",
        "http://localhost",
        "*"
    ]
    
    # Workflow Stage Deadlines in Days
    DEADLINE_DAYS_ETUDE: int = 2
    DEADLINE_DAYS_DEVIS: int = 1
    DEADLINE_DAYS_DECISION: int = 3
    DEADLINE_DAYS_ATTACHEMENT: int = 2
    DEADLINE_DAYS_DEVIS_FINAL: int = 2
    DEADLINE_DAYS_TRAVAUX: int = 7

settings = Settings()

# Ensure directories exist
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
settings.BACKUP_DIR.mkdir(parents=True, exist_ok=True)
if not os.getenv("VERCEL"):
    (BASE_DIR / "data").mkdir(parents=True, exist_ok=True)
