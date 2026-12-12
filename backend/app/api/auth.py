"""Authentication API endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from app.core.auth import create_access_token, create_demo_tokens, get_current_active_user, User
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger("auth_api")

router = APIRouter(prefix="/auth", tags=["Authentication"])


class TokenRequest(BaseModel):
    """Token request model (for demo/testing only)."""
    email: EmailStr
    role: str = "viewer"  # admin, approver, viewer, operator


class TokenResponse(BaseModel):
    """Token response model."""
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    role: str


@router.post("/token", response_model=TokenResponse)
async def create_token(request: TokenRequest):
    """
    Create an access token for testing/demo purposes.
    
    In production, this would be replaced with proper OAuth2/OIDC flow.
    """
    # Validate role
    valid_roles = ["admin", "approver", "viewer", "operator"]
    if request.role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role. Must be one of: {', '.join(valid_roles)}",
        )
    
    # Create token
    access_token = create_access_token(
        data={"sub": request.email, "role": request.role},
    )
    
    logger.info("token_created", email=request.email, role=request.role)
    
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        role=request.role,
    )


@router.get("/demo-tokens")
async def get_demo_tokens():
    """
    Get pre-generated demo tokens for testing.
    
    WARNING: Only for development/testing. Remove in production!
    """
    if settings.SECRET_KEY == "dev-secret-key-change-in-production-min-32-chars":
        return create_demo_tokens()
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Demo tokens only available in development mode",
    )


@router.get("/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_active_user)):
    """Get current user information."""
    return current_user


@router.post("/refresh")
async def refresh_token(current_user: User = Depends(get_current_active_user)):
    """Refresh access token."""
    access_token = create_access_token(
        data={"sub": current_user.email, "role": current_user.role},
    )
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        role=current_user.role,
    )