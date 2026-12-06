from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from app.schemas.audit import ActivityLogResponse
from app.schemas.notification import NotificationResponse

class ClientStats(BaseModel):
    total: int
    nouveaux: int
    actifs: int
    archives: int

class ProjectStats(BaseModel):
    total: int
    actifs: int
    termines: int
    en_retard: int

class QuotationStats(BaseModel):
    total: int
    en_attente: int
    acceptes: int
    refuses: int
    taux_acceptation_pct: float
    montant_total_accepte: float

class MaintenanceStats(BaseModel):
    total: int
    planifiees: int
    en_cours: int
    terminees: int
    en_retard: int

class WarrantyStats(BaseModel):
    total: int
    actives: int
    bientot_expirees: int
    expirees: int

class TaskStats(BaseModel):
    total: int
    assignees_a_moi: int
    urgentes: int
    en_retard: int
    terminees: int

class DashboardStatsResponse(BaseModel):
    clients: ClientStats
    projects: ProjectStats
    quotations: QuotationStats
    maintenance: MaintenanceStats
    warranty: WarrantyStats
    tasks: TaskStats
    pipeline_stages: Dict[str, int]
    recent_activities: List[ActivityLogResponse] = []
    urgent_alerts: List[NotificationResponse] = []

