"""Authentication and authorization for Cloud Sentinel AI."""

from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pydantic import BaseModel
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger("auth")

# OAuth2 scheme for token extraction
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/token", auto_error=False)


class TokenData(BaseModel):
    """Decoded JWT token data."""
    sub: str  # user email
    role: str  # user role (admin, approver, viewer)
    exp: datetime
    iat: datetime
    scopes: list[str] = []


class User(BaseModel):
    """User model."""
    email: str
    role: str
    is_active: bool = True


# Role permissions mapping
ROLE_PERMISSIONS = {
    "admin": ["scan:create", "scan:read", "investigate", "remediate", "approve", "reject", "audit:read"],
    "approver": ["scan:read", "investigate:read", "remediate:read", "approve", "reject", "audit:read"],
    "viewer": ["scan:read", "investigate:read", "remediate:read", "audit:read"],
    "operator": ["scan:create", "scan:read", "investigate", "remediate", "audit:read"],
}


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire, "iat": now})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> TokenData:
    """Decode and validate JWT token."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return TokenData(**payload)
    except JWTError as e:
        logger.warning("token_decode_failed", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(token: Optional[str] = Depends(oauth2_scheme)) -> User:
    """Get current authenticated user from token."""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token_data = decode_token(token)
    
    # Check token expiration (both are timezone-aware)
    if token_data.exp < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return User(email=token_data.sub, role=token_data.role)


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """Get current active user."""
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user",
        )
    return current_user


def require_permission(permission: str):
    """Dependency factory for permission-based access control."""
    async def permission_checker(current_user: User = Depends(get_current_active_user)) -> User:
        user_permissions = ROLE_PERMISSIONS.get(current_user.role, [])
        if permission not in user_permissions and "admin" not in current_user.role:
            logger.warning(
                "permission_denied",
                user=current_user.email,
                role=current_user.role,
                required_permission=permission,
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied: {permission} required",
            )
        return current_user
    return permission_checker


# Pre-defined permission dependencies
require_scan_create = require_permission("scan:create")
require_scan_read = require_permission("scan:read")
require_investigate = require_permission("investigate")
require_remediate = require_permission("remediate")
require_approve = require_permission("approve")
require_reject = require_permission("reject")
require_audit_read = require_permission("audit:read")


def create_demo_tokens() -> Dict[str, str]:
    """Create demo tokens for testing (remove in production)."""
    return {
        "admin": create_access_token({"sub": "admin@cloudsentinel.local", "role": "admin", "scopes": ROLE_PERMISSIONS["admin"]}),
        "approver": create_access_token({"sub": "approver@cloudsentinel.local", "role": "approver", "scopes": ROLE_PERMISSIONS["approver"]}),
        "viewer": create_access_token({"sub": "viewer@cloudsentinel.local", "role": "viewer", "scopes": ROLE_PERMISSIONS["viewer"]}),
        "operator": create_access_token({"sub": "operator@cloudsentinel.local", "role": "operator", "scopes": ROLE_PERMISSIONS["operator"]}),
    }