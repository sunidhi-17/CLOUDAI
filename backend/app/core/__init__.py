"""Core package exports."""

from app.core.config import settings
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
from app.core.auth import (
    create_access_token,
    decode_token,
    get_current_user,
    get_current_active_user,
    require_permission,
    User,
    TokenData,
)
from app.core.logging import (
    configure_logging,
    get_logger,
    log_scan_event,
    log_ai_event,
    log_validation_event,
    log_audit_event,
)

__all__ = [
    "settings",
    # Exceptions
    "CloudSentinelException",
    "ValidationError",
    "NotFoundError",
    "ConflictError",
    "AuthenticationError",
    "AuthorizationError",
    "ScannerError",
    "TerraformError",
    "AIServiceError",
    "PolicyViolationError",
    "DestructiveChangeError",
    # Auth
    "create_access_token",
    "decode_token",
    "get_current_user",
    "get_current_active_user",
    "require_permission",
    "User",
    "TokenData",
    # Logging
    "configure_logging",
    "get_logger",
    "log_scan_event",
    "log_ai_event",
    "log_validation_event",
    "log_audit_event",
]