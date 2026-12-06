import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.models.user import User, Role


@pytest.fixture
def sys_client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    super_role = Role(name="Super Administrateur", slug="super_admin", permissions=["*"])
    tech_role = Role(name="Technicien", slug="technician", permissions=["clients.view"])
    db.add_all([super_role, tech_role])
    db.flush()

    admin = User(
        first_name="Noureddine",
        last_name="Admin",
        username="admin",
        email="admin@innova.dz",
        password_hash=hash_password("password123"),
        admin_visible_password="password123",
        role_id=super_role.id,
        active=True,
    )
    tech = User(
        first_name="Yacine",
        last_name="Tech",
        username="yacine",
        email="yacine@innova.dz",
        password_hash=hash_password("password123"),
        admin_visible_password="password123",
        role_id=tech_role.id,
        active=True,
    )
    db.add_all([admin, tech])
    db.commit()
    db.refresh(admin)
    db.refresh(tech)

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app), admin, tech
    finally:
        app.dependency_overrides.clear()
        db.close()


def test_full_system_a_to_z(sys_client):
    client, _admin, tech = sys_client

    # 1. Health check
    assert client.get("/health").status_code == 200

    # 2. Auth login (admin & technician) + invalid login check
    assert client.post("/api/v1/auth/login", json={"username_or_email": "admin", "password": "wrong"}).status_code == 401
    adm_res = client.post("/api/v1/auth/login", json={"username_or_email": "admin", "password": "password123"})
    assert adm_res.status_code == 200
    adm_hdr = {"Authorization": f"Bearer {adm_res.json()['access_token']}"}

    tech_res = client.post("/api/v1/auth/login", json={"username_or_email": "yacine", "password": "password123"})
    assert tech_res.status_code == 200
    tech_hdr = {"Authorization": f"Bearer {tech_res.json()['access_token']}"}

    # 3. Users, credentials & granular page/section permissions
    assert client.get("/api/v1/users/credentials", headers=tech_hdr).status_code == 403
    assert client.get("/api/v1/users/credentials", headers=adm_hdr).status_code == 200
    perm_res = client.put(
        f"/api/v1/users/{tech.id}/permissions",
        headers=adm_hdr,
        json={
            "allowed_pages": ["dashboard", "clients", "maintenance", "tasks"],
            "page_sections": {"dashboard": ["kpis"], "clients": ["workflow_study", "workflow_maintenance"]},
        },
    )
    assert perm_res.status_code == 200
    assert client.get("/api/v1/auth/me", headers=tech_hdr).json()["allowed_pages"] == [
        "dashboard",
        "clients",
        "maintenance",
        "tasks",
    ]

    # 4. Clients CRUD & Reports (CSV + PDF)
    c_res = client.post(
        "/api/v1/clients",
        headers=adm_hdr,
        json={
            "company_name": "SARL Test E2E",
            "contact_person": "Karim",
            "phone": "0550112233",
            "wilaya": "Alger",
            "assigned_user_id": tech.id,
        },
    )
    assert c_res.status_code == 200
    cid = c_res.json()["id"]
    assert client.get("/api/v1/clients", headers=adm_hdr).status_code == 200
    c_detail = client.get(f"/api/v1/clients/{cid}", headers=adm_hdr)
    assert c_detail.status_code == 200
    pid = c_detail.json()["projects"][0]["id"]
    assert client.get("/api/v1/reports/clients/csv", headers=adm_hdr).status_code == 200
    assert client.get(f"/api/v1/reports/pdf/client-summary/{cid}", headers=adm_hdr).status_code == 200

    # 5. Workflow: Study -> Quotation -> Attachment -> Final Quotation -> Warranty -> Maintenance
    assert client.post(
        f"/api/v1/clients/{cid}/study?project_id={pid}",
        headers=adm_hdr,
        json={"description": "Étude caméras IP", "status": "TERMINEE"},
    ).status_code == 200
    q_res = client.post(
        f"/api/v1/clients/{cid}/quotations?project_id={pid}",
        headers=adm_hdr,
        json={"reference": "DEV-001", "amount": 150000.0},
    )
    assert q_res.status_code == 200
    assert client.post(
        f"/api/v1/clients/{cid}/attachment?project_id={pid}",
        headers=adm_hdr,
        json={"reference": "ATT-001", "status": "SIGNE", "notes": "Installation validée"},
    ).status_code == 200
    assert client.post(
        f"/api/v1/clients/{cid}/maintenance?project_id={pid}",
        headers=adm_hdr,
        json={"title": "Visite préventive", "intervention_type": "PREVENTIVE", "status": "PLANIFIEE"},
    ).status_code == 200
    assert client.get("/api/v1/maintenance", headers=adm_hdr).status_code == 200

    # 6. Tasks
    t_res = client.post(
        "/api/v1/tasks",
        headers=adm_hdr,
        json={"title": "Configurer NVR", "priority": "HIGH", "client_id": cid, "assigned_user_id": tech.id},
    )
    assert t_res.status_code == 200
    tid = t_res.json()["id"]
    assert client.get("/api/v1/tasks", headers=tech_hdr).status_code == 200
    assert client.put(f"/api/v1/tasks/{tid}", headers=tech_hdr, json={"status": "TERMINE"}).status_code == 200

    # 7. Notifications, Dashboard, Timeline, Documents, Settings
    assert client.get("/api/v1/notifications", headers=adm_hdr).status_code == 200
    assert client.get("/api/v1/notifications/unread-count", headers=adm_hdr).status_code == 200
    assert client.get("/api/v1/dashboard/stats", headers=adm_hdr).status_code == 200
    assert client.get(f"/api/v1/clients/{cid}/timeline", headers=adm_hdr).status_code == 200
    assert client.get(f"/api/v1/documents/client/{cid}", headers=adm_hdr).status_code == 200
    assert client.get("/api/v1/settings/company", headers=adm_hdr).status_code == 200
    assert client.get("/api/v1/settings/backups", headers=adm_hdr).status_code == 200
