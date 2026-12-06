from datetime import datetime
from typing import Optional, List, Dict
from pydantic import BaseModel

class RoleBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    permissions: List[str] = []

class RoleResponse(RoleBase):
    id: int

    class Config:
        from_attributes = True

class UserBase(BaseModel):
    first_name: str
    last_name: str
    username: str
    email: str
    phone: Optional[str] = None
    role_id: int
    allowed_pages: Optional[List[str]] = None
    page_sections: Optional[Dict[str, List[str]]] = None
    avatar: Optional[str] = None
    active: bool = True

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    role_id: Optional[int] = None
    allowed_pages: Optional[List[str]] = None
    page_sections: Optional[Dict[str, List[str]]] = None
    avatar: Optional[str] = None
    active: Optional[bool] = None
    password: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    username: str
    email: str
    phone: Optional[str] = None
    role_id: int
    allowed_pages: Optional[List[str]] = None
    page_sections: Optional[Dict[str, List[str]]] = None
    avatar: Optional[str] = None
    active: bool
    created_at: datetime
    last_login: Optional[datetime] = None
    role: Optional[RoleResponse] = None

    class Config:
        from_attributes = True

class UserPagePermissionsUpdate(BaseModel):
    allowed_pages: List[str]
    page_sections: Optional[Dict[str, List[str]]] = None

class UserCredentialResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    username: str
    email: str
    phone: Optional[str] = None
    role_id: int
    allowed_pages: Optional[List[str]] = None
    active: bool
    admin_visible_password: Optional[str] = None
    last_login: Optional[datetime] = None
    role: Optional[RoleResponse] = None

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    username_or_email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse
