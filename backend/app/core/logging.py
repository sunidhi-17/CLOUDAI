"""Structured logging configuration for Cloud Sentinel AI."""

import sys
import logging
import structlog
from typing import Any, Dict
from app.core.config import settings


def configure_logging() -> None:
    """Configure structured JSON logging with correlation IDs."""
    
    # Configure standard library logging
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    )
    
    # Configure structlog
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.StackInfoRenderer(),
            structlog.dev.set_exc_info,
            structlog.processors.TimeStamper(fmt="ISO", utc=True),
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(
            getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO)
        ),
        context_class=dict,
        logger_factory=structlog.PrintLoggerFactory(file=sys.stdout),
        cache_logger_on_first_use=True,
    )
    
    # Set specific loggers to appropriate levels
    logging.getLogger("uvicorn").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)


def get_logger(name: str) -> structlog.BoundLogger:
    """Get a structured logger instance."""
    return structlog.get_logger(name)


class LoggingMiddleware:
    """ASGI middleware for request/response logging with correlation IDs."""
    
    def __init__(self, app):
        self.app = app
        self.logger = get_logger("http")
    
    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        
        import time
        import uuid
        from starlette.requests import Request
        from starlette.responses import Response
        
        # ASGI headers are a list of (name, value) tuples - both are bytes
        headers = {k.decode() if isinstance(k, bytes) else k: v.decode() if isinstance(v, bytes) else v 
                   for k, v in scope.get("headers", [])}
        request_id = headers.get("x-request-id", uuid.uuid4().hex[:8])
        structlog.contextvars.clear_contextvars()
        structlog.contextvars.bind_contextvars(request_id=request_id)
        
        request = Request(scope, receive)
        start_time = time.perf_counter()
        
        # Log request
        self.logger.info(
            "request_started",
            method=request.method,
            path=request.url.path,
            query_params=dict(request.query_params),
            client=request.client.host if request.client else None,
        )
        
        # Capture response
        response_data = {"status_code": 500}
        
        async def send_wrapper(message):
            if message["type"] == "http.response.start":
                response_data["status_code"] = message["status"]
            await send(message)
        
        try:
            await self.app(scope, receive, send_wrapper)
        except Exception as e:
            response_data["status_code"] = 500
            raise
        finally:
            duration_ms = (time.perf_counter() - start_time) * 1000
            self.logger.info(
                "request_completed",
                method=request.method,
                path=request.url.path,
                status_code=response_data["status_code"],
                duration_ms=round(duration_ms, 2),
            )


def log_scan_event(event: str, scan_id: str, **kwargs) -> None:
    """Log scan-related events."""
    logger = get_logger("scan")
    logger.info(event, scan_id=scan_id, **kwargs)


def log_ai_event(event: str, finding_id: str, **kwargs) -> None:
    """Log AI investigation/remediation events."""
    logger = get_logger("ai")
    logger.info(event, finding_id=finding_id, **kwargs)


def log_validation_event(event: str, remediation_id: str, **kwargs) -> None:
    """Log 4-gate validation events."""
    logger = get_logger("validation")
    logger.info(event, remediation_id=remediation_id, **kwargs)


def log_audit_event(event: str, remediation_id: str, actor: str, **kwargs) -> None:
    """Log audit/governance events."""
    logger = get_logger("audit")
    logger.info(event, remediation_id=remediation_id, actor=actor, **kwargs)