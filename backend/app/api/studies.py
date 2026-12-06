from typing import Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import Study, StudyNote
from app.models.user import User
from app.schemas.workflow import StudyCreate, StudyUpdate, StudyResponse, StudyNoteCreate, StudyNoteResponse
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="/clients/{client_id}/study", tags=["Étape 2 : Étude Technique"])

@router.get("", response_model=Optional[StudyResponse])
def get_study(
    client_id: int,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = workflow_service.get_client_project(db, client, project_id)
    if not proj:
        return None

    study = db.query(Study).filter(Study.project_id == proj.id).first()
    if not study:
        return None

    res = StudyResponse.model_validate(study)
    res.responsible_user_name = study.responsible_user.full_name if study.responsible_user else None
    
    # Populate notes with author names
    notes_resp = []
    for n in study.notes:
        nr = StudyNoteResponse.model_validate(n)
        nr.user_name = n.user.full_name if n.user else "Utilisateur"
        notes_resp.append(nr)
    res.notes = notes_resp
    return res

@router.post("", response_model=StudyResponse)
def start_or_create_study(
    client_id: int,
    study_in: StudyCreate,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = workflow_service.get_client_project(db, client, project_id)
    if not proj:
        raise HTTPException(status_code=400, detail="Aucun projet actif associé à ce client.")

    existing = db.query(Study).filter(Study.project_id == proj.id).first()
    if existing:
        return get_study(client_id=client_id, project_id=proj.id, db=db, current_user=current_user)

    study = Study(
        project_id=proj.id,
        client_id=client.id,
        title=study_in.title,
        responsible_user_id=study_in.responsible_user_id or current_user.id,
        technical_info=study_in.technical_info,
        client_requirements=study_in.client_requirements,
        problems_identified=study_in.problems_identified,
        proposed_solution=study_in.proposed_solution,
        measurements=study_in.measurements,
        equipment_required=study_in.equipment_required,
        estimated_duration=study_in.estimated_duration,
        estimated_cost=study_in.estimated_cost or 0.0,
        status="EN_COURS"
    )
    db.add(study)
    db.commit()
    db.refresh(study)

    # Transition project to ETUDE stage
    workflow_service.transition_stage(
        db=db,
        client=client,
        project=proj,
        new_stage="ETUDE",
        user=current_user,
        action_note=f"Étude technique démarrée par {current_user.full_name}."
    )

    return get_study(client_id=client_id, db=db, current_user=current_user)

@router.put("", response_model=StudyResponse)
def update_study(
    client_id: int,
    study_in: StudyUpdate,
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

    study = db.query(Study).filter(Study.project_id == proj.id).first()
    if not study:
        raise HTTPException(status_code=404, detail="Aucune étude existante pour ce projet.")

    for field, val in study_in.model_dump(exclude_unset=True).items():
        setattr(study, field, val)

    study.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(study)

    audit_service.log_activity(
        db=db,
        client_id=client.id,
        project_id=proj.id,
        user=current_user,
        action="STUDY_MODIFIED",
        description=f"{current_user.full_name} a mis à jour les spécifications de l'étude technique."
    )

    notification_service.send_notification(
        db=db,
        title=f"Étude Technique mise à jour — {client.company_name}",
        message=f"{current_user.full_name} a mis à jour les spécifications de l'étude technique.",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=client.id,
        project_id=proj.id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client.id}"
    )

    return get_study(client_id=client_id, db=db, current_user=current_user)

@router.post("/notes", response_model=StudyNoteResponse)
def add_study_note(
    client_id: int,
    note_in: StudyNoteCreate,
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

    study = db.query(Study).filter(Study.project_id == proj.id).first()
    if not study:
        raise HTTPException(status_code=404, detail="L'étude doit être initialisée avant d'ajouter des notes.")

    note = StudyNote(
        study_id=study.id,
        user_id=current_user.id,
        content=note_in.content.strip()
    )
    db.add(note)
    db.commit()
    db.refresh(note)

    # Immutable Activity Log for study note
    audit_service.log_activity(
        db=db,
        client_id=client.id,
        project_id=proj.id,
        user=current_user,
        action="STUDY_NOTE_ADDED",
        description=f"{current_user.full_name} a ajouté une note technique à l'étude : « {note.content[:100]} »"
    )

    notification_service.send_notification(
        db=db,
        title=f"Nouvelle note technique — {client.company_name}",
        message=f"{current_user.full_name} : « {note.content[:100]} »",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=client.id,
        project_id=proj.id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client.id}"
    )

    res = StudyNoteResponse.model_validate(note)
    res.user_name = current_user.full_name
    return res

