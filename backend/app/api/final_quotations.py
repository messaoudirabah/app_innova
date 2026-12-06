from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import FinalQuotation
from app.models.user import User
from app.schemas.workflow import FinalQuotationCreate, FinalQuotationResponse
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service

router = APIRouter(prefix="/clients/{client_id}/final-quotation", tags=["Étape 6 : Devis Final"])

@router.get("", response_model=Optional[FinalQuotationResponse])
def get_final_quotation(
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

    fq = db.query(FinalQuotation).filter(FinalQuotation.project_id == proj.id).order_by(FinalQuotation.version.desc()).first()
    if not fq:
        return None

    res = FinalQuotationResponse.model_validate(fq)
    res.responsible_user_name = fq.responsible_user.full_name if fq.responsible_user else None
    return res

@router.post("", response_model=FinalQuotationResponse)
def create_final_quotation(
    client_id: int,
    fq_in: FinalQuotationCreate,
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

    latest = db.query(FinalQuotation).filter(FinalQuotation.project_id == proj.id).order_by(FinalQuotation.version.desc()).first()
    version = (latest.version + 1) if latest else 1

    final_number = workflow_service.generate_next_code(db, "DEV-FINAL", FinalQuotation, FinalQuotation.final_number)

    fq = FinalQuotation(
        final_number=final_number,
        project_id=proj.id,
        client_id=client.id,
        responsible_user_id=fq_in.responsible_user_id or current_user.id,
        version=version,
        amount=fq_in.amount,
        document_url=fq_in.document_url,
        notes=fq_in.notes
    )
    db.add(fq)
    db.commit()
    db.refresh(fq)

    # Advance stage to TRAVAUX
    workflow_service.transition_stage(
        db=db,
        client=client,
        project=proj,
        new_stage="TRAVAUX",
        user=current_user,
        action_note=f"Devis final {fq.final_number} (v{version}) validé. Démarrage de l'exécution des travaux."
    )

    res = FinalQuotationResponse.model_validate(fq)
    res.responsible_user_name = current_user.full_name
    return res

