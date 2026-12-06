from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="WORKFLOW", index=True)  # WORKFLOW, TASK, MAINTENANCE, DOCUMENT, SYSTEM
    priority = Column(String(20), default="NORMAL", index=True)  # NORMAL, IMPORTANT, URGENT
    
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    creator_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    recipient_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # None = Broadcast
    
    action_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False, index=True)
    read_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now, index=True)

    client = relationship("Client", back_populates="notifications")
    creator = relationship("User", foreign_keys=[creator_user_id])
    recipient = relationship("User", foreign_keys=[recipient_user_id])

class UserIgnoredClient(Base):
    """
    Stores clients for which a specific user has muted/ignored notifications.
    User can reactivate notifications at any time in Settings.
    """
    __tablename__ = "user_ignored_clients"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False, index=True)
    created_at = Column(DateTime, default=utc_now)

    user = relationship("User", back_populates="ignored_clients")
    client = relationship("Client")

    __table_args__ = (UniqueConstraint("user_id", "client_id", name="uq_user_ignored_client"),)

class NotificationPreference(Base):
    __tablename__ = "notification_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    workflow_alerts = Column(Boolean, default=True)
    task_alerts = Column(Boolean, default=True)
    maintenance_alerts = Column(Boolean, default=True)
    follow_up_reminders = Column(Boolean, default=True)
    sound_enabled = Column(Boolean, default=True)
    
    user = relationship("User")

