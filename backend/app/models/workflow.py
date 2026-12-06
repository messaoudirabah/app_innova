from datetime import datetime, timezone, date
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Date, ForeignKey, Text, Float, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Study(Base):
    __tablename__ = "studies"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, unique=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    title = Column(String(200), nullable=False)
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    technical_info = Column(Text, nullable=True)
    client_requirements = Column(Text, nullable=True)
    problems_identified = Column(Text, nullable=True)
    proposed_solution = Column(Text, nullable=True)
    measurements = Column(Text, nullable=True)
    equipment_required = Column(Text, nullable=True)
    estimated_duration = Column(String(100), nullable=True)
    estimated_cost = Column(Float, default=0.0)
    
    status = Column(String(50), default="EN_COURS")  # EN_COURS, TERMINEE
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    project = relationship("Project", back_populates="study")
    responsible_user = relationship("User", foreign_keys=[responsible_user_id])
    notes = relationship("StudyNote", back_populates="study", cascade="all, delete-orphan", order_by="desc(StudyNote.created_at)")

class StudyNote(Base):
    __tablename__ = "study_notes"

    id = Column(Integer, primary_key=True, index=True)
    study_id = Column(Integer, ForeignKey("studies.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    study = relationship("Study", back_populates="notes")
    user = relationship("User")

class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)
    quotation_number = Column(String(50), index=True, nullable=False)  # DEV-2026-0001
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    version = Column(Integer, default=1, nullable=False)
    amount = Column(Float, default=0.0, nullable=False)
    currency = Column(String(10), default="DZD")
    document_url = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(50), default="EN_ATTENTE", index=True)  # EN_ATTENTE, ACCEPTE, REFUSE, HISTORIQUE
    
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    project = relationship("Project", back_populates="quotations")
    responsible_user = relationship("User", foreign_keys=[responsible_user_id])
    decision = relationship("QuotationDecision", back_populates="quotation", uselist=False, cascade="all, delete-orphan")

class QuotationDecision(Base):
    __tablename__ = "quotation_decisions"

    id = Column(Integer, primary_key=True, index=True)
    quotation_id = Column(Integer, ForeignKey("quotations.id"), nullable=False, unique=True)
    decision = Column(String(50), nullable=False)  # ACCEPTE, REFUSE
    reason = Column(String(255), nullable=True)  # "Prix trop élevé", "Client a choisi un concurrent", etc.
    custom_reason = Column(Text, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    decided_at = Column(DateTime, default=utc_now)

    quotation = relationship("Quotation", back_populates="decision")
    user = relationship("User")

class AttachmentRecord(Base):
    __tablename__ = "attachment_records"

    id = Column(Integer, primary_key=True, index=True)
    attachment_number = Column(String(50), unique=True, index=True, nullable=False)  # ATT-2026-0001
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, unique=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    description = Column(Text, nullable=True)
    amount = Column(Float, default=0.0)
    document_url = Column(String(255), nullable=True)
    signed_document_url = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(50), default="VALIDE")  # EN_COURS, VALIDE
    created_at = Column(DateTime, default=utc_now)

    project = relationship("Project", back_populates="attachment")
    responsible_user = relationship("User", foreign_keys=[responsible_user_id])

class FinalQuotation(Base):
    __tablename__ = "final_quotations"

    id = Column(Integer, primary_key=True, index=True)
    final_number = Column(String(50), index=True, nullable=False)  # DEV-FINAL-2026-0001
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    version = Column(Integer, default=1)
    amount = Column(Float, default=0.0)
    document_url = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    project = relationship("Project", back_populates="final_quotations")
    responsible_user = relationship("User", foreign_keys=[responsible_user_id])

class Warranty(Base):
    __tablename__ = "warranties"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, unique=True)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    duration_months = Column(Integer, default=12)
    conditions = Column(Text, nullable=True)
    document_url = Column(String(255), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    project = relationship("Project", back_populates="warranty")
    responsible_user = relationship("User", foreign_keys=[responsible_user_id])

    @property
    def remaining_days(self) -> int:
        today = date.today()
        if today > self.end_date:
            return 0
        return (self.end_date - today).days

    @property
    def warranty_status(self) -> str:
        # "ACTIVE", "EXPIRING_SOON" (< 30 days), "EXPIRED"
        days = self.remaining_days
        if days == 0 and date.today() > self.end_date:
            return "EXPIRED"
        elif days <= 30:
            return "EXPIRING_SOON"
        return "ACTIVE"

class MaintenanceIntervention(Base):
    __tablename__ = "maintenance_interventions"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)  # MAINT-2026-0001
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    technician_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    intervention_date = Column(DateTime, default=utc_now, nullable=False)
    intervention_type = Column(String(50), default="Préventive")  # Préventive, Curative, Urgence, Inspection
    problem_reported = Column(Text, nullable=True)
    diagnosis = Column(Text, nullable=True)
    work_performed = Column(Text, nullable=True)
    equipment_affected = Column(String(255), nullable=True)
    parts_replaced = Column(Text, nullable=True)
    materials_used = Column(Text, nullable=True)
    duration_hours = Column(Float, default=1.0)
    
    status = Column(String(50), default="PLANIFIEE", index=True)  # PLANIFIEE, EN_COURS, TERMINEE, ANNULEE
    before_photos = Column(JSON, default=list)  # list of URLs
    after_photos = Column(JSON, default=list)   # list of URLs
    report_document_url = Column(String(255), nullable=True)
    technician_notes = Column(Text, nullable=True)
    client_notes = Column(Text, nullable=True)
    next_maintenance_date = Column(Date, nullable=True)
    
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    project = relationship("Project", back_populates="maintenances")
    technician = relationship("User", foreign_keys=[technician_user_id])

