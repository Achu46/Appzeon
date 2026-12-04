from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from app.config import get_settings
from app.exceptions import register_exception_handlers
from app.routers import auth, comments, dashboards, projects, tasks, users

settings = get_settings()

app = FastAPI(
    title="Project & Team Management Platform API",
    version="1.0.0",
    description="Role-based Project & Team Management API with JWT authentication, RBAC, activity logging, and analytics.",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(comments.router)
app.include_router(dashboards.router)


@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint for Railway and local monitoring."""
    return {"status": "ok"}
