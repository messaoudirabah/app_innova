from typing import Optional, List
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.notification import Notification, UserIgnoredClient, NotificationPreference
from app.models.user import User

class NotificationService:
    @staticmethod
    def send_notification(
        db: Session,
        title: str,
        message: str,
        notification_type: str = "WORKFLOW",  # WORKFLOW, TASK, MAINTENANCE, DOCUMENT, SYSTEM
        priority: str = "NORMAL",            # NORMAL, IMPORTANT, URGENT
        client_id: Optional[int] = None,
        project_id: Optional[int] = None,
        creator_user_id: Optional[int] = None,
        recipient_user_id: Optional[int] = None,
        action_url: Optional[str] = None
    ) -> Optional[Notification]:
        """
        Creates a notification. If recipient_user_id is set, verifies that the user
        has not explicitly muted/ignored notifications for this client_id.
        If recipient_user_id is None, it creates targeted notifications for all active users
        who have NOT ignored this client.
        """
        if client_id and recipient_user_id:
            # Check if this recipient ignored this client
            ignored = db.query(UserIgnoredClient).filter(
                UserIgnoredClient.user_id == recipient_user_id,
                UserIgnoredClient.client_id == client_id
            ).first()
            if ignored:
                # Do not deliver notification for ignored client
                return None

        if recipient_user_id is not None:
            notif = Notification(
                title=title,
                message=message,
                type=notification_type,
                priority=priority,
                client_id=client_id,
                project_id=project_id,
                creator_user_id=creator_user_id,
                recipient_user_id=recipient_user_id,
                action_url=action_url or (f"/clients/{client_id}" if client_id else None),
                created_at=datetime.now(timezone.utc)
            )
            db.add(notif)
            db.commit()
            db.refresh(notif)
            return notif
        else:
            # Broadcast to relevant users (excluding those who ignored this client)
            ignored_user_ids = set()
            if client_id:
                ignored_records = db.query(UserIgnoredClient.user_id).filter(
                    UserIgnoredClient.client_id == client_id
                ).all()
                ignored_user_ids = {r[0] for r in ignored_records}

            users = db.query(User).filter(User.active == True).all()
            created_notifs = []
            for u in users:
                if u.id in ignored_user_ids:
                    continue
                notif = Notification(
                    title=title,
                    message=message,
                    type=notification_type,
                    priority=priority,
                    client_id=client_id,
                    project_id=project_id,
                    creator_user_id=creator_user_id,
                    recipient_user_id=u.id,
                    action_url=action_url or (f"/clients/{client_id}" if client_id else None),
                    created_at=datetime.now(timezone.utc)
                )
                db.add(notif)
                created_notifs.append(notif)
            
            db.commit()
            return created_notifs[0] if created_notifs else None

    @staticmethod
    def trigger_workflow_reminder(
        db: Session,
        client_id: int,
        client_name: str,
        current_stage: str,
        next_action: str,
        responsible_user_id: Optional[int] = None,
        is_escalation: bool = False
    ):
        """
        Generates automatic 1-hour follow-up or 24-hour escalation reminders for next stage action.
        """
        priority = "URGENT" if is_escalation else "IMPORTANT"
        title = f"RAPPEL WORKFLOW — {client_name}" if not is_escalation else f"⚠ ESCALATION ÉTAPE RETARD — {client_name}"
        message = (
            f"Étape actuelle : {current_stage}\n"
            f"Action requise : {next_action}\n"
            f"Veuillez traiter ce dossier pour faire progresser le workflow."
        )

        NotificationService.send_notification(
            db=db,
            title=title,
            message=message,
            notification_type="WORKFLOW",
            priority=priority,
            client_id=client_id,
            recipient_user_id=responsible_user_id,
            action_url=f"/clients/{client_id}"
        )

notification_service = NotificationService()

