import os
import uuid
import shutil
from pathlib import Path
from datetime import datetime, timezone
from typing import Optional, Tuple
from fastapi import UploadFile, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.document import Document
from app.models.user import User

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain"
}

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB

class DocumentService:
    @staticmethod
    def save_upload_file(
        db: Session,
        upload_file: UploadFile,
        category: str,
        client_id: int,
        uploader: User,
        project_id: Optional[int] = None
    ) -> Document:
        filename = upload_file.filename or "document.bin"
        mime_type = upload_file.content_type or "application/octet-stream"

        # Unique file naming
        ext = Path(filename).suffix.lower()
        unique_name = f"{uuid.uuid4().hex[:12]}_{Path(filename).stem[:30]}{ext}"
        destination_path = settings.UPLOAD_DIR / unique_name

        # Stream file to disk and measure size
        size = 0
        with open(destination_path, "wb") as buffer:
            shutil.copyfileobj(upload_file.file, buffer)
            size = destination_path.stat().st_size

        if size > MAX_FILE_SIZE:
            destination_path.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail="Fichier trop volumineux (maximum 50 Mo autorisé).")

        doc = Document(
            original_filename=filename,
            stored_filename=unique_name,
            file_path=str(destination_path),
            mime_type=mime_type,
            file_size=size,
            category=category,
            client_id=client_id,
            project_id=project_id,
            uploader_user_id=uploader.id,
            created_at=datetime.now(timezone.utc)
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return doc

    @staticmethod
    def soft_delete_document(db: Session, document_id: int, user: User) -> bool:
        doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted == False).first()
        if not doc:
            return False

        doc.is_deleted = True
        doc.deleted_at = datetime.now(timezone.utc)
        doc.deleted_by_user_id = user.id
        db.commit()
        return True

document_service = DocumentService()

