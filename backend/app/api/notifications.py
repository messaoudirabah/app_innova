from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.notification import Notification, UserIgnoredClient, NotificationPreference
from app.models.client import Client
from app.models.user import User
from app.schemas.notification import (
    NotificationResponse,
    NotificationCountResponse,
    IgnoredClientResponse,
    NotificationPreferenceResponse,
    NotificationPreferenceUpdate
)
from app.api.deps import get_current_user

router = APIRouter(prefix="/notifications", tags=["Centre de Notifications"])

@router.get("", response_model=List[NotificationResponse])
def get_notifications(
    category: Optional[str] = Query(None, description="Category: WORKFLOW, TASK, MAINTENANCE, DOCUMENT, SYSTEM, IMPORTANT"),
    unread_only: bool = False,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Notification).filter(Notification.recipient_user_id == current_user.id)

    if category:
        cat = category.upper()
        if cat == "IMPORTANT":
            query = query.filter(Notification.priority.in_(["IMPORTANT", "URGENT"]))
        else:
            query = query.filter(Notification.type == cat)

    if unread_only:
        query = query.filter(Notification.is_read == False)

    notifications = query.order_by(Notification.created_at.desc()).offset(offset).limit(limit).all()

    results = []
    for n in notifications:
        nr = NotificationResponse.model_validate(n)
        nr.client_name = n.client.company_name if n.client else None
        nr.creator_name = n.creator.full_name if n.creator else "Système"
        results.append(nr)

    return results

@router.get("/unread-count", response_model=NotificationCountResponse)
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    base_q = db.query(Notification).filter(
        Notification.recipient_user_id == current_user.id,
        Notification.is_read == False
    )
    total_unread = base_q.count()
    workflow_unread = base_q.filter(Notification.type == "WORKFLOW").count()
    task_unread = base_q.filter(Notification.type == "TASK").count()
    urgent_count = base_q.filter(Notification.priority.in_(["IMPORTANT", "URGENT"])).count()

    return NotificationCountResponse(
        total_unread=total_unread,
        workflow_unread=workflow_unread,
        task_unread=task_unread,
        urgent_count=urgent_count
    )

@router.post("/{notification_id}/read")
def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.recipient_user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification introuvable.")

    notif.is_read = True
    notif.read_at = datetime.now(timezone.utc)
    db.commit()
    return {"status": "success", "id": notification_id}

@router.post("/read-all")
def mark_all_as_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(Notification).filter(
        Notification.recipient_user_id == current_user.id,
        Notification.is_read == False
    ).update({
        "is_read": True,
        "read_at": datetime.now(timezone.utc)
    })
    db.commit()
    return {"status": "success", "message": "Toutes les notifications ont été marquées comme lues."}

# --- IGNORED CLIENTS NOTIFICATION SYSTEM (Section 20) ---

@router.post("/ignore-client/{client_id}")
def ignore_client_notifications(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    existing = db.query(UserIgnoredClient).filter(
        UserIgnoredClient.user_id == current_user.id,
        UserIgnoredClient.client_id == client_id
    ).first()

    if not existing:
        ignored = UserIgnoredClient(
            user_id=current_user.id,
            client_id=client_id,
            created_at=datetime.now(timezone.utc)
        )
        db.add(ignored)
        db.commit()

    return {
        "status": "success",
        "message": f"Vous avez désactivé les notifications pour {client.company_name}. Vous pouvez les réactiver à tout moment dans les Paramètres."
    }

@router.delete("/ignore-client/{client_id}")
def unignore_client_notifications(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ignored = db.query(UserIgnoredClient).filter(
        UserIgnoredClient.user_id == current_user.id,
        UserIgnoredClient.client_id == client_id
    ).first()

    if ignored:
        db.delete(ignored)
        db.commit()

    return {
        "status": "success",
        "message": "Notifications réactivées avec succès pour ce client."
    }

@router.get("/ignored-clients", response_model=List[IgnoredClientResponse])
def get_ignored_clients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    records = db.query(UserIgnoredClient).filter(
        UserIgnoredClient.user_id == current_user.id
    ).all()

    results = []
    for r in records:
        results.append(IgnoredClientResponse(
            id=r.id,
            client_id=r.client_id,
            client_code=r.client.code if r.client else "",
            company_name=r.client.company_name if r.client else "Client inconnu",
            ignored_since=r.created_at
        ))
    return results

