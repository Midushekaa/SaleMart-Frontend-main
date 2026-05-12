from fastapi import APIRouter, Depends
from fastapi.security import HTTPAuthorizationCredentials

from app.db import get_conn
from app.services.auth import bearer_scheme, get_current_user_from_credentials
from app.services.bootstrap import load_bootstrap

router = APIRouter(prefix="/api", tags=["bootstrap"])


@router.get("/bootstrap")
def get_bootstrap(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)

    with get_conn() as conn:
        return load_bootstrap(
            conn,
            role=current_user["role"],
            username=current_user["username"],
            user_id=current_user["userId"],
        )
