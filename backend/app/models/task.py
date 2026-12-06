from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    
    assigned_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    creator_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    priority = Column(String(20), default="NORMAL", index=True)  # LOW, NORMAL, HIGH, URGENT
    due_date = Column(DateTime, nullable=True)
    status = Column(String(20), default="A_FAIRE", index=True)   # A_FAIRE, EN_COURS, TERMINE, ANNULE
    
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    client = relationship("Client", back_populates="tasks")
    project = relationship("Project")
    assigned_user = relationship("User", foreign_keys=[assigned_user_id], back_populates="assigned_tasks")
    creator_user = relationship("User", foreign_keys=[creator_user_id])
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan", order_by="desc(TaskComment.created_at)")

class TaskComment(Base):
    __tablename__ = "task_comments"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    task = relationship("Task", back_populates="comments")
    user = relationship("User")

