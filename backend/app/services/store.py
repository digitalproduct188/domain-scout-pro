"""Thread-safe in-memory watchlist, usage counters and feedback storage.

The data is process-local by design (local-first clients mirror it); swapping
this module for Redis/SQL later only requires replacing these methods.
"""

from __future__ import annotations

import hashlib
import threading
from collections import Counter
from datetime import datetime, timezone
from typing import Any

from .domain_scout import normalize_domain

# Upper bound per watchlist owner so an unauthenticated-ish client cannot grow
# the in-memory store without limit.
MAX_WATCH_ITEMS = 200


class Store:
    """Small in-memory store guarded by a re-entrant lock."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._watchlist: dict[tuple[str, str], dict[str, Any]] = {}
        self._feedback: list[dict[str, Any]] = []
        self._total_checks = 0
        self._available_found = 0
        self._score_sum = 0
        self._tld_counts: Counter[str] = Counter()

    # ------------------------------------------------------------------ #
    # Watchlist (namespaced per API key so entries are never shared)
    # ------------------------------------------------------------------ #
    @staticmethod
    def _owner(owner: str) -> str:
        """Hash the caller key: the raw secret is never kept in memory."""
        key = (owner or "").strip()
        if not key:
            return ""
        return hashlib.sha256(key.encode("utf-8")).hexdigest()[:16]

    def add_watch(self, item: dict[str, Any], owner: str = "") -> dict[str, Any]:
        """Insert or replace a domain in that owner's watchlist."""
        normalized = normalize_domain(str(item.get("domain") or ""))
        stored = dict(item)
        stored["domain"] = normalized
        namespace = self._owner(owner)
        with self._lock:
            if (
                (namespace, normalized) not in self._watchlist
                and sum(1 for ns, _ in self._watchlist if ns == namespace)
                >= MAX_WATCH_ITEMS
            ):
                for key in list(self._watchlist):
                    if key[0] == namespace:
                        self._watchlist.pop(key, None)
                        break
            self._watchlist[(namespace, normalized)] = stored
        return dict(stored)

    def remove_watch(self, domain: str, owner: str = "") -> bool:
        """Remove a domain from that owner's watchlist; return whether it existed."""
        normalized = normalize_domain(str(domain or ""))
        with self._lock:
            return (
                self._watchlist.pop((self._owner(owner), normalized), None) is not None
            )

    def list_watch(self, owner: str = "") -> list[dict[str, Any]]:
        """Return a snapshot of one owner's watched domains."""
        namespace = self._owner(owner)
        with self._lock:
            return [
                dict(item)
                for (ns, _), item in self._watchlist.items()
                if ns == namespace
            ]

    # ------------------------------------------------------------------ #
    # Usage statistics
    # ------------------------------------------------------------------ #
    def record_check(self, result: dict[str, Any]) -> None:
        """Record one checked domain in the aggregate counters."""
        domain = str(result.get("domain") or "").lower()
        status = str(result.get("status") or "Unknown")
        try:
            score = int(result.get("flip_score") or 0)
        except (TypeError, ValueError):
            score = 0

        tlds_taken = result.get("tlds_taken") or []
        taken = [
            str(item).lstrip(".").lower()
            for item in tlds_taken
            if str(item).strip()
        ] if isinstance(tlds_taken, (list, tuple, set)) else []

        with self._lock:
            self._total_checks += 1
            if status == "Available":
                self._available_found += 1
            self._score_sum += score
            for tld in taken:
                self._tld_counts[tld] += 1
            if not taken and "." in domain:
                self._tld_counts[domain.rsplit(".", 1)[-1]] += 1

    def stats(self) -> dict[str, Any]:
        """Return the stats object expected by ``GET /api/v1/stats``."""
        with self._lock:
            average = (
                round(self._score_sum / self._total_checks)
                if self._total_checks
                else 0
            )
            top = [
                {"tld": tld, "count": count}
                for tld, count in self._tld_counts.most_common(10)
            ]
            return {
                "total_checks": self._total_checks,
                "available_found": self._available_found,
                "avg_flip_score": average,
                "top_tlds": top,
            }

    # ------------------------------------------------------------------ #
    # Feedback
    # ------------------------------------------------------------------ #
    def add_feedback(self, message: str, email: str = "") -> dict[str, Any]:
        """Store feedback and return the stored record."""
        record = {
            "message": str(message or ""),
            "email": str(email or ""),
            "created_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        }
        with self._lock:
            self._feedback.append(record)
        return dict(record)

    def list_feedback(self) -> list[dict[str, Any]]:
        """Return all stored feedback (useful for local administration)."""
        with self._lock:
            return [dict(item) for item in self._feedback]

    def reset(self) -> None:
        """Clear all state — handy for tests."""
        with self._lock:
            self._watchlist.clear()
            self._feedback.clear()
            self._tld_counts.clear()
            self._total_checks = 0
            self._available_found = 0
            self._score_sum = 0


# Process-wide instance shared by routers.
store = Store()

__all__ = ["Store", "store"]
