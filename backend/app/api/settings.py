from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.models.user import User
from app.api.deps import get_current_user, require_admin
from app.services.backup_service import backup_service

router = APIRouter(prefix="/settings", tags=["Configuration & Paramètres"])

@router.get("/company")
def get_company_settings():
    return {
        "company_name": "INNOVA SÉCURITÉ & SYSTÈMES",
        "tagline": "Solutions Avancées de Sécurité, Réseau & Gestion Électronique",
        "address": "Zone Industrielle Oued Smar, Alger",
        "phone": "+213 (0) 23 85 41 20",
        "email": "contact@innova.dz",
        "nif": "001816098234567",
        "nis": "199416000234567",
        "rc": "16/00-0987654B18",
        "version": settings.VERSION,
        "deadlines": {
            "etude_days": settings.DEADLINE_DAYS_ETUDE,
            "devis_days": settings.DEADLINE_DAYS_DEVIS,
            "decision_days": settings.DEADLINE_DAYS_DECISION,
            "attachement_days": settings.DEADLINE_DAYS_ATTACHEMENT,
            "devis_final_days": settings.DEADLINE_DAYS_DEVIS_FINAL,
            "travaux_days": settings.DEADLINE_DAYS_TRAVAUX
        }
    }

@router.post("/backups")
def create_backup(current_user: User = Depends(require_admin)):
    result = backup_service.create_backup()
    return result

@router.get("/backups")
def list_backups(current_user: User = Depends(require_admin)):
    return backup_service.list_backups()

