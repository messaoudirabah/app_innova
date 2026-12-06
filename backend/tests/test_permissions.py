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
def client_and_db():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    admin_role = Role(name="Super Admin", slug="super_admin", permissions=["*"])
    comm_role = Role(name="Commercial", slug="commercial", permissions=["clients.view"])
    db.add_all([admin_role, comm_role])
    db.flush()

    admin_user = User(
        first_name="Admin",
        last_name="Root",
        username="admin",
        email="admin@innova.dz",
        password_hash=hash_password("password123"),
        role_id=admin_role.id,
        active=True,
    )
    comm_user = User(
        first_name="Mohamed",
        last_name="Test",
        username="mohamed",
        email="mohamed@innova.dz",
        password_hash=hash_password("password123"),
        role_id=comm_role.id,
        active=True,
    )
    db.add_all([admin_user, comm_user])
    db.commit()
    db.refresh(admin_user)
    db.refresh(comm_user)

    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app), admin_user, comm_user
    finally:
        app.dependency_overrides.clear()
        db.close()


def test_page_and_section_permissions_e2e(client_and_db):
    client, _admin, comm = client_and_db

    # 1. Login as admin and commercial
    r_adm = client.post("/api/v1/auth/login", json={"username_or_email": "admin", "password": "password123"})
    assert r_adm.status_code == 200
    adm_token = r_adm.json()["access_token"]

    r_comm = client.post("/api/v1/auth/login", json={"username_or_email": "mohamed", "password": "password123"})
    assert r_comm.status_code == 200
    comm_token = r_comm.json()["access_token"]

    # 2. Non-admin cannot change permissions (403)
    r_forbidden = client.put(
        f"/api/v1/users/{comm.id}/permissions",
        headers={"Authorization": f"Bearer {comm_token}"},
        json={"allowed_pages": ["dashboard"], "page_sections": {"dashboard": ["kpis"]}},
    )
    assert r_forbidden.status_code == 403

    # 3. Admin sets granular page & section permissions for mohamed
    new_pages = ["dashboard", "clients"]
    new_sections = {
        "dashboard": ["kpis", "recent_activity"],
        "clients": ["workflow_study", "tab_overview"],
    }
    r_upd = client.put(
        f"/api/v1/users/{comm.id}/permissions",
        headers={"Authorization": f"Bearer {adm_token}"},
        json={"allowed_pages": new_pages, "page_sections": new_sections},
    )
    assert r_upd.status_code == 200
    body = r_upd.json()
    assert body["allowed_pages"] == new_pages
    assert body["page_sections"] == new_sections

    # 4. /auth/me for mohamed reflects the exact saved permissions
    r_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {comm_token}"})
    assert r_me.status_code == 200
    me_data = r_me.json()
    assert me_data["allowed_pages"] == new_pages
    assert me_data["page_sections"] == new_sections
