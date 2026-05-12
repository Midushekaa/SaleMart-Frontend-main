from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError

from app.db import get_conn
from app.services.auth import (
    AuthError,
    AuthUnauthorizedError,
    AuthValidationError,
    authenticate_user,
    bearer_scheme,
    get_current_user_from_credentials,
    request_password_reset,
    register_user,
    reset_password_with_code,
    verify_password_reset_code,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginPayload(BaseModel):
    email: str = Field(min_length=3)
    password: str = Field(min_length=4)


class RegisterPayload(BaseModel):
    firstName: str = Field(min_length=1)
    lastName: str = Field(min_length=1)
    email: str = Field(min_length=3)
    phone: str = Field(min_length=1)
    userName: str = Field(min_length=3)
    password: str = Field(min_length=4)
    role: str = Field(min_length=3)


class ForgotPasswordPayload(BaseModel):
    email: str = Field(min_length=3)


class VerifyResetCodePayload(BaseModel):
    email: str = Field(min_length=3)
    code: str = Field(min_length=4)


class ResetPasswordPayload(BaseModel):
    email: str = Field(min_length=3)
    code: str = Field(min_length=4)
    newPassword: str = Field(min_length=6)


@router.post("/login")
def post_login(payload: LoginPayload):
    try:
        with get_conn() as conn:
            return authenticate_user(conn, email=payload.email, password=payload.password)
    except AuthValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AuthUnauthorizedError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except AuthError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/register")
def post_register(payload: RegisterPayload):
    try:
        with get_conn() as conn:
            return register_user(
                conn,
                first_name=payload.firstName,
                last_name=payload.lastName,
                email=payload.email,
                phone=payload.phone,
                username=payload.userName,
                password=payload.password,
                role=payload.role,
                creator_role=None,
            )
    except AuthValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except IntegrityError as exc:
        raise HTTPException(status_code=400, detail="Registration data violates database constraints") from exc
    except AuthError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/admin/register")
def post_admin_register(
    payload: RegisterPayload,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    current_user = get_current_user_from_credentials(credentials)
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create staff accounts")

    try:
        with get_conn() as conn:
            return register_user(
                conn,
                first_name=payload.firstName,
                last_name=payload.lastName,
                email=payload.email,
                phone=payload.phone,
                username=payload.userName,
                password=payload.password,
                role=payload.role,
                creator_role="admin",
            )
    except AuthValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AuthUnauthorizedError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except IntegrityError as exc:
        raise HTTPException(status_code=400, detail="Registration data violates database constraints") from exc
    except AuthError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/forgot-password")
def post_forgot_password(payload: ForgotPasswordPayload):
    try:
        with get_conn() as conn:
            return request_password_reset(conn, email=payload.email)
    except AuthValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AuthError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/verify-reset-code")
def post_verify_reset_code(payload: VerifyResetCodePayload):
    try:
        return verify_password_reset_code(email=payload.email, code=payload.code)
    except AuthValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AuthUnauthorizedError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except AuthError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/reset-password")
def post_reset_password(payload: ResetPasswordPayload):
    try:
        with get_conn() as conn:
            return reset_password_with_code(
                conn,
                email=payload.email,
                code=payload.code,
                new_password=payload.newPassword,
            )
    except AuthValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except AuthUnauthorizedError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except AuthError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
