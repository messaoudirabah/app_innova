from datetime import datetime, timezone, timedelta, date
from typing import Optional, Dict, Any, List, Tuple
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.client import Client, Project
from app.models.workflow import (
    Study, Quotation, QuotationDecision, AttachmentRecord, FinalQuotation, Warranty, MaintenanceIntervention
)
from app.models.user import User
from app.schemas.workflow import WorkflowOverview, StageProgressItem
from app.services.audit_service import audit_service
from app.services.notification_service import notification_service

class WorkflowService:
    STAGE_LABELS = {
        "CLIENT": "Nouveau Client",
        "ETUDE": "Étude Technique",
        "DEVIS": "Devis Chiffré",
        "DECISION": "Décision Client",
        "ATTACHEMENT": "Attachement / Engagement",
        "DEVIS_FINAL": "Devis Final",
        "TRAVAUX": "Travaux en cours",
        "GARANTIE": "Garantie Active",
        "MAINTENANCE": "Maintenance & Suivi",
        "TERMINE": "Projet Terminé"
    }

    @staticmethod
    def get_client_project(db: Session, client: Client, project_id: Optional[int] = None) -> Optional[Project]:
        """Resolve a specific project for a client, defaulting to the first project."""
        if project_id is not None:
            proj = db.query(Project).filter(Project.id == project_id, Project.client_id == client.id).first()
            if proj:
                return proj
        return db.query(Project).filter(Project.client_id == client.id).order_by(Project.id.asc()).first()

    @staticmethod
    def generate_next_code(db: Session, prefix: str, model, column) -> str:
        """
        Generates sequential codes like CL-2026-0001, DEV-2026-0001, etc.
        """
        current_year = datetime.now().year
        pattern = f"{prefix}-{current_year}-%"
        count = db.query(model).filter(column.like(pattern)).count()
        return f"{prefix}-{current_year}-{count + 1:04d}"

    @classmethod
    def calculate_deadline(cls, stage: str) -> datetime:
        days_map = {
            "CLIENT": 1,
            "ETUDE": settings.DEADLINE_DAYS_ETUDE,
            "DEVIS": settings.DEADLINE_DAYS_DEVIS,
            "DECISION": settings.DEADLINE_DAYS_DECISION,
            "ATTACHEMENT": settings.DEADLINE_DAYS_ATTACHEMENT,
            "DEVIS_FINAL": settings.DEADLINE_DAYS_DEVIS_FINAL,
            "TRAVAUX": settings.DEADLINE_DAYS_TRAVAUX,
            "GARANTIE": 365,
            "MAINTENANCE": 30,
            "TERMINE": 0
        }
        days = days_map.get(stage, 2)
        return datetime.now(timezone.utc) + timedelta(days=days)

    @classmethod
    def get_stage_info(cls, stage: str) -> Tuple[str, str]:
        """
        Returns (stage_label, next_action_required)
        """
        actions = {
            "CLIENT": ("Nouveau Client", "Ouvrir et réaliser l'étude technique sur site"),
            "ETUDE": ("Étude Technique", "Finaliser l'étude et créer le devis chiffré"),
            "DEVIS": ("Devis Chiffré", "Enregistrer la décision du client (Accepté ou Refusé)"),
            "DECISION": ("Décision Devis", "Établir l'attachement officiel"),
            "ATTACHEMENT": ("Attachement", "Créer le devis final et valider le lancement des travaux"),
            "DEVIS_FINAL": ("Devis Final", "Démarrer l'exécution des travaux"),
            "TRAVAUX": ("Travaux en cours", "Finaliser les travaux et activer la garantie"),
            "GARANTIE": ("Garantie Active", "Assurer le suivi sous garantie et planifier maintenance"),
            "MAINTENANCE": ("Maintenance & SAV", "Réaliser les visites d'entretien périodiques"),
            "TERMINE": ("Projet Terminé", "Dossier clôturé avec succès")
        }
        return actions.get(stage, (stage, "Vérifier le statut du dossier"))

    @classmethod
    def compute_workflow_overview(cls, db: Session, client: Client, project: Optional[Project] = None) -> WorkflowOverview:
        """
        Computes the real-time workflow state: current stage, responsible user, next action,
        and completion status of each stage.
        """
        if not project:
            project = db.query(Project).filter(Project.client_id == client.id).first()

        current_stage = project.current_stage if project else "CLIENT"
        stage_label, next_action = cls.get_stage_info(current_stage)
        
        responsible_user = None
        if project and project.responsible_user:
            responsible_user = project.responsible_user
        elif client.assigned_user:
            responsible_user = client.assigned_user

        deadline = project.stage_deadline if project else None
        now_utc = datetime.now(timezone.utc)
        
        is_overdue = False
        if deadline:
            # Handle timezone-aware or naive datetimes safely
            d_utc = deadline if deadline.tzinfo else deadline.replace(tzinfo=timezone.utc)
            is_overdue = now_utc > d_utc and current_stage not in ("GARANTIE", "MAINTENANCE", "TERMINE")

        # Ordered sequence of canonical workflow stages
        ordered_stages = [
            ("CLIENT", "Nouveau Client"),
            ("ETUDE", "Étude Technique"),
            ("DEVIS", "Devis Chiffré"),
            ("DECISION", "Décision Devis"),
            ("ATTACHEMENT", "Attachement"),
            ("DEVIS_FINAL", "Devis Final"),
            ("TRAVAUX", "Travaux"),
            ("GARANTIE", "Garantie"),
            ("MAINTENANCE", "Maintenance"),
            ("TERMINE", "Terminé")
        ]

        stage_order = {s[0]: i for i, s in enumerate(ordered_stages)}
        curr_idx = stage_order.get(current_stage, 0)

        # Check if latest quotation was refused
        latest_quotation = db.query(Quotation).filter(
            Quotation.project_id == (project.id if project else 0)
        ).order_by(Quotation.version.desc()).first()
        
        is_refused = latest_quotation and latest_quotation.status == "REFUSE"

        stages_items: List[StageProgressItem] = []
        for key, label in ordered_stages:
            idx = stage_order[key]
            if is_refused and key == "DECISION":
                state = "REFUSED"
            elif idx < curr_idx:
                state = "COMPLETED"
            elif idx == curr_idx:
                state = "CURRENT"
            else:
                state = "PENDING"

            stages_items.append(StageProgressItem(
                stage_key=key,
                stage_label=label,
                state=state,
                responsible=responsible_user.full_name if responsible_user else None
            ))

        return WorkflowOverview(
            client_id=client.id,
            client_code=client.code,
            company_name=client.company_name,
            project_id=project.id if project else 0,
            project_code=project.code if project else "PROJ-INITIAL",
            current_stage=current_stage,
            current_stage_label=stage_label,
            responsible_user_id=responsible_user.id if responsible_user else None,
            responsible_user_name=responsible_user.full_name if responsible_user else "Non assigné",
            next_action_required=next_action,
            deadline=deadline,
            is_overdue=is_overdue,
            stages=stages_items
        )

    @classmethod
    def transition_stage(
        cls,
        db: Session,
        client: Client,
        project: Project,
        new_stage: str,
        user: Optional[User],
        action_note: str,
        metadata: Optional[Dict[str, Any]] = None
    ):
        """
        Moves the project safely to the new stage, updates deadlines, logs immutable timeline
        activity, sends instant notifications, and triggers the follow-up reminder engine.
        """
        old_stage = project.current_stage
        project.current_stage = new_stage
        project.stage_deadline = cls.calculate_deadline(new_stage)
        project.updated_at = datetime.now(timezone.utc)

        # Sync client status text
        status_map = {
            "CLIENT": "Nouveau",
            "ETUDE": "En étude",
            "DEVIS": "Devis envoyé",
            "DECISION": "Devis en décision",
            "ATTACHEMENT": "En préparation",
            "DEVIS_FINAL": "Devis finalisé",
            "TRAVAUX": "Travaux en cours",
            "GARANTIE": "Sous garantie",
            "MAINTENANCE": "Maintenance",
            "TERMINE": "Terminé"
        }
        client.status = status_map.get(new_stage, client.status)
        client.updated_at = datetime.now(timezone.utc)
        
        db.commit()

        # 1. Timeline Activity Log
        audit_service.log_activity(
            db=db,
            client_id=client.id,
            project_id=project.id,
            user=user,
            action=f"STAGE_CHANGED_TO_{new_stage}",
            description=f"Étape du workflow passée de '{cls.STAGE_LABELS.get(old_stage, old_stage)}' à '{cls.STAGE_LABELS.get(new_stage, new_stage)}'. {action_note}",
            metadata=metadata or {}
        )

        # 2. Administrative Audit Log
        audit_service.log_audit(
            db=db,
            user=user,
            action_type="STAGE_CHANGE",
            entity_type="WORKFLOW",
            entity_id=str(project.id),
            old_values={"stage": old_stage},
            new_values={"stage": new_stage, "note": action_note}
        )

        # 3. Notification to team
        _, next_action = cls.get_stage_info(new_stage)
        notification_service.send_notification(
            db=db,
            title=f"Workflow Avancé : {client.company_name}",
            message=f"Le projet est passé à l'étape '{cls.STAGE_LABELS.get(new_stage, new_stage)}'. Prochaine action attendue : {next_action}",
            notification_type="WORKFLOW",
            priority="IMPORTANT" if new_stage in ("ATTACHEMENT", "TRAVAUX") else "NORMAL",
            client_id=client.id,
            project_id=project.id,
            creator_user_id=user.id if user else None,
            action_url=f"/clients/{client.id}"
        )

        # 4. Trigger follow-up reminder
        notification_service.trigger_workflow_reminder(
            db=db,
            client_id=client.id,
            client_name=client.company_name,
            current_stage=cls.STAGE_LABELS.get(new_stage, new_stage),
            next_action=next_action,
            responsible_user_id=project.responsible_user_id or client.assigned_user_id
        )

workflow_service = WorkflowService()

