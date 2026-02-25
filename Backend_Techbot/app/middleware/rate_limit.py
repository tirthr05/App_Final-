import time
from collections import defaultdict, deque
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Simple in-memory rate limiter per IP + path.
    """
    def __init__(self, app, default_limit: int = 120, window_seconds: int = 60, path_limits=None):
        super().__init__(app)
        self.default_limit = default_limit
        self.window_seconds = window_seconds
        self.path_limits = path_limits or {}
        self.hits = defaultdict(deque)

    def _limit_for_path(self, path: str) -> int:
        for pfx, lim in self.path_limits.items():
            if path.startswith(pfx):
                return lim
        return self.default_limit

    async def dispatch(self, request: Request, call_next):
        ip = request.client.host if request.client else "unknown"
        path = request.url.path
        key = f"{ip}:{path}"

        now = time.time()
        window = self.window_seconds
        limit = self._limit_for_path(path)

        dq = self.hits[key]
        while dq and dq[0] < now - window:
            dq.popleft()

        if len(dq) >= limit:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded", "limit": limit, "window_seconds": window},
            )

        dq.append(now)
        return await call_next(request)