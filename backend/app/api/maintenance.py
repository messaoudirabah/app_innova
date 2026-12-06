from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import MaintenanceIntervention
from app.models.user import User
from app.schemas.workflow import MaintenanceCreate, MaintenanceUpdate, MaintenanceResponse
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="", tags=["Étape 9 : Maintenance & SAV"])

@router.get("/clients/{client_id}/maintenance", response_model=List[MaintenanceResponse])
def get_client_maintenances(
    client_id: int,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    query = db.query(MaintenanceIntervention).filter(
        MaintenanceIntervention.client_id == client_id
    )
    if project_id is not None:
        query = query.filter(MaintenanceIntervention.project_id == project_id)
    interventions = query.order_by(MaintenanceIntervention.intervention_date.desc()).all()

    results = []
    for m in interventions:
        mr = MaintenanceResponse.model_validate(m)
        mr.technician_name = m.technician.full_name if m.technician else "Non assigné"
        results.append(mr)
    return results

@router.get("/maintenance", response_model=List[MaintenanceResponse])
def get_all_maintenances(
    status: Optional[str] = None,
    technician_id: Optional[int] = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(MaintenanceIntervention)
    if status:
        query = query.filter(MaintenanceIntervention.status == status)
    if technician_id:
        query = query.filter(MaintenanceIntervention.technician_user_id == technician_id)

    interventions = query.order_by(MaintenanceIntervention.intervention_date.desc()).offset(offset).limit(limit).all()

    results = []
    for m in interventions:
        mr = MaintenanceResponse.model_validate(m)
        mr.technician_name = m.technician.full_name if m.technician else "Non assigné"
        results.append(mr)
    return results

@router.post("/clients/{client_id}/maintenance", response_model=MaintenanceResponse)
def create_maintenance(
    client_id: int,
    m_in: MaintenanceCreate,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = workflow_service.get_client_project(db, client, project_id)
    if not proj:
        raise HTTPException(status_code=400, detail="Aucun projet actif.")

    m_code = workflow_service.generate_next_code(db, "MAINT", MaintenanceIntervention, MaintenanceIntervention.code)

    intervention = MaintenanceIntervention(
        code=m_code,
        project_id=proj.id,
        client_id=client.id,
        technician_user_id=m_in.technician_user_id or current_user.id,
        intervention_date=m_in.intervention_date or datetime.now(timezone.utc),
        intervention_type=m_in.intervention_type,
        problem_reported=m_in.problem_reported,
        diagnosis=m_in.diagnosis,
        work_performed=m_in.work_performed,
        equipment_affected=m_in.equipment_affected,
        parts_replaced=m_in.parts_replaced,
        materials_used=m_in.materials_used,
        duration_hours=m_in.duration_hours or 1.0,
        status=m_in.status or "PLANIFIEE",
        before_photos=m_in.before_photos or [],
        after_photos=m_in.after_photos or [],
        report_document_url=m_in.report_document_url,
        technician_notes=m_in.technician_notes,
        client_notes=m_in.client_notes,
        next_maintenance_date=m_in.next_maintenance_date
    )
    db.add(intervention)
    db.commit()
    db.refresh(intervention)

    # If project is not in MAINTENANCE stage yet, advance it
    if proj.current_stage != "MAINTENANCE":
        workflow_service.transition_stage(
            db=db,
            client=client,
            project=proj,
            new_stage="MAINTENANCE",
            user=current_user,
            action_note=f"Intervention de maintenance {intervention.code} créée ({intervention.intervention_type})."
        )
    else:
        audit_service.log_activity(
            db=db,
            client_id=client.id,
            project_id=proj.id,
            user=current_user,
            action="MAINTENANCE_CREATED",
            description=f"Intervention de maintenance {intervention.code} programmée ({intervention.intervention_type})."
        )
        notification_service.send_notification(
            db=db,
            title=f"Nouvelle intervention SAV — {client.company_name}",
            message=f"{current_user.full_name} a programmé {intervention.code} ({intervention.intervention_type}).",
            notification_type="MAINTENANCE",
            priority="IMPORTANT",
            client_id=client.id,
            project_id=proj.id,
            creator_user_id=current_user.id,
            action_url=f"/clients/{client.id}"
        )

    mr = MaintenanceResponse.model_validate(intervention)
    mr.technician_name = intervention.technician.full_name if intervention.technician else None
    return mr

@router.delete("/maintenance/{maintenance_id}")
def delete_maintenance(
    maintenance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    intervention = db.query(MaintenanceIntervention).filter(MaintenanceIntervention.id == maintenance_id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Fiche d'intervention introuvable.")

    code = intervention.code
    client_id = intervention.client_id
    db.delete(intervention)
    db.commit()

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="DELETE",
        entity_type="MAINTENANCE",
        entity_id=str(maintenance_id),
        old_values={"code": code, "client_id": client_id}
    )
    notification_service.send_notification(
        db=db,
        title=f"Intervention SAV supprimée : {code}",
        message=f"{current_user.full_name} a supprimé l'intervention {code}.",
        notification_type="MAINTENANCE",
        priority="NORMAL",
        client_id=client_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client_id}"
    )
    return {"status": "success", "message": "Intervention supprimée."}

@router.put("/maintenance/{maintenance_id}", response_model=MaintenanceResponse)
def update_maintenance(
    maintenance_id: int,
    m_in: MaintenanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    intervention = db.query(MaintenanceIntervention).filter(MaintenanceIntervention.id == maintenance_id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Fiche d'intervention introuvable.")

    for field, val in m_in.model_dump(exclude_unset=True).items():
        setattr(intervention, field, val)

    intervention.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(intervention)

    audit_service.log_activity(
        db=db,
        client_id=intervention.client_id,
        project_id=intervention.project_id,
        user=current_user,
        action="MAINTENANCE_UPDATED",
        description=f"Mise à jour de l'intervention {intervention.code} : Statut {intervention.status}."
    )
    notification_service.send_notification(
        db=db,
        title=f"Intervention SAV mise à jour : {intervention.code}",
        message=f"{current_user.full_name} a mis à jour le statut à « {intervention.status} ».",
        notification_type="MAINTENANCE",
        priority="NORMAL",
        client_id=intervention.client_id,
        project_id=intervention.project_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{intervention.client_id}"
    )

    mr = MaintenanceResponse.model_validate(intervention)
    mr.technician_name = intervention.technician.full_name if intervention.technician else None
    return mr

@router.delete("/maintenance/{maintenance_id}")
def delete_maintenance(
    maintenance_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    intervention = db.query(MaintenanceIntervention).filter(MaintenanceIntervention.id == maintenance_id).first()
    if not intervention:
        raise HTTPException(status_code=404, detail="Fiche d'intervention introuvable.")

    code = intervention.code
    client_id = intervention.client_id
    db.delete(intervention)
    db.commit()

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="DELETE",
        entity_type="MAINTENANCE",
        entity_id=str(maintenance_id),
        old_values={"code": code, "client_id": client_id}
    )
    notification_service.send_notification(
        db=db,
        title=f"Intervention SAV supprimée : {code}",
        message=f"{current_user.full_name} a supprimé l'intervention {code}.",
        notification_type="MAINTENANCE",
        priority="NORMAL",
        client_id=client_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client_id}"
    )
    return {"status": "success", "message": "Intervention supprimée."}

