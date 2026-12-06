from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import Warranty
from app.models.user import User
from app.schemas.workflow import WarrantyCreate, WarrantyResponse
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service

router = APIRouter(prefix="/clients/{client_id}/warranty", tags=["Étape 8 : Garantie"])

@router.get("", response_model=Optional[WarrantyResponse])
def get_warranty(
    client_id: int,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = workflow_service.get_client_project(db, client, project_id)
    if not proj or not proj.warranty:
        return None

    w = proj.warranty
    res = WarrantyResponse.model_validate(w)
    res.responsible_user_name = w.responsible_user.full_name if w.responsible_user else None
    res.remaining_days = w.remaining_days
    res.warranty_status = w.warranty_status
    return res

@router.post("", response_model=WarrantyResponse)
def activate_warranty(
    client_id: int,
    w_in: WarrantyCreate,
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

    if proj.warranty:
        # Update existing warranty
        w = proj.warranty
        w.start_date = w_in.start_date
        w.end_date = w_in.end_date
        w.duration_months = w_in.duration_months or 12
        w.conditions = w_in.conditions
        w.document_url = w_in.document_url
        w.notes = w_in.notes
        db.commit()
        db.refresh(w)
    else:
        w = Warranty(
            project_id=proj.id,
            client_id=client.id,
            responsible_user_id=w_in.responsible_user_id or current_user.id,
            start_date=w_in.start_date,
            end_date=w_in.end_date,
            duration_months=w_in.duration_months or 12,
            conditions=w_in.conditions,
            document_url=w_in.document_url,
            notes=w_in.notes
        )
        db.add(w)
        db.commit()
        db.refresh(w)

    # Advance stage to GARANTIE
    workflow_service.transition_stage(
        db=db,
        client=client,
        project=proj,
        new_stage="GARANTIE",
        user=current_user,
        action_note=f"Garantie activée du {w.start_date} au {w.end_date} ({w.remaining_days} jours restants)."
    )

    res = WarrantyResponse.model_validate(w)
    res.responsible_user_name = current_user.full_name
    res.remaining_days = w.remaining_days
    res.warranty_status = w.warranty_status
    return res

