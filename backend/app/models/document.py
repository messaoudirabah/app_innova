from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, BigInteger
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    mime_type = Column(String(100), nullable=False)
    file_size = Column(BigInteger, default=0)
    
    # Categories: ETUDE, DEVIS, DEVIS_FINAL, ATTACHEMENT, GARANTIE, MAINTENANCE, PHOTOS, CONTRACTS, OTHER
    category = Column(String(50), default="OTHER", index=True)
    
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    uploader_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    version = Column(Integer, default=1)
    
    # Soft deletion
    is_deleted = Column(Boolean, default=False, index=True)
    deleted_at = Column(DateTime, nullable=True)
    deleted_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    created_at = Column(DateTime, default=utc_now)

    client = relationship("Client", back_populates="documents")
    project = relationship("Project")
    uploader = relationship("User", foreign_keys=[uploader_user_id])
    deleted_by = relationship("User", foreign_keys=[deleted_by_user_id])

