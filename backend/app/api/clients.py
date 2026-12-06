from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.user import User
from app.models.notification import UserIgnoredClient
from app.schemas.client import (
    ClientCreate,
    ClientUpdate,
    ClientResponse,
    ClientDetailResponse,
    ProjectResponse,
    ProjectCreate,
    ProjectUpdate,
)
from app.schemas.workflow import WorkflowOverview
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="/clients", tags=["Clients & Projets"])

@router.get("", response_model=List[ClientResponse])
def get_clients(
    q: Optional[str] = Query(None, description="Search query (name, company, phone, email, code)"),
    status: Optional[str] = None,
    wilaya: Optional[str] = None,
    assigned_user_id: Optional[int] = None,
    is_archived: bool = False,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Client).filter(Client.is_archived == is_archived)

    if q:
        search_filter = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Client.company_name.ilike(search_filter),
                Client.contact_person.ilike(search_filter),
                Client.code.ilike(search_filter),
                Client.phone.ilike(search_filter),
                Client.email.ilike(search_filter),
                Client.city.ilike(search_filter),
                Client.nif.ilike(search_filter)
            )
        )

    if status:
        query = query.filter(Client.status == status)
    if wilaya:
        query = query.filter(Client.wilaya == wilaya)
    if assigned_user_id:
        query = query.filter(Client.assigned_user_id == assigned_user_id)

    clients = query.order_by(Client.created_at.desc()).offset(offset).limit(limit).all()

    # Enhance response with real-time workflow status
    results = []
    for c in clients:
        proj = c.projects[0] if c.projects else None
        current_stage = proj.current_stage if proj else "CLIENT"
        _, next_act = workflow_service.get_stage_info(current_stage)
        
        is_overdue = False
        if proj and proj.stage_deadline:
            now_utc = datetime.now(timezone.utc)
            d_utc = proj.stage_deadline if proj.stage_deadline.tzinfo else proj.stage_deadline.replace(tzinfo=timezone.utc)
            is_overdue = now_utc > d_utc and current_stage not in ("GARANTIE", "MAINTENANCE", "TERMINE")

        res_dict = ClientResponse.model_validate(c)
        res_dict.current_stage = current_stage
        res_dict.next_action = next_act
        res_dict.is_overdue = is_overdue
        res_dict.assigned_user_name = c.assigned_user.full_name if c.assigned_user else "Non assigné"
        results.append(res_dict)

    return results

@router.post("", response_model=ClientResponse)
def create_client(
    client_in: ClientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Generate unique codes
    client_code = workflow_service.generate_next_code(db, "CL", Client, Client.code)
    project_code = workflow_service.generate_next_code(db, "PROJ", Project, Project.code)

    client = Client(
        code=client_code,
        company_name=client_in.company_name.strip(),
        contact_person=client_in.contact_person.strip() if client_in.contact_person else None,
        phone=client_in.phone.strip(),
        secondary_phone=client_in.secondary_phone.strip() if client_in.secondary_phone else None,
        email=client_in.email.strip() if client_in.email else None,
        address=client_in.address,
        city=client_in.city,
        wilaya=client_in.wilaya,
        nif=client_in.nif,
        nis=client_in.nis,
        rc=client_in.rc,
        business_activity=client_in.business_activity,
        notes=client_in.notes,
        assigned_user_id=client_in.assigned_user_id or current_user.id,
        status="Nouveau"
    )
    db.add(client)
    db.flush()

    # Create associated initial project
    initial_deadline = workflow_service.calculate_deadline("CLIENT")
    project = Project(
        code=project_code,
        client_id=client.id,
        title=f"Projet Principal — {client.company_name}",
        description=f"Dossier de gestion technique et commerciale pour {client.company_name}",
        current_stage="CLIENT",
        stage_deadline=initial_deadline,
        status="EN_COURS",
        responsible_user_id=client.assigned_user_id
    )
    db.add(project)
    db.commit()
    db.refresh(client)

    # Immutable Activity Log
    audit_service.log_activity(
        db=db,
        client_id=client.id,
        project_id=project.id,
        user=current_user,
        action="CLIENT_CREATED",
        description=f"{current_user.full_name} a créé le client {client.code} ({client.company_name})."
    )

    # Administrative Audit
    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="CREATE",
        entity_type="CLIENT",
        entity_id=str(client.id),
        new_values={"code": client.code, "company_name": client.company_name}
    )

    # Notify team
    notification_service.send_notification(
        db=db,
        title=f"Nouveau Client : {client.company_name}",
        message=f"{current_user.full_name} a créé le client {client.company_name} ({client.city or 'Algérie'}). Étape suivante : Démarrer l'étude technique.",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=client.id,
        project_id=project.id,
        creator_user_id=current_user.id
    )

    res = ClientResponse.model_validate(client)
    res.current_stage = "CLIENT"
    res.next_action = "Ouvrir et réaliser l'étude technique"
    res.is_overdue = False
    res.assigned_user_name = client.assigned_user.full_name if client.assigned_user else None
    return res

