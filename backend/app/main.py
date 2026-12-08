"""FastAPI application entry point for DomainScout Pro."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import __version__
from .config import get_settings
from .routers import (
    analytics,
    domains,
    expired,
    generator,
    history,
    pricing,
    system,
    trademark,
    watchlist,
)

settings = get_settings()

logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("domainscout")


@asynccontextmanager
async def lifespan(app: FastAPI):  # type: ignore[no-untyped-def]
    """Startup/shutdown hook (modern replacement for ``on_event('startup')``)."""
    logger.info("Starting %s v%s", settings.APP_NAME, __version__)
    yield
    logger.info("%s stopped", settings.APP_NAME)


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Domain flipping research API: WHOIS/DNS/HTTP checks, flip scores, "
        "value estimates, name generation and watchlists."
    ),
    version=__version__,
    debug=settings.DEBUG,
    lifespan=lifespan,
)

# Open CORS by default so the public website on another domain can call the API.
origins = settings.cors_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials="*" not in origins,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-RateLimit-Limit", "X-RateLimit-Remaining"],
)


# --------------------------------------------------------------------------- #
# Consistent JSON error shapes
# --------------------------------------------------------------------------- #
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"detail": jsonable_encoder(exc.errors())},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=exc.headers,
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


# --------------------------------------------------------------------------- #
# Static health/root info
# --------------------------------------------------------------------------- #
@app.get("/", tags=["system"])
async def root() -> dict[str, Any]:
    """Static service information for browsers and uptime checks."""
    return {
        "name": settings.APP_NAME,
        "version": __version__,
        "status": "ok",
        "docs": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
    }


@app.get("/health", include_in_schema=False)
async def root_health() -> dict[str, str]:
    """Convenience alias outside the versioned API."""
    return {"status": "ok"}


for router_module in (
    domains,
    generator,
    analytics,
    watchlist,
    history,
    pricing,
    trademark,
    expired,
    system,
):
    app.include_router(router_module.router)


__all__ = ["app"]
