from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import Quotation, QuotationDecision
from app.models.user import User
from app.schemas.workflow import QuotationCreate, QuotationUpdate, QuotationResponse, QuotationDecisionCreate, QuotationDecisionResponse
from app.api.deps import get_current_user
from app.services.workflow_service import workflow_service
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="", tags=["Étapes 3 & 4 : Devis & Décision"])

@router.get("/clients/{client_id}/quotations", response_model=List[QuotationResponse])
def get_quotations(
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
        return []

    quotations = db.query(Quotation).filter(
        Quotation.project_id == proj.id
    ).order_by(Quotation.version.desc()).all()

    results = []
    for q in quotations:
        qr = QuotationResponse.model_validate(q)
        qr.responsible_user_name = q.responsible_user.full_name if q.responsible_user else None
        if q.decision:
            dr = QuotationDecisionResponse.model_validate(q.decision)
            dr.user_name = q.decision.user.full_name if q.decision.user else None
            qr.decision = dr
        results.append(qr)
    return results

@router.post("/clients/{client_id}/quotations", response_model=QuotationResponse)
def create_quotation(
    client_id: int,
    quotation_in: QuotationCreate,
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

    # Calculate version
    latest = db.query(Quotation).filter(Quotation.project_id == proj.id).order_by(Quotation.version.desc()).first()
    version = (latest.version + 1) if latest else 1

    quotation_number = workflow_service.generate_next_code(db, "DEV", Quotation, Quotation.quotation_number)

    # If previous exists and was pending, mark it historical
    if latest and latest.status == "EN_ATTENTE":
        latest.status = "HISTORIQUE"

    quotation = Quotation(
        quotation_number=quotation_number,
        project_id=proj.id,
        client_id=client.id,
        responsible_user_id=quotation_in.responsible_user_id or current_user.id,
        version=version,
        amount=quotation_in.amount,
        currency=quotation_in.currency or "DZD",
        document_url=quotation_in.document_url,
        notes=quotation_in.notes,
        status="EN_ATTENTE"
    )
    db.add(quotation)
    db.commit()
    db.refresh(quotation)

    # Advance stage to DEVIS
    workflow_service.transition_stage(
        db=db,
        client=client,
        project=proj,
        new_stage="DEVIS",
        user=current_user,
        action_note=f"Devis {quotation.quotation_number} (v{version}) créé d'un montant de {quotation.amount:,.2f} {quotation.currency}."
    )

    qr = QuotationResponse.model_validate(quotation)
    qr.responsible_user_name = current_user.full_name
    return qr

@router.post("/quotations/{quotation_id}/decision", response_model=QuotationResponse)
def record_quotation_decision(
    quotation_id: int,
    decision_in: QuotationDecisionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    quotation = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not quotation:
        raise HTTPException(status_code=404, detail="Devis introuvable.")

    proj = quotation.project
    client = quotation.project.client

    decision_type = decision_in.decision.upper()
    if decision_type not in ("ACCEPTE", "REFUSE"):
        raise HTTPException(status_code=400, detail="La décision doit être soit 'ACCEPTE' soit 'REFUSE'.")

    # Mandatory reason requirement if refused
    if decision_type == "REFUSE":
        if not decision_in.reason or not decision_in.reason.strip():
            raise HTTPException(
                status_code=400,
                detail="Le motif de refus est obligatoire (ex: Prix trop élevé, Client a choisi un concurrent, Projet annulé, etc.)."
            )

    # Check if a decision already exists
    if quotation.decision:
        raise HTTPException(status_code=400, detail="Une décision a déjà été enregistrée pour ce devis.")

    decision = QuotationDecision(
        quotation_id=quotation.id,
        decision=decision_type,
        reason=decision_in.reason.strip() if decision_in.reason else None,
        custom_reason=decision_in.custom_reason.strip() if decision_in.custom_reason else None,
        user_id=current_user.id,
        decided_at=datetime.now(timezone.utc)
    )
    db.add(decision)
    quotation.status = decision_type
    db.commit()
    db.refresh(quotation)

    if decision_type == "ACCEPTE":
        # Automatically advance workflow to ATTACHEMENT stage
        workflow_service.transition_stage(
            db=db,
            client=client,
            project=proj,
            new_stage="ATTACHEMENT",
            user=current_user,
            action_note=f"Devis {quotation.quotation_number} ACCEPTÉ par le client. Montant validé : {quotation.amount:,.2f} {quotation.currency}."
        )
    else:
        # REFUSE: Log reason immutably in activity timeline
        reason_text = f"{decision.reason}" + (f" ({decision.custom_reason})" if decision.custom_reason else "")
        audit_service.log_activity(
            db=db,
            client_id=client.id,
            project_id=proj.id,
            user=current_user,
            action="QUOTATION_REFUSED",
            description=f"Le devis {quotation.quotation_number} (v{quotation.version}) a été REFUSÉ. Motif : {reason_text}",
            metadata={"quotation_id": quotation.id, "reason": reason_text}
        )

        notification_service.send_notification(
            db=db,
            title=f"Devis Refusé : {client.company_name}",
            message=f"Le devis {quotation.quotation_number} a été refusé. Motif : {reason_text}. Une nouvelle proposition ou étude peut être nécessaire.",
            notification_type="WORKFLOW",
            priority="URGENT",
            client_id=client.id,
            project_id=proj.id,
            creator_user_id=current_user.id
        )

    qr = QuotationResponse.model_validate(quotation)
    qr.responsible_user_name = quotation.responsible_user.full_name if quotation.responsible_user else None
    dr = QuotationDecisionResponse.model_validate(decision)
    dr.user_name = current_user.full_name
    qr.decision = dr
    return qr

@router.put("/quotations/{quotation_id}", response_model=QuotationResponse)
def update_quotation(
    quotation_id: int,
    quotation_in: QuotationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    quotation = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not quotation:
        raise HTTPException(status_code=404, detail="Devis introuvable.")

    for field, val in quotation_in.model_dump(exclude_unset=True).items():
        setattr(quotation, field, val)

    quotation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(quotation)

    audit_service.log_activity(
        db=db,
        client_id=quotation.client_id,
        project_id=quotation.project_id,
        user=current_user,
        action="QUOTATION_UPDATED",
        description=f"{current_user.full_name} a modifié le devis {quotation.quotation_number}."
    )
    notification_service.send_notification(
        db=db,
        title=f"Devis modifié : {quotation.quotation_number}",
        message=f"{current_user.full_name} a mis à jour le devis ({quotation.amount:,.2f} {quotation.currency}).",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=quotation.client_id,
        project_id=quotation.project_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{quotation.client_id}"
    )

    qr = QuotationResponse.model_validate(quotation)
    qr.responsible_user_name = quotation.responsible_user.full_name if quotation.responsible_user else None
    return qr

@router.delete("/quotations/{quotation_id}")
def delete_quotation(
    quotation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    quotation = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not quotation:
        raise HTTPException(status_code=404, detail="Devis introuvable.")

    number = quotation.quotation_number
    client_id = quotation.client_id
    db.delete(quotation)
    db.commit()

    audit_service.log_audit(
        db=db,
        user=current_user,
        action_type="DELETE",
        entity_type="QUOTATION",
        entity_id=str(quotation_id),
        old_values={"quotation_number": number, "client_id": client_id}
    )
    notification_service.send_notification(
        db=db,
        title=f"Devis supprimé : {number}",
        message=f"{current_user.full_name} a supprimé le devis {number}.",
        notification_type="WORKFLOW",
        priority="NORMAL",
        client_id=client_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client_id}"
    )
    return {"status": "success", "message": "Devis supprimé."}

