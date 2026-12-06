from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Client(Base):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)  # CL-2026-0001
    company_name = Column(String(200), index=True, nullable=False)
    contact_person = Column(String(150), index=True, nullable=True)
    phone = Column(String(50), nullable=False)
    secondary_phone = Column(String(50), nullable=True)
    email = Column(String(120), nullable=True)
    address = Column(String(255), nullable=True)
    city = Column(String(100), nullable=True)
    wilaya = Column(String(100), index=True, nullable=True)  # Alger, Oran, Blida, etc.
    nif = Column(String(50), nullable=True)
    nis = Column(String(50), nullable=True)
    rc = Column(String(50), nullable=True)
    business_activity = Column(String(150), nullable=True)
    notes = Column(Text, nullable=True)
    
    assigned_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), default="Nouveau", index=True)
    active = Column(Boolean, default=True)
    is_archived = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    assigned_user = relationship("User", back_populates="assigned_clients", foreign_keys=[assigned_user_id])
    projects = relationship("Project", back_populates="client", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="client", cascade="all, delete-orphan")
    activities = relationship("ActivityLog", back_populates="client", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="client", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="client", cascade="all, delete-orphan")

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)  # PROJ-2026-0001
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    
    # Stages: CLIENT, ETUDE, DEVIS, DECISION, ATTACHEMENT, DEVIS_FINAL, TRAVAUX, GARANTIE, MAINTENANCE, TERMINE
    current_stage = Column(String(50), default="CLIENT", index=True)
    stage_deadline = Column(DateTime, nullable=True)
    status = Column(String(50), default="EN_COURS", index=True)  # EN_COURS, TERMINE, EN_ATTENTE, ANNULE
    
    responsible_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    client = relationship("Client", back_populates="projects")
    responsible_user = relationship("User", foreign_keys=[responsible_user_id])
    
    study = relationship("Study", back_populates="project", uselist=False, cascade="all, delete-orphan")
    quotations = relationship("Quotation", back_populates="project", cascade="all, delete-orphan")
    attachment = relationship("AttachmentRecord", back_populates="project", uselist=False, cascade="all, delete-orphan")
    final_quotations = relationship("FinalQuotation", back_populates="project", cascade="all, delete-orphan")
    warranty = relationship("Warranty", back_populates="project", uselist=False, cascade="all, delete-orphan")
    maintenances = relationship("MaintenanceIntervention", back_populates="project", cascade="all, delete-orphan")

