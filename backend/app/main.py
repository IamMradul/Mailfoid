"""FastAPI application entry point."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.reports import router as reports_router
from app.api.search import router as search_router

app = FastAPI(
    title="Email Intelligence Platform",
    description=(
        "Discover publicly available information associated with an email address. "
        "Results are based on publicly available or permitted data sources and may "
        "contain inaccuracies."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://frontend:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(search_router)
app.include_router(reports_router)
app.include_router(admin_router)


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "email-intelligence-api"}
