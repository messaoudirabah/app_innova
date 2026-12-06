from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.document import Document
from app.models.client import Client
from app.models.user import User
from app.schemas.document import DocumentResponse
from app.api.deps import get_current_user
from app.services.document_service import document_service
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="/documents", tags=["Gestion Centralisée des Documents"])

@router.get("/client/{client_id}", response_model=List[DocumentResponse])
def get_client_documents(
    client_id: int,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Document).filter(
        Document.client_id == client_id,
        Document.is_deleted == False
    )
    if category:
        query = query.filter(Document.category == category)

    docs = query.order_by(Document.created_at.desc()).all()
    results = []
    for d in docs:
        dr = DocumentResponse.model_validate(d)
        dr.uploader_name = d.uploader.full_name if d.uploader else None
        dr.download_url = f"/api/v1/documents/{d.id}/download"
        results.append(dr)
    return results

@router.post("/upload", response_model=DocumentResponse)
def upload_document(
    file: UploadFile = File(...),
    category: str = Form("OTHER"),
    client_id: int = Form(...),
    project_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client introuvable.")

    doc = document_service.save_upload_file(
        db=db,
        upload_file=file,
        category=category,
        client_id=client_id,
        uploader=current_user,
        project_id=project_id
    )

    # Activity log
    audit_service.log_activity(
        db=db,
        client_id=client_id,
        project_id=project_id,
        user=current_user,
        action="DOCUMENT_UPLOADED",
        description=f"{current_user.full_name} a téléversé le document « {doc.original_filename} » dans la catégorie {doc.category}."
    )

    notification_service.send_notification(
        db=db,
        title=f"Nouveau document ajouté : {doc.original_filename}",
        message=f"{current_user.full_name} a téléversé un fichier ({doc.category}).",
        notification_type="DOCUMENT",
        priority="NORMAL",
        client_id=client_id,
        project_id=project_id,
        creator_user_id=current_user.id,
        action_url=f"/clients/{client_id}"
    )

    res = DocumentResponse.model_validate(doc)
    res.uploader_name = current_user.full_name
    res.download_url = f"/api/v1/documents/{doc.id}/download"
    return res

@router.get("/{document_id}/download")
def download_document(
    document_id: int,
    db: Session = Depends(get_db)
):
    doc = db.query(Document).filter(Document.id == document_id, Document.is_deleted == False).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document introuvable ou supprimé.")

    return FileResponse(
        path=doc.file_path,
        media_type=doc.mime_type,
        filename=doc.original_filename
    )

@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    success = document_service.soft_delete_document(db, document_id, current_user)
    if not success:
        raise HTTPException(status_code=404, detail="Document introuvable.")

    return {"status": "success", "message": "Document archivé / supprimé avec succès."}

