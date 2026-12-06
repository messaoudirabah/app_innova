from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.task import Task, TaskComment
from app.models.user import User
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse, TaskCommentCreate, TaskCommentResponse
from app.api.deps import get_current_user
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="/tasks", tags=["Gestion des Tâches"])

@router.get("", response_model=List[TaskResponse])
def get_tasks(
    assigned_to_me: bool = False,
    client_id: Optional[int] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task)
    if assigned_to_me:
        query = query.filter(Task.assigned_user_id == current_user.id)
    if client_id:
        query = query.filter(Task.client_id == client_id)
    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)

    tasks = query.order_by(Task.due_date.asc().nulls_last(), Task.created_at.desc()).all()

    results = []
    for t in tasks:
        tr = TaskResponse.model_validate(t)
        tr.client_name = t.client.company_name if t.client else None
        tr.assigned_user_name = t.assigned_user.full_name if t.assigned_user else "Non assigné"
        tr.creator_user_name = t.creator_user.full_name if t.creator_user else "Système"
        
        comments_res = []
        for c in t.comments:
            cr = TaskCommentResponse.model_validate(c)
            cr.user_name = c.user.full_name if c.user else "Utilisateur"
            comments_res.append(cr)
        tr.comments = comments_res
        results.append(tr)

    return results

@router.post("", response_model=TaskResponse)
def create_task(
    task_in: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = Task(
        title=task_in.title.strip(),
        description=task_in.description,
        client_id=task_in.client_id,
        project_id=task_in.project_id,
        assigned_user_id=task_in.assigned_user_id,
        creator_user_id=current_user.id,
        priority=task_in.priority or "NORMAL",
        due_date=task_in.due_date,
        status="A_FAIRE"
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    # If linked to client, log to client activity
    if task.client_id:
        audit_service.log_activity(
            db=db,
            client_id=task.client_id,
            project_id=task.project_id,
            user=current_user,
            action="TASK_CREATED",
            description=f"{current_user.full_name} a créé la tâche « {task.title} » (Priorité: {task.priority})."
        )

    # Notify team / assigned user
    notification_service.send_notification(
        db=db,
        title=f"Nouvelle tâche : {task.title}",
        message=f"{current_user.full_name} a créé une tâche (Priorité: {task.priority}).",
        notification_type="TASK",
        priority="IMPORTANT" if task.priority in ("HIGH", "URGENT") else "NORMAL",
        client_id=task.client_id,
        project_id=task.project_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{task.client_id}" if task.client_id else "/tasks"
    )

    tr = TaskResponse.model_validate(task)
    tr.client_name = task.client.company_name if task.client else None
    tr.assigned_user_name = task.assigned_user.full_name if task.assigned_user else None
    tr.creator_user_name = current_user.full_name
    return tr

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_in: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")

    for field, val in task_in.model_dump(exclude_unset=True).items():
        setattr(task, field, val)

    task.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(task)

    notification_service.send_notification(
        db=db,
        title=f"Tâche mise à jour : {task.title}",
        message=f"{current_user.full_name} a mis à jour la tâche (Statut : {task.status}).",
        notification_type="TASK",
        priority="NORMAL",
        client_id=task.client_id,
        project_id=task.project_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{task.client_id}" if task.client_id else "/tasks"
    )

    tr = TaskResponse.model_validate(task)
    tr.client_name = task.client.company_name if task.client else None
    tr.assigned_user_name = task.assigned_user.full_name if task.assigned_user else None
    tr.creator_user_name = task.creator_user.full_name if task.creator_user else None
    return tr

@router.post("/{task_id}/comments", response_model=TaskCommentResponse)
def add_task_comment(
    task_id: int,
    comment_in: TaskCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tâche introuvable.")

    comment = TaskComment(
        task_id=task.id,
        user_id=current_user.id,
        comment=comment_in.comment.strip()
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    notification_service.send_notification(
        db=db,
        title=f"Nouveau commentaire sur tâche : {task.title}",
        message=f"{current_user.full_name} : « {comment.comment[:100]} »",
        notification_type="TASK",
        priority="NORMAL",
        client_id=task.client_id,
        project_id=task.project_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{task.client_id}" if task.client_id else "/tasks"
    )

    cr = TaskCommentResponse.model_validate(comment)
    cr.user_name = current_user.full_name
    return cr

