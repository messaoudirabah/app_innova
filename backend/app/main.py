from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.core.database import Base, engine
from app.seed import seed_database

# Routers
from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.clients import router as clients_router
from app.api.studies import router as studies_router
from app.api.quotations import router as quotations_router
from app.api.attachments import router as attachments_router
from app.api.final_quotations import router as final_quotations_router
from app.api.warranty import router as warranty_router
from app.api.maintenance import router as maintenance_router
from app.api.tasks import router as tasks_router
from app.api.notifications import router as notifications_router
from app.api.documents import router as documents_router
from app.api.timeline import router as timeline_router
from app.api.dashboard import router as dashboard_router
from app.api.reports import router as reports_router
from app.api.settings import router as settings_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Plateforme d'entreprise de gestion de workflow, relation client & suivi de projets techniques",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for uploads
app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

# Include API V1 Routers
api_v1 = settings.API_V1_STR
app.include_router(auth_router, prefix=api_v1)
app.include_router(users_router, prefix=api_v1)
app.include_router(clients_router, prefix=api_v1)
app.include_router(studies_router, prefix=api_v1)
app.include_router(quotations_router, prefix=api_v1)
app.include_router(attachments_router, prefix=api_v1)
app.include_router(final_quotations_router, prefix=api_v1)
app.include_router(warranty_router, prefix=api_v1)
app.include_router(maintenance_router, prefix=api_v1)
app.include_router(tasks_router, prefix=api_v1)
app.include_router(notifications_router, prefix=api_v1)
app.include_router(documents_router, prefix=api_v1)
app.include_router(timeline_router, prefix=api_v1)
app.include_router(dashboard_router, prefix=api_v1)
app.include_router(reports_router, prefix=api_v1)
app.include_router(settings_router, prefix=api_v1)

@app.on_event("startup")
def startup_event():
    # Ensure tables exist and seed demo data if empty
    Base.metadata.create_all(bind=engine)
    from sqlalchemy import text
    with engine.begin() as conn:
        for col_sql in (
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_pages JSON",
            "ALTER TABLE users ADD COLUMN IF NOT EXISTS page_sections JSON",
        ):
            try:
                conn.execute(text(col_sql))
            except Exception:
                try:
                    conn.execute(text(col_sql.replace("IF NOT EXISTS ", "").replace("JSON", "TEXT")))
                except Exception:
                    pass
    seed_database()

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION
    }

@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "api_docs": f"{settings.API_V1_STR}/docs"
    }

