"""Custom exception classes for Cloud Sentinel AI."""

from typing import Any, Dict, Optional
from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import structlog

logger = structlog.get_logger(__name__)


class ErrorDetail(BaseModel):
    """RFC 7807 Problem Details error format."""
    type: str = "about:blank"
    title: str
    status: int
    detail: str
    instance: Optional[str] = None
    extra: Optional[Dict[str, Any]] = None


class CloudSentinelException(Exception):
    """Base exception for Cloud Sentinel AI."""
    
    def __init__(
        self,
        message: str,
        status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR,
        error_type: str = "internal_error",
        extra: Optional[Dict[str, Any]] = None,
    ):
        self.message = message
        self.status_code = status_code
        self.error_type = error_type
        self.extra = extra or {}
        super().__init__(message)


class ValidationError(CloudSentinelException):
    """Request validation error."""
    def __init__(self, message: str, extra: Optional[Dict[str, Any]] = None):
        super().__init__(message, status.HTTP_422_UNPROCESSABLE_ENTITY, "validation_error", extra)


class NotFoundError(CloudSentinelException):
    """Resource not found error."""
    def __init__(self, resource: str, identifier: str):
        super().__init__(
            f"{resource} not found: {identifier}",
            status.HTTP_404_NOT_FOUND,
            "not_found",
            {"resource": resource, "identifier": identifier}
        )


class ConflictError(CloudSentinelException):
    """Resource conflict error."""
    def __init__(self, message: str, extra: Optional[Dict[str, Any]] = None):
        super().__init__(message, status.HTTP_409_CONFLICT, "conflict", extra)


class AuthenticationError(CloudSentinelException):
    """Authentication error."""
    def __init__(self, message: str = "Authentication required"):
        super().__init__(message, status.HTTP_401_UNAUTHORIZED, "authentication_error")


class AuthorizationError(CloudSentinelException):
    """Authorization/permission error."""
    def __init__(self, message: str = "Insufficient permissions"):
        super().__init__(message, status.HTTP_403_FORBIDDEN, "authorization_error")


class ScannerError(CloudSentinelException):
    """Scanner execution error."""
    def __init__(self, message: str, extra: Optional[Dict[str, Any]] = None):
        super().__init__(message, status.HTTP_500_INTERNAL_SERVER_ERROR, "scanner_error", extra)


class TerraformError(CloudSentinelException):
    """Terraform execution error."""
    def __init__(self, message: str, extra: Optional[Dict[str, Any]] = None):
        super().__init__(message, status.HTTP_500_INTERNAL_SERVER_ERROR, "terraform_error", extra)


class AIServiceError(CloudSentinelException):
    """AI service error (Gemini, LangGraph)."""
    def __init__(self, message: str, extra: Optional[Dict[str, Any]] = None):
        super().__init__(message, status.HTTP_503_SERVICE_UNAVAILABLE, "ai_service_error", extra)


class PolicyViolationError(CloudSentinelException):
    """OPA policy violation error."""
    def __init__(self, violations: list, extra: Optional[Dict[str, Any]] = None):
        msg = f"Policy validation failed: {len(violations)} violation(s)"
        super().__init__(msg, status.HTTP_422_UNPROCESSABLE_ENTITY, "policy_violation", {"violations": violations, **(extra or {})})


class DestructiveChangeError(CloudSentinelException):
    """Stateful anti-destruction guardrail triggered."""
    def __init__(self, message: str, extra: Optional[Dict[str, Any]] = None):
        super().__init__(message, status.HTTP_409_CONFLICT, "destructive_change_blocked", extra)


# Exception handlers
async def cloudsentinel_exception_handler(request: Request, exc: CloudSentinelException) -> JSONResponse:
    """Handle CloudSentinelException with RFC 7807 format."""
    logger.error(
        "application_error",
        error_type=exc.error_type,
        message=exc.message,
        status_code=exc.status_code,
        path=str(request.url),
        extra=exc.extra,
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorDetail(
            type=f"https://cloudsentinel.ai/errors/{exc.error_type}",
            title=exc.error_type.replace("_", " ").title(),
            status=exc.status_code,
            detail=exc.message,
            instance=str(request.url),
            extra=exc.extra,
        ).model_dump(exclude_none=True),
    )


async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """Handle FastAPI HTTPException with RFC 7807 format."""
    logger.warning(
        "http_exception",
        status_code=exc.status_code,
        detail=exc.detail,
        path=str(request.url),
    )
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorDetail(
            type="https://cloudsentinel.ai/errors/http_error",
            title="HTTP Error",
            status=exc.status_code,
            detail=str(exc.detail),
            instance=str(request.url),
        ).model_dump(exclude_none=True),
    )


async def validation_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle Pydantic validation errors."""
    logger.warning(
        "validation_error",
        error=str(exc),
        path=str(request.url),
    )
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=ErrorDetail(
            type="https://cloudsentinel.ai/errors/validation_error",
            title="Validation Error",
            status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Request validation failed",
            instance=str(request.url),
            extra={"errors": str(exc)},
        ).model_dump(exclude_none=True),
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle unexpected exceptions."""
    logger.exception(
        "unhandled_exception",
        error_type=type(exc).__name__,
        message=str(exc),
        path=str(request.url),
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=ErrorDetail(
            type="https://cloudsentinel.ai/errors/internal_error",
            title="Internal Server Error",
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred",
            instance=str(request.url),
        ).model_dump(exclude_none=True),
    )


def register_exception_handlers(app):
    """Register all exception handlers with FastAPI app."""
    from app.core.exceptions import (
        CloudSentinelException,
        ValidationError,
        NotFoundError,
        ConflictError,
        AuthenticationError,
        AuthorizationError,
        ScannerError,
        TerraformError,
        AIServiceError,
        PolicyViolationError,
        DestructiveChangeError,
    )
    
    app.add_exception_handler(CloudSentinelException, cloudsentinel_exception_handler)
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(ValueError, validation_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)
    
    # Export exception classes for use in other modules
    return {
        "CloudSentinelException": CloudSentinelException,
        "ValidationError": ValidationError,
        "NotFoundError": NotFoundError,
        "ConflictError": ConflictError,
        "AuthenticationError": AuthenticationError,
        "AuthorizationError": AuthorizationError,
        "ScannerError": ScannerError,
        "TerraformError": TerraformError,
        "AIServiceError": AIServiceError,
        "PolicyViolationError": PolicyViolationError,
        "DestructiveChangeError": DestructiveChangeError,
    }