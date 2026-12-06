from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel

class ClientBase(BaseModel):
    company_name: str
    contact_person: Optional[str] = None
    phone: str
    secondary_phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    wilaya: Optional[str] = None
    nif: Optional[str] = None
    nis: Optional[str] = None
    rc: Optional[str] = None
    business_activity: Optional[str] = None
    notes: Optional[str] = None
    assigned_user_id: Optional[int] = None
    status: Optional[str] = "Nouveau"

class ClientCreate(ClientBase):
    pass

class ClientUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    secondary_phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    wilaya: Optional[str] = None
    nif: Optional[str] = None
    nis: Optional[str] = None
    rc: Optional[str] = None
    business_activity: Optional[str] = None
    notes: Optional[str] = None
    assigned_user_id: Optional[int] = None
    status: Optional[str] = None
    is_archived: Optional[bool] = None

class ProjectResponse(BaseModel):
    id: int
    code: str
    client_id: int
    title: str
    description: Optional[str] = None
    current_stage: str
    stage_deadline: Optional[datetime] = None
    status: str
    responsible_user_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = None
    responsible_user_id: Optional[int] = None

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    responsible_user_id: Optional[int] = None

class ClientResponse(BaseModel):
    id: int
    code: str
    company_name: str
    contact_person: Optional[str] = None
    phone: str
    secondary_phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    wilaya: Optional[str] = None
    nif: Optional[str] = None
    nis: Optional[str] = None
    rc: Optional[str] = None
    business_activity: Optional[str] = None
    notes: Optional[str] = None
    assigned_user_id: Optional[int] = None
    status: str
    active: bool
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    
    # Workflow highlights for table / cards
    current_stage: Optional[str] = "CLIENT"
    next_action: Optional[str] = "Démarrer l'étude"
    is_overdue: Optional[bool] = False
    assigned_user_name: Optional[str] = None

    class Config:
        from_attributes = True

class ProjectCreate(BaseModel):
    title: str
    description: Optional[str] = None
    responsible_user_id: Optional[int] = None

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    responsible_user_id: Optional[int] = None

class ClientDetailResponse(ClientResponse):
    projects: List[ProjectResponse] = []
    # Ignored notification flag for currently requesting user
    is_ignored_by_current_user: bool = False

