from typing import Optional, Any, Dict
from sqlalchemy.orm import Session
from app.models.audit import ActivityLog, AuditLog
from app.models.user import User

class AuditService:
    @staticmethod
    def log_activity(
        db: Session,
        client_id: int,
        user: Optional[User],
        action: str,
        description: str,
        project_id: Optional[int] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> ActivityLog:
        """
        Creates an immutable activity log entry on the client's profile timeline.
        """
        user_name = user.full_name if user else "Système Automatique"
        user_id = user.id if user else None
        
        entry = ActivityLog(
            client_id=client_id,
            project_id=project_id,
            user_id=user_id,
            user_name=user_name,
            action=action,
            description=description,
            metadata_json=metadata or {}
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry

    @staticmethod
    def log_audit(
        db: Session,
        user: Optional[User],
        action_type: str,
        entity_type: str,
        entity_id: Optional[str] = None,
        old_values: Optional[Dict[str, Any]] = None,
        new_values: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> AuditLog:
        """
        Creates an administrative audit record for security and traceability.
        """
        user_name = user.full_name if user else "Système"
        user_id = user.id if user else None

        entry = AuditLog(
            user_id=user_id,
            user_name=user_name,
            action_type=action_type,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id is not None else None,
            old_values=old_values,
            new_values=new_values,
            ip_address=ip_address,
            user_agent=user_agent
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry

audit_service = AuditService()

