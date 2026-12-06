from datetime import datetime, timezone, date
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core.database import get_db
from app.models.client import Client, Project
from app.models.workflow import Quotation, QuotationDecision, Warranty, MaintenanceIntervention
from app.models.task import Task
from app.models.audit import ActivityLog
from app.models.notification import Notification
from app.models.user import User
from app.schemas.dashboard import (
    DashboardStatsResponse,
    ClientStats,
    ProjectStats,
    QuotationStats,
    MaintenanceStats,
    WarrantyStats,
    TaskStats
)
from app.schemas.audit import ActivityLogResponse
from app.schemas.notification import NotificationResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Tableau de Bord & Métriques"])

@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now_utc = datetime.now(timezone.utc)
    today = date.today()

    # 1. Clients
    total_clients = db.query(Client).count()
    new_clients = db.query(Client).filter(Client.status == "Nouveau", Client.is_archived == False).count()
    active_clients = db.query(Client).filter(Client.is_archived == False).count()
    archived_clients = db.query(Client).filter(Client.is_archived == True).count()

    # 2. Projects
    total_projects = db.query(Project).count()
    active_projects = db.query(Project).filter(Project.status == "EN_COURS").count()
    completed_projects = db.query(Project).filter(Project.current_stage == "TERMINE").count()
    delayed_projects = db.query(Project).filter(
        Project.status == "EN_COURS",
        Project.stage_deadline < now_utc
    ).count()

    # 3. Quotations
    total_quotations = db.query(Quotation).count()
    pending_quotations = db.query(Quotation).filter(Quotation.status == "EN_ATTENTE").count()
    accepted_quotations = db.query(Quotation).filter(Quotation.status == "ACCEPTE").count()
    refused_quotations = db.query(Quotation).filter(Quotation.status == "REFUSE").count()
    
    total_decided = accepted_quotations + refused_quotations
    rate = round((accepted_quotations / total_decided * 100), 1) if total_decided > 0 else 0.0

    accepted_amounts = db.query(func.sum(Quotation.amount)).filter(Quotation.status == "ACCEPTE").scalar() or 0.0

    # 4. Maintenance
    total_maint = db.query(MaintenanceIntervention).count()
    planifiees = db.query(MaintenanceIntervention).filter(MaintenanceIntervention.status == "PLANIFIEE").count()
    en_cours_maint = db.query(MaintenanceIntervention).filter(MaintenanceIntervention.status == "EN_COURS").count()
    terminees_maint = db.query(MaintenanceIntervention).filter(MaintenanceIntervention.status == "TERMINEE").count()
    overdue_maint = db.query(MaintenanceIntervention).filter(
        MaintenanceIntervention.status == "PLANIFIEE",
        MaintenanceIntervention.intervention_date < now_utc
    ).count()

    # 5. Warranty
    total_warranties = db.query(Warranty).count()
    all_warranties = db.query(Warranty).all()
    actives_w = sum(1 for w in all_warranties if w.warranty_status == "ACTIVE")
    expiring_soon_w = sum(1 for w in all_warranties if w.warranty_status == "EXPIRING_SOON")
    expired_w = sum(1 for w in all_warranties if w.warranty_status == "EXPIRED")

    # 6. Tasks
    total_tasks = db.query(Task).count()
    assigned_me = db.query(Task).filter(Task.assigned_user_id == current_user.id, Task.status != "TERMINE").count()
    urgent_tasks = db.query(Task).filter(Task.priority.in_(["HIGH", "URGENT"]), Task.status != "TERMINE").count()
    overdue_tasks = db.query(Task).filter(Task.status != "TERMINE", Task.due_date < now_utc).count()
    completed_tasks = db.query(Task).filter(Task.status == "TERMINE").count()

    # 7. Pipeline stages
    pipeline_counts = {}
    stages_keys = ["CLIENT", "ETUDE", "DEVIS", "DECISION", "ATTACHEMENT", "DEVIS_FINAL", "TRAVAUX", "GARANTIE", "MAINTENANCE", "TERMINE"]
    for s in stages_keys:
        cnt = db.query(Project).filter(Project.current_stage == s).count()
        pipeline_counts[s] = cnt

    # 8. Recent activities
    recent_acts = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(10).all()

    # 9. Urgent alerts for current user
    urgent_alerts = db.query(Notification).filter(
        Notification.recipient_user_id == current_user.id,
        Notification.priority.in_(["IMPORTANT", "URGENT"]),
        Notification.is_read == False
    ).order_by(Notification.created_at.desc()).limit(5).all()

    alert_responses = []
    for a in urgent_alerts:
        ar = NotificationResponse.model_validate(a)
        ar.client_name = a.client.company_name if a.client else None
        ar.creator_name = a.creator.full_name if a.creator else "Système"
        alert_responses.append(ar)

    return DashboardStatsResponse(
        clients=ClientStats(total=total_clients, nouveaux=new_clients, actifs=active_clients, archives=archived_clients),
        projects=ProjectStats(total=total_projects, actifs=active_projects, termines=completed_projects, en_retard=delayed_projects),
        quotations=QuotationStats(
            total=total_quotations,
            en_attente=pending_quotations,
            acceptes=accepted_quotations,
            refuses=refused_quotations,
            taux_acceptation_pct=rate,
            montant_total_accepte=float(accepted_amounts)
        ),
        maintenance=MaintenanceStats(
            total=total_maint,
            planifiees=planifiees,
            en_cours=en_cours_maint,
            terminees=terminees_maint,
            en_retard=overdue_maint
        ),
        warranty=WarrantyStats(
            total=total_warranties,
            actives=actives_w,
            bientot_expirees=expiring_soon_w,
            expirees=expired_w
        ),
        tasks=TaskStats(
            total=total_tasks,
            assignees_a_moi=assigned_me,
            urgentes=urgent_tasks,
            en_retard=overdue_tasks,
            terminees=completed_tasks
        ),
        pipeline_stages=pipeline_counts,
        recent_activities=[ActivityLogResponse.model_validate(a) for a in recent_acts],
        urgent_alerts=alert_responses
    )

