from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel

class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    type: str  # WORKFLOW, TASK, MAINTENANCE, DOCUMENT, SYSTEM
    priority: str  # NORMAL, IMPORTANT, URGENT
    client_id: Optional[int] = None
    client_name: Optional[str] = None
    project_id: Optional[int] = None
    creator_user_id: Optional[int] = None
    creator_name: Optional[str] = None
    action_url: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class NotificationCountResponse(BaseModel):
    total_unread: int
    workflow_unread: int
    task_unread: int
    urgent_count: int

class IgnoredClientResponse(BaseModel):
    id: int
    client_id: int
    client_code: str
    company_name: str
    ignored_since: datetime

class NotificationPreferenceUpdate(BaseModel):
    workflow_alerts: Optional[bool] = None
    task_alerts: Optional[bool] = None
    maintenance_alerts: Optional[bool] = None
    follow_up_reminders: Optional[bool] = None
    sound_enabled: Optional[bool] = None

class NotificationPreferenceResponse(BaseModel):
    user_id: int
    workflow_alerts: bool
    task_alerts: bool
    maintenance_alerts: bool
    follow_up_reminders: bool
    sound_enabled: bool

    class Config:
        from_attributes = True

