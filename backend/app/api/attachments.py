from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import AttachmentRecord
from app.models.user import User
from app.schemas.workflow import AttachmentCreate, AttachmentResponse
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service

router = APIRouter(prefix="/clients/{client_id}/attachment", tags=["Étape 5 : Attachement & Engagement"])

@router.get("", response_model=Optional[AttachmentResponse])
def get_attachment(
    client_id: int,
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    proj = workflow_service.get_client_project(db, client, project_id)
    if not proj or not proj.attachment:
        return None

    att = proj.attachment
    res = AttachmentResponse.model_validate(att)
    res.responsible_user_name = att.responsible_user.full_name if att.responsible_user else None
    return res

@router.post("", response_model=AttachmentResponse)
def create_attachment(
    client_id: int,
    att_in: AttachmentCreate,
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

    if proj.attachment:
        return get_attachment(client_id=client_id, project_id=proj.id, db=db, current_user=current_user)

    attachment_number = workflow_service.generate_next_code(db, "ATT", AttachmentRecord, AttachmentRecord.attachment_number)

    att = AttachmentRecord(
        attachment_number=attachment_number,
        project_id=proj.id,
        client_id=client.id,
        responsible_user_id=att_in.responsible_user_id or current_user.id,
        description=att_in.description,
        amount=att_in.amount,
        document_url=att_in.document_url,
        signed_document_url=att_in.signed_document_url,
        notes=att_in.notes,
        status="VALIDE"
    )
    db.add(att)
    db.commit()
    db.refresh(att)

    # Advance stage to DEVIS_FINAL
    workflow_service.transition_stage(
        db=db,
        client=client,
        project=proj,
        new_stage="DEVIS_FINAL",
        user=current_user,
        action_note=f"Attachement {att.attachment_number} enregistré (Montant : {att.amount:,.2f} DZD)."
    )

    res = AttachmentResponse.model_validate(att)
    res.responsible_user_name = current_user.full_name
    return res

