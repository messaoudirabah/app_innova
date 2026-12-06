from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class TaskCommentCreate(BaseModel):
    comment: str

class TaskCommentResponse(BaseModel):
    id: int
    task_id: int
    user_id: int
    user_name: Optional[str] = None
    comment: str
    created_at: datetime

    class Config:
        from_attributes = True

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    client_id: Optional[int] = None
    project_id: Optional[int] = None
    assigned_user_id: Optional[int] = None
    priority: Optional[str] = "NORMAL"  # LOW, NORMAL, HIGH, URGENT
    due_date: Optional[datetime] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_user_id: Optional[int] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None
    status: Optional[str] = None  # A_FAIRE, EN_COURS, TERMINE, ANNULE

class TaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    client_id: Optional[int] = None
    client_name: Optional[str] = None
    project_id: Optional[int] = None
    assigned_user_id: Optional[int] = None
    assigned_user_name: Optional[str] = None
    creator_user_id: int
    creator_user_name: Optional[str] = None
    priority: str
    due_date: Optional[datetime] = None
    status: str
    created_at: datetime
    updated_at: datetime
    comments: List[TaskCommentResponse] = []

    class Config:
        from_attributes = True

