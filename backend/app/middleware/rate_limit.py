"""
rate_limit.py — In-memory sliding window rate limiter per IP + path.
"""
import time
import threading
from collections import defaultdict, deque
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(
        self,
        app,
        default_limit: int = 120,
        window_seconds: int = 60,
        path_limits: dict = None,
        cleanup_interval_seconds: int = 300,
    ):
        super().__init__(app)
        self.default_limit = default_limit
        self.window_seconds = window_seconds
        self.path_limits = path_limits or {}
        self.hits: dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()
        self._cleanup_interval = cleanup_interval_seconds
        self._start_cleanup_thread()

    def _start_cleanup_thread(self):
        def _cleanup():
            while True:
                time.sleep(self._cleanup_interval)
                self._prune_stale_keys()

        t = threading.Thread(target=_cleanup, daemon=True)
        t.start()

    def _prune_stale_keys(self):
        now = time.time()
        cutoff = now - self.window_seconds
        with self._lock:
            stale = [k for k, dq in self.hits.items() if not dq or dq[-1] < cutoff]
            for key in stale:
                del self.hits[key]

    def _limit_for_path(self, path: str) -> int:
        for prefix, limit in self.path_limits.items():
            if path.startswith(prefix):
                return limit
        return self.default_limit

    async def dispatch(self, request: Request, call_next):
        ip = request.client.host if request.client else "unknown"
        path = request.url.path
        key = f"{ip}:{path}"
        now = time.time()
        cutoff = now - self.window_seconds
        limit = self._limit_for_path(path)

        with self._lock:
            dq = self.hits[key]
            while dq and dq[0] < cutoff:
                dq.popleft()

            if len(dq) >= limit:
                retry_after = int(dq[0] + self.window_seconds - now) + 1
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Rate limit exceeded",
                        "limit": limit,
                        "window_seconds": self.window_seconds,
                        "retry_after": retry_after,
                    },
                    headers={"Retry-After": str(retry_after)},
                )

            dq.append(now)

        return await call_next(request)
