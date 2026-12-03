"""Health and information endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter

from .. import __version__
from ..config import get_settings
from ..schemas import HealthResponse, InfoResponse

router = APIRouter(prefix=get_settings().API_V1_PREFIX, tags=["system"])


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Liveness probe used by deployment platforms and uptime monitors."""
    return HealthResponse(
        status="ok",
        version=__version__,
        timestamp=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    )


@router.get("/info", response_model=InfoResponse)
async def info() -> InfoResponse:
    """Describe the API root (also available at ``/``)."""
    settings = get_settings()
    return InfoResponse(
        name=settings.APP_NAME,
        version=__version__,
        status="ok",
        docs="/docs",
        health=f"{settings.API_V1_PREFIX}/health",
    )


__all__ = ["router"]