@router.get("/{client_id}", response_model=ClientDetailResponse)
def get_client(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    # Check if current user has ignored notifications for this client
    is_ignored = db.query(UserIgnoredClient).filter(
        UserIgnoredClient.user_id == current_user.id,
        UserIgnoredClient.client_id == client.id
    ).first() is not None

    proj = client.projects[0] if client.projects else None
    current_stage = proj.current_stage if proj else "CLIENT"
    _, next_act = workflow_service.get_stage_info(current_stage)

    res = ClientDetailResponse.model_validate(client)
    res.current_stage = current_stage
    res.next_action = next_act
    res.assigned_user_name = client.assigned_user.full_name if client.assigned_user else None
    res.is_ignored_by_current_user = is_ignored
    return res

@router.get("/{client_id}/workflow", response_model=WorkflowOverview)
def get_client_workflow(
    client_id: int,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = workflow_service.get_client_project(db, client, project_id)
    return workflow_service.compute_workflow_overview(db, client, project=proj)

@router.put("/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: int,
    client_in: ClientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    for field, value in client_in.model_dump(exclude_unset=True).items():
        setattr(client, field, value)

    client.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(client)

    audit_service.log_activity(
        db=db,
        client_id=client.id,
        user=current_user,
        action="CLIENT_UPDATED",
        description=f"{current_user.full_name} a mis à jour les coordonnées du client."
    )

    notification_service.send_notification(
        db=db,
        title=f"Client mis à jour : {client.company_name}",
        message=f"{current_user.full_name} a modifié le dossier client ({client.code}).",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=client.id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client.id}"
    )

    return ClientResponse.model_validate(client)

@router.post("/{client_id}/archive")
def toggle_archive_client(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    client.is_archived = not client.is_archived
    client.updated_at = datetime.now(timezone.utc)
    db.commit()

    action = "ARCHIVED" if client.is_archived else "UNARCHIVED"
    audit_service.log_activity(
        db=db,
        client_id=client.id,
        user=current_user,
        action=f"CLIENT_{action}",
        description=f"Le client a été {'archivé' if client.is_archived else 'désarchivé'} par {current_user.full_name}."
    )

    return {"status": "success", "is_archived": client.is_archived}

@router.delete("/{client_id}")
def delete_client(
    client_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    company_name = client.company_name
    code = client.code
    db.delete(client)
    db.commit()

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="DELETE",
        entity_type="CLIENT",
        entity_id=str(client_id),
        old_values={"code": code, "company_name": company_name}
    )
    notification_service.send_notification(
        db=db,
        title=f"Client supprimé : {company_name}",
        message=f"{current_user.full_name} a supprimé le dossier client {code}.",
        notification_type="SYSTEM",
        priority="IMPORTANT",
        creator_user_id=current_user.id,
        action_url="/clients"
    )
    return {"status": "success", "message": "Client supprimé."}

@router.post("/{client_id}/projects", response_model=ProjectResponse)
def create_project(
    client_id: int,
    proj_in: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj_code = workflow_service.generate_next_code(db, "PROJ", Project, Project.code)
    project = Project(
        code=proj_code,
        client_id=client.id,
        title=proj_in.title.strip(),
        description=proj_in.description,
        current_stage="CLIENT",
        stage_deadline=workflow_service.calculate_deadline("CLIENT"),
        status="EN_COURS",
        responsible_user_id=proj_in.responsible_user_id or client.assigned_user_id or current_user.id
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    audit_service.log_activity(
        db=db,
        client_id=client.id,
        project_id=project.id,
        user=current_user,
        action="PROJECT_CREATED",
        description=f"{current_user.full_name} a créé le projet « {project.title} » ({project.code})."
    )
    notification_service.send_notification(
        db=db,
        title=f"Nouveau projet — {client.company_name}",
        message=f"{current_user.full_name} a ajouté le projet « {project.title} » ({project.code}).",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=client.id,
        project_id=project.id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client.id}"
    )
    return ProjectResponse.model_validate(project)

@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    proj_in: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    for field, val in proj_in.model_dump(exclude_unset=True).items():
        setattr(project, field, val)

    project.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(project)

    audit_service.log_activity(
        db=db,
        client_id=project.client_id,
        project_id=project.id,
        user=current_user,
        action="PROJECT_UPDATED",
        description=f"{current_user.full_name} a modifié le projet « {project.title} »."
    )
    notification_service.send_notification(
        db=db,
        title=f"Projet modifié : {project.title}",
        message=f"{current_user.full_name} a mis à jour le projet ({project.code}).",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=project.client_id,
        project_id=project.id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{project.client_id}"
    )
    return ProjectResponse.model_validate(project)

@router.delete("/projects/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Projet introuvable.")

    client_id = project.client_id
    title = project.title
    code = project.code
    db.delete(project)
    db.commit()

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="DELETE",
        entity_type="PROJECT",
        entity_id=str(project_id),
        old_values={"code": code, "title": title, "client_id": client_id}
    )
    notification_service.send_notification(
        db=db,
        title=f"Projet supprimé : {title}",
        message=f"{current_user.full_name} a supprimé le projet {code}.",
        notification_type="SYSTEM",
        priority="IMPORTANT",
        client_id=client_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client_id}"
    )
    return {"status": "success", "message": "Projet supprimé."}

