from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class DocumentResponse(BaseModel):
    id: int
    original_filename: str
    stored_filename: str
    file_path: str
    mime_type: str
    file_size: int
    category: str
    client_id: int
    project_id: Optional[int] = None
    uploader_user_id: int
    uploader_name: Optional[str] = None
    version: int
    created_at: datetime
    download_url: str

    class Config:
        from_attributes = True

