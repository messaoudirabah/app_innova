from datetime import datetime
from typing import Optional, Any, Dict
from pydantic import BaseModel

class ActivityLogResponse(BaseModel):
    id: int
    client_id: int
    project_id: Optional[int] = None
    user_id: Optional[int] = None
    user_name: str
    action: str
    description: str
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True

class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_name: str
    action_type: str
    entity_type: str
    entity_id: Optional[str] = None
    old_values: Optional[Dict[str, Any]] = None
    new_values: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

