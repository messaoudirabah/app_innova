from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.audit import ActivityLog, AuditLog
from app.models.client import Client
from app.models.user import User
from app.schemas.audit import ActivityLogResponse, AuditLogResponse
from app.api.deps import get_current_user, require_admin

router = APIRouter(prefix="", tags=["Chronologie & Audit"])

@router.get("/clients/{client_id}/timeline", response_model=List[ActivityLogResponse])
def get_client_timeline(
    client_id: int,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    activities = db.query(ActivityLog).filter(
        ActivityLog.client_id == client_id
    ).order_by(ActivityLog.created_at.desc()).offset(offset).limit(limit).all()

    return [ActivityLogResponse.model_validate(a) for a in activities]

@router.get("/audit/logs", response_model=List[AuditLogResponse])
def get_audit_logs(
    action_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    query = db.query(AuditLog)
    if action_type:
        query = query.filter(AuditLog.action_type == action_type)
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)

    logs = query.order_by(AuditLog.created_at.desc()).offset(offset).limit(limit).all()
    return [AuditLogResponse.model_validate(l) for l in logs]

