"""Thread-safe in-memory TTL cache used to make repeated lookups instant."""

from __future__ import annotations

import threading
import time
from typing import Any, Hashable


class TTLCache:
    """A small dependency-free cache with per-entry expiry and hit statistics."""

    def __init__(self, default_ttl: int = 3600) -> None:
        self._default_ttl = max(0, int(default_ttl))
        self._entries: dict[Hashable, tuple[float, Any]] = {}
        self._lock = threading.RLock()
        self._hits = 0
        self._misses = 0
        self._evictions = 0

    def get(self, key: Hashable, default: Any = None) -> Any:
        """Return the cached value, or *default* when missing/expired."""
        with self._lock:
            entry = self._entries.get(key)
            if entry is None:
                self._misses += 1
                return default
            expires_at, value = entry
            if expires_at >= time.monotonic():
                self._hits += 1
                return value
            # Lazy eviction of expired entries.
            self._entries.pop(key, None)
            self._evictions += 1
            self._misses += 1
            return default

    def set(self, key: Hashable, value: Any, ttl: int | None = None) -> None:
        """Store *value* under *key* for *ttl* seconds."""
        seconds = self._default_ttl if ttl is None else int(ttl)
        with self._lock:
            self._entries[key] = (time.monotonic() + max(0, seconds), value)

    def delete(self, key: Hashable) -> bool:
        """Remove one entry; return ``True`` if it existed."""
        with self._lock:
            return self._entries.pop(key, None) is not None

    def clear(self) -> None:
        """Drop every cached entry (statistics are preserved)."""
        with self._lock:
            self._entries.clear()

    def stats(self) -> dict[str, Any]:
        """Return cache statistics including size and hit rate."""
        with self._lock:
            total = self._hits + self._misses
            return {
                "hits": self._hits,
                "misses": self._misses,
                "evictions": self._evictions,
                "size": len(self._entries),
                "hit_rate": round(self._hits / total, 4) if total else 0.0,
                "default_ttl": self._default_ttl,
            }

    def __len__(self) -> int:
        with self._lock:
            return len(self._entries)


# Process-wide instance shared by the check/bulk endpoints.
cache = TTLCache()

__all__ = ["TTLCache", "cache"]
