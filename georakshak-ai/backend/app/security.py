"""FastAPI API Key authentication dependency."""

import secrets
from fastapi import HTTPException, Security, status
from fastapi.security import APIKeyHeader

from .config import get_settings

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(api_key: str | None = Security(api_key_header)) -> str:
    """Validate the X-API-Key header against configured backend API key."""
    settings = get_settings()
    if not settings.enable_api_key_auth:
        return "auth-disabled"

    if not api_key or not secrets.compare_digest(api_key, settings.api_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-API-Key header.",
            headers={"WWW-Authenticate": "ApiKey"},
        )
    return api_key
