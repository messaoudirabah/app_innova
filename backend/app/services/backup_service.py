import os
import shutil
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Dict, Any
from app.core.config import settings

class BackupService:
    @staticmethod
    def create_backup() -> Dict[str, Any]:
        """
        Creates a point-in-time backup of the application database.
        """
        if not settings.DATABASE_URL.startswith("sqlite"):
            return {
                "status": "error",
                "message": "Local file backup is only supported for SQLite. Use your cloud PostgreSQL provider's automated backups."
            }

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_filename = f"innova_backup_{timestamp}.db"
        backup_path = settings.BACKUP_DIR / backup_filename

        db_path = Path(settings.DATABASE_URL.replace("sqlite:///", ""))
        if not db_path.exists():
            return {"status": "error", "message": "Source database file does not exist yet."}

        shutil.copy2(db_path, backup_path)
        size_bytes = backup_path.stat().st_size

        return {
            "status": "success",
            "filename": backup_filename,
            "path": str(backup_path),
            "size_bytes": size_bytes,
            "created_at": datetime.now(timezone.utc).isoformat()
        }

    @staticmethod
    def list_backups() -> List[Dict[str, Any]]:
        backups = []
        if not settings.BACKUP_DIR.exists():
            return backups

        for f in settings.BACKUP_DIR.glob("innova_backup_*.db"):
            stat = f.stat()
            backups.append({
                "filename": f.name,
                "size_bytes": stat.st_size,
                "created_at": datetime.fromtimestamp(stat.st_ctime, tz=timezone.utc).isoformat()
            })
        
        # Sort newest first
        backups.sort(key=lambda x: x["created_at"], reverse=True)
        return backups

backup_service = BackupService()

