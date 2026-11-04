from __future__ import annotations
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware as CORSMiddlewareImpl
from app.api.router import api_router

CORSMiddleware = CORSMiddlewareImpl
from app.core.config import settings
from app.core.database import initialize_database
from app.core.logging import configure_logging
from app.services.edge_runtime import start_pipeline, stop_pipeline



configure_logging(settings.log_level)
logger = logging.getLogger(__name__)

from app.services.config_service import load_thresholds_from_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting %s", settings.app_name)
    initialize_database()
    load_thresholds_from_db()
    if settings.camera_enabled:
        start_pipeline()
    else:
        logger.info("Camera pipeline disabled")
    yield
    stop_pipeline()
    logger.info("Shutdown complete")

app = FastAPI(
    title="RetailSense Backend",
    version="2.0.0",
    description="Unified local-first FastAPI backend for RetailSense edge AI, inventory, analytics and realtime dashboard data.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["*"],
)

app.include_router(api_router)

@app.get("/", tags=["System"])
def root():
    return {
        "service": settings.app_name,
        "version": app.version,
        "docs": "/docs",
        "health": "/api/health",
        "websocket": "/ws/live",
    }
