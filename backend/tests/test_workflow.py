import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

import pytest
from datetime import datetime, timezone, timedelta, date
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.database import Base
from app.models.user import User, Role
from app.models.client import Client, Project
from app.models.workflow import Study, Quotation, QuotationDecision, Warranty
from app.models.notification import Notification, UserIgnoredClient
from app.services.workflow_service import workflow_service
from app.services.notification_service import notification_service
from app.core.security import hash_password

@pytest.fixture
def db_session():
    # In-memory SQLite for tests
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)
    session = Session()

    # Create test role & user
    role = Role(name="Admin", slug="admin", permissions=["*"])
    session.add(role)
    session.flush()

    user1 = User(
        first_name="Ahmed",
        last_name="Test",
        username="ahmed",
        email="ahmed@test.com",
        password_hash=hash_password("test"),
        role_id=role.id
    )
    user2 = User(
        first_name="Billel",
        last_name="Test",
        username="billel",
        email="billel@test.com",
        password_hash=hash_password("test"),
        role_id=role.id
    )
    session.add_all([user1, user2])
    session.commit()

    yield session
    session.close()

def test_workflow_lifecycle(db_session):
    user1 = db_session.query(User).filter(User.username == "ahmed").first()

    # 1. Create client
    client = Client(
        code="CL-2026-9999",
        company_name="Entreprise Test SARL",
        phone="0550000000",
        assigned_user_id=user1.id,
        status="Nouveau"
    )
    db_session.add(client)
    db_session.flush()

    project = Project(
        code="PROJ-2026-9999",
        client_id=client.id,
        title="Projet Test",
        current_stage="CLIENT",
        responsible_user_id=user1.id
    )
    db_session.add(project)
    db_session.commit()

    # Stage should be CLIENT
    overview = workflow_service.compute_workflow_overview(db_session, client, project)
    assert overview.current_stage == "CLIENT"
    assert "étude" in overview.next_action_required.lower()

    # 2. Transition to ETUDE
    workflow_service.transition_stage(
        db=db_session,
        client=client,
        project=project,
        new_stage="ETUDE",
        user=user1,
        action_note="Étude lancée"
    )
    assert project.current_stage == "ETUDE"
    assert client.status == "En étude"

    # 3. Create Quotation & advance to DEVIS
    quotation = Quotation(
        quotation_number="DEV-2026-9999",
        project_id=project.id,
        client_id=client.id,
        version=1,
        amount=500000.0,
        currency="DZD"
    )
    db_session.add(quotation)
    workflow_service.transition_stage(
        db=db_session,
        client=client,
        project=project,
        new_stage="DEVIS",
        user=user1,
        action_note="Devis envoyé"
    )
    assert project.current_stage == "DEVIS"

    # 4. Accept Quotation -> advance to ATTACHEMENT
    workflow_service.transition_stage(
        db=db_session,
        client=client,
        project=project,
        new_stage="ATTACHEMENT",
        user=user1,
        action_note="Devis accepté"
    )
    assert project.current_stage == "ATTACHEMENT"

def test_warranty_days_calculation(db_session):
    user1 = db_session.query(User).filter(User.username == "ahmed").first()
    client = Client(code="CL-WARR", company_name="Client Garantie", phone="0550000000")
    db_session.add(client)
    db_session.flush()

    project = Project(code="PROJ-WARR", client_id=client.id, title="Projet G", current_stage="GARANTIE")
    db_session.add(project)
    db_session.flush()

    # Active warranty ending in 100 days
    w = Warranty(
        project_id=project.id,
        client_id=client.id,
        start_date=date.today() - timedelta(days=50),
        end_date=date.today() + timedelta(days=100),
        duration_months=12
    )
    db_session.add(w)
    db_session.commit()

    assert w.remaining_days == 100
    assert w.warranty_status == "ACTIVE"

def test_notification_ignore_client(db_session):
    user1 = db_session.query(User).filter(User.username == "ahmed").first()
    user2 = db_session.query(User).filter(User.username == "billel").first()

    client = Client(code="CL-IGN", company_name="Client Ignoré", phone="0550000000")
    db_session.add(client)
    db_session.flush()

    # User 1 ignores Client
    ignored = UserIgnoredClient(user_id=user1.id, client_id=client.id)
    db_session.add(ignored)
    db_session.commit()

    # Send notification specifically targeted to user1
    notif1 = notification_service.send_notification(
        db=db_session,
        title="Test Notification",
        message="Should be blocked",
        client_id=client.id,
        recipient_user_id=user1.id
    )
    assert notif1 is None  # Blocked!

    # Send notification targeted to user2 (who did NOT ignore)
    notif2 = notification_service.send_notification(
        db=db_session,
        title="Test Notification",
        message="Should be received",
        client_id=client.id,
        recipient_user_id=user2.id
    )
    assert notif2 is not None
    assert notif2.recipient_user_id == user2.id
