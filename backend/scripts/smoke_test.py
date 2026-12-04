"""Smoke test for the FastAPI app — runs in CI without network access.

Guards the settings parsing that broke the Render deploy: ``ALLOWED_ORIGINS``
is set to the exact value used in ``render.yaml`` (``*``), because
pydantic-settings JSON-decodes complex fields before validators run.

Usage: ``python scripts/smoke_test.py`` from ``backend/``.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Same value Render injects; must not raise a SettingsError.
os.environ["ALLOWED_ORIGINS"] = "*"
os.environ.setdefault("FREE_DAILY_QUOTA", "100")

from fastapi.testclient import TestClient  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.main import app  # noqa: E402

settings = get_settings()
assert settings.cors_origins() == ["*"], settings.cors_origins()

client = TestClient(app)

health = client.get("/api/v1/health")
assert health.status_code == 200, health.text
payload = health.json()
assert payload["status"] == "ok", payload
assert payload["version"], payload

info = client.get("/api/v1/info")
assert info.status_code == 200, info.text

# A comma separated list must still work (production setup with a fixed origin).
os.environ["ALLOWED_ORIGINS"] = "https://a.example, https://b.example"
get_settings.cache_clear()
assert get_settings().cors_origins() == ["https://a.example", "https://b.example"]

print("backend smoke test OK — health", payload["status"], "v" + payload["version"])
