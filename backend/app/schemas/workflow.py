from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel

class StudyNoteCreate(BaseModel):
    content: str

class StudyNoteResponse(BaseModel):
    id: int
    study_id: int
    user_id: int
    user_name: Optional[str] = None
    content: str
    created_at: datetime

    class Config:
        from_attributes = True

class StudyCreate(BaseModel):
    title: str = "Étude technique initiale"
    responsible_user_id: Optional[int] = None
    technical_info: Optional[str] = None
    client_requirements: Optional[str] = None
    problems_identified: Optional[str] = None
    proposed_solution: Optional[str] = None
    measurements: Optional[str] = None
    equipment_required: Optional[str] = None
    estimated_duration: Optional[str] = None
    estimated_cost: Optional[float] = 0.0

class StudyUpdate(BaseModel):
    title: Optional[str] = None
    responsible_user_id: Optional[int] = None
    technical_info: Optional[str] = None
    client_requirements: Optional[str] = None
    problems_identified: Optional[str] = None
    proposed_solution: Optional[str] = None
    measurements: Optional[str] = None
    equipment_required: Optional[str] = None
    estimated_duration: Optional[str] = None
    estimated_cost: Optional[float] = None
    status: Optional[str] = None

class StudyResponse(BaseModel):
    id: int
    project_id: int
    client_id: int
    title: str
    responsible_user_id: Optional[int] = None
    responsible_user_name: Optional[str] = None
    technical_info: Optional[str] = None
    client_requirements: Optional[str] = None
    problems_identified: Optional[str] = None
    proposed_solution: Optional[str] = None
    measurements: Optional[str] = None
    equipment_required: Optional[str] = None
    estimated_duration: Optional[str] = None
    estimated_cost: float
    status: str
    created_at: datetime
    updated_at: datetime
    notes: List[StudyNoteResponse] = []

    class Config:
        from_attributes = True

class QuotationDecisionCreate(BaseModel):
    decision: str  # ACCEPTE or REFUSE
    reason: Optional[str] = None  # Mandatory if decision == REFUSE
    custom_reason: Optional[str] = None

class QuotationDecisionResponse(BaseModel):
    id: int
    quotation_id: int
    decision: str
    reason: Optional[str] = None
    custom_reason: Optional[str] = None
    user_id: int
    user_name: Optional[str] = None
    decided_at: datetime

    class Config:
        from_attributes = True

class QuotationCreate(BaseModel):
    amount: float
    currency: Optional[str] = "DZD"
    notes: Optional[str] = None
    responsible_user_id: Optional[int] = None
    document_url: Optional[str] = None

class QuotationUpdate(BaseModel):
    amount: Optional[float] = None
    currency: Optional[str] = None
    notes: Optional[str] = None
    document_url: Optional[str] = None

class QuotationResponse(BaseModel):
    id: int
    quotation_number: str
    project_id: int
    client_id: int
    responsible_user_id: Optional[int] = None
    responsible_user_name: Optional[str] = None
    version: int
    amount: float
    currency: str
    document_url: Optional[str] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime
    decision: Optional[QuotationDecisionResponse] = None

    class Config:
        from_attributes = True

class AttachmentCreate(BaseModel):
    description: Optional[str] = None
    amount: float = 0.0
    document_url: Optional[str] = None
    signed_document_url: Optional[str] = None
    notes: Optional[str] = None
    responsible_user_id: Optional[int] = None

class AttachmentResponse(BaseModel):
    id: int
    attachment_number: str
    project_id: int
    client_id: int
    responsible_user_id: Optional[int] = None
    responsible_user_name: Optional[str] = None
    description: Optional[str] = None
    amount: float
    document_url: Optional[str] = None
    signed_document_url: Optional[str] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class FinalQuotationCreate(BaseModel):
    amount: float
    document_url: Optional[str] = None
    notes: Optional[str] = None
    responsible_user_id: Optional[int] = None

class FinalQuotationResponse(BaseModel):
    id: int
    final_number: str
    project_id: int
    client_id: int
    responsible_user_id: Optional[int] = None
    responsible_user_name: Optional[str] = None
    version: int
    amount: float
    document_url: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class WarrantyCreate(BaseModel):
    start_date: date
    end_date: date
    duration_months: Optional[int] = 12
    conditions: Optional[str] = None
    document_url: Optional[str] = None
    notes: Optional[str] = None
    responsible_user_id: Optional[int] = None

class WarrantyResponse(BaseModel):
    id: int
    project_id: int
    client_id: int
    responsible_user_id: Optional[int] = None
    responsible_user_name: Optional[str] = None
    start_date: date
    end_date: date
    duration_months: int
    conditions: Optional[str] = None
    document_url: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    remaining_days: int
    warranty_status: str  # ACTIVE, EXPIRING_SOON, EXPIRED

    class Config:
        from_attributes = True

class MaintenanceCreate(BaseModel):
    technician_user_id: Optional[int] = None
    intervention_date: Optional[datetime] = None
    intervention_type: str = "Préventive"
    problem_reported: Optional[str] = None
    diagnosis: Optional[str] = None
    work_performed: Optional[str] = None
    equipment_affected: Optional[str] = None
    parts_replaced: Optional[str] = None
    materials_used: Optional[str] = None
    duration_hours: Optional[float] = 1.0
    status: Optional[str] = "PLANIFIEE"
    before_photos: List[str] = []
    after_photos: List[str] = []
    report_document_url: Optional[str] = None
    technician_notes: Optional[str] = None
    client_notes: Optional[str] = None
    next_maintenance_date: Optional[date] = None

class MaintenanceUpdate(BaseModel):
    technician_user_id: Optional[int] = None
    intervention_date: Optional[datetime] = None
    intervention_type: Optional[str] = None
    problem_reported: Optional[str] = None
    diagnosis: Optional[str] = None
    work_performed: Optional[str] = None
    equipment_affected: Optional[str] = None
    parts_replaced: Optional[str] = None
    materials_used: Optional[str] = None
    duration_hours: Optional[float] = None
    status: Optional[str] = None
    before_photos: Optional[List[str]] = None
    after_photos: Optional[List[str]] = None
    report_document_url: Optional[str] = None
    technician_notes: Optional[str] = None
    client_notes: Optional[str] = None
    next_maintenance_date: Optional[date] = None

class MaintenanceResponse(BaseModel):
    id: int
    code: str
    project_id: int
    client_id: int
    technician_user_id: Optional[int] = None
    technician_name: Optional[str] = None
    intervention_date: datetime
    intervention_type: str
    problem_reported: Optional[str] = None
    diagnosis: Optional[str] = None
    work_performed: Optional[str] = None
    equipment_affected: Optional[str] = None
    parts_replaced: Optional[str] = None
    materials_used: Optional[str] = None
    duration_hours: float
    status: str
    before_photos: List[str] = []
    after_photos: List[str] = []
    report_document_url: Optional[str] = None
    technician_notes: Optional[str] = None
    client_notes: Optional[str] = None
    next_maintenance_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class StageProgressItem(BaseModel):
    stage_key: str
    stage_label: str
    state: str  # COMPLETED, CURRENT, PENDING, REFUSED
    date_achieved: Optional[datetime] = None
    responsible: Optional[str] = None

class WorkflowOverview(BaseModel):
    client_id: int
    client_code: str
    company_name: str
    project_id: int
    project_code: str
    current_stage: str
    current_stage_label: str
    responsible_user_id: Optional[int] = None
    responsible_user_name: Optional[str] = None
    next_action_required: str
    deadline: Optional[datetime] = None
    is_overdue: bool
    stages: List[StageProgressItem]

