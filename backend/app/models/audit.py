from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class ActivityLog(Base):
    """
    Immutable client and project activity timeline.
    Visible in client profile to trace every single event.
    """
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String(150), nullable=False)
    
    action = Column(String(100), nullable=False, index=True)  # CLIENT_CREATED, STUDY_STARTED, QUOTATION_ACCEPTED, etc.
    description = Column(Text, nullable=False)
    metadata_json = Column(JSON, default=dict)
    
    created_at = Column(DateTime, default=utc_now, index=True)

    client = relationship("Client", back_populates="activities")
    user = relationship("User")

class AuditLog(Base):
    """
    Global enterprise audit log accessible to Administrators.
    Immutable record of security and administrative operations.
    """
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String(150), nullable=False)
    
    action_type = Column(String(50), nullable=False, index=True)  # LOGIN, LOGOUT, CREATE, UPDATE, DELETE, PERMISSION_CHANGE
    entity_type = Column(String(50), nullable=False, index=True)  # CLIENT, USER, QUOTATION, DOCUMENT, MAINTENANCE, WORKFLOW
    entity_id = Column(String(100), nullable=True)
    
    old_values = Column(JSON, nullable=True)
    new_values = Column(JSON, nullable=True)
    ip_address = Column(String(60), nullable=True)
    user_agent = Column(String(255), nullable=True)
    
    created_at = Column(DateTime, default=utc_now, index=True)

