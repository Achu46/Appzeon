import threading
import time
from typing import Any, Callable, Dict, Tuple

_DEFAULT_TTL_SECONDS = 15.0
_cache: Dict[str, Tuple[float, Any]] = {}
_lock = threading.Lock()


def make_cache_key(prefix: str, user_id: int, scope_role: str, **params: Any) -> str:
    """Build a deterministic cache key scoped to user, role, and query params."""
    ordered = "&".join(f"{k}={params[k]}" for k in sorted(params.keys()))
    return f"{prefix}:u={user_id}:r={scope_role}:{ordered}"


def get_or_set_cached(
    key: str,
    loader: Callable[[], Any],
    ttl_seconds: float = _DEFAULT_TTL_SECONDS,
) -> Any:
    """Return cached value if fresh, otherwise compute via loader and store."""
    now = time.monotonic()
    with _lock:
        entry = _cache.get(key)
        if entry and entry[0] > now:
            return entry[1]

    value = loader()
    with _lock:
        _cache[key] = (time.monotonic() + ttl_seconds, value)
    return value


def invalidate_read_cache() -> None:
    """Clear all cached read responses after any state-mutating request."""
    with _lock:
        _cache.clear()
