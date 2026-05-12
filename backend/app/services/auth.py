from __future__ import annotations

import hashlib
import random
import smtplib
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from threading import Lock
from typing import Any

import jwt
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import ExpiredSignatureError, InvalidTokenError
from sqlalchemy import text

from app.core.settings import settings


class AuthError(Exception):
    pass


class AuthValidationError(AuthError):
    pass


class AuthUnauthorizedError(AuthError):
    pass


bearer_scheme = HTTPBearer(auto_error=False)

_reset_lock = Lock()
_reset_codes: dict[str, dict[str, Any]] = {}


def _row_to_public_user(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "userId": str(row["userId"]),
        "username": row["username"],
        "email": row["email"],
        "displayName": row["displayName"],
        "role": row["role"],
        "status": row["status"],
    }


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def _generate_reset_code() -> str:
    return f"{random.randint(0, 999999):06d}"


def _send_password_reset_email(to_email: str, code: str) -> None:
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        raise AuthError("Email service is not configured. Please set SMTP settings in backend .env")

    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    expires_minutes = settings.RESET_CODE_EXPIRES_MINUTES

    msg = EmailMessage()
    msg["Subject"] = "ISDN Password Reset Code"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
    msg["To"] = to_email
    msg.set_content(
        "\n".join(
            [
                "You requested a password reset for your ISDN account.",
                "",
                f"Your reset code is: {code}",
                f"This code expires in {expires_minutes} minutes.",
                "",
                "If you did not request this, please ignore this email.",
            ]
        )
    )

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception as exc:
        raise AuthError("Unable to send reset email. Check SMTP settings and credentials") from exc


def send_account_approval_email(to_email: str, display_name: str) -> None:
    """Send email notification when admin approves an account. Non-fatal if SMTP is unconfigured."""
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        return
    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    msg = EmailMessage()
    msg["Subject"] = "ISDN Account Approved"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
    msg["To"] = to_email
    msg.set_content(
        "\n".join([
            f"Hello {display_name},",
            "",
            "Great news! Your ISDN account has been approved by an administrator.",
            "You can now log in to the platform using the email and password you registered with.",
            "",
            "Welcome aboard!",
        ])
    )
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception:
        pass  # Non-fatal


def send_account_rejection_email(to_email: str, display_name: str, reason: str = "") -> None:
    """Send email notification when admin rejects an account. Non-fatal if SMTP is unconfigured."""
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        return
    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    msg = EmailMessage()
    msg["Subject"] = "ISDN Account Registration Update"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
    msg["To"] = to_email
    body_parts = [
        f"Hello {display_name},",
        "",
        "Your ISDN account registration has been reviewed and unfortunately was not approved.",
    ]
    if reason and reason.strip():
        body_parts += ["", f"Reason: {reason.strip()}"]
    body_parts += ["", "If you have questions, please contact your administrator."]
    msg.set_content("\n".join(body_parts))
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception:
        pass  # Non-fatal


def send_admin_password_reset_email(to_email: str, display_name: str, temp_password: str) -> None:
    """Send temporary password email when admin resets a user's password. Non-fatal if SMTP is unconfigured."""
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        return
    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    msg = EmailMessage()
    msg["Subject"] = "ISDN Password Reset by Administrator"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
    msg["To"] = to_email
    msg.set_content(
        "\n".join([
            f"Hello {display_name},",
            "",
            "An administrator has reset your ISDN account password.",
            "",
            f"Your temporary password is: {temp_password}",
            "",
            "Please log in and change your password immediately.",
        ])
    )
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception:
        pass  # Non-fatal


def send_account_disabled_email(to_email: str, display_name: str) -> None:
    """Send email notification when admin disables an account. Non-fatal if SMTP is unconfigured."""
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        return
    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    msg = EmailMessage()
    msg["Subject"] = "ISDN Account Disabled"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
    msg["To"] = to_email
    msg.set_content(
        "\n".join([
            f"Hello {display_name},",
            "",
            "Your ISDN account has been disabled by an administrator.",
            "If you believe this is a mistake, please contact support or your administrator.",
        ])
    )
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception:
        pass  # Non-fatal


def send_account_enabled_email(to_email: str, display_name: str) -> None:
    """Send email notification when admin enables an account. Non-fatal if SMTP is unconfigured."""
    if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        return
    from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    msg = EmailMessage()
    msg["Subject"] = "ISDN Account Enabled"
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{from_email}>"
    msg["To"] = to_email
    msg.set_content(
        "\n".join([
            f"Hello {display_name},",
            "",
            "Your ISDN account has been enabled by an administrator.",
            "You can now log in and continue using the platform.",
        ])
    )
    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(msg)
    except Exception:
        pass  # Non-fatal


def _store_reset_code(email: str, code: str) -> None:
    expires_at = datetime.now(UTC) + timedelta(minutes=settings.RESET_CODE_EXPIRES_MINUTES)
    with _reset_lock:
        _reset_codes[email] = {
            "code": code,
            "expiresAt": expires_at,
        }


def _verify_reset_code(email: str, code: str) -> bool:
    now = datetime.now(UTC)
    with _reset_lock:
        payload = _reset_codes.get(email)
        if not payload:
            return False
        if now > payload["expiresAt"]:
            _reset_codes.pop(email, None)
            return False
        return str(payload["code"]) == str(code)


def request_password_reset(conn, email: str) -> dict[str, Any]:
    normalized_email = (email or "").strip().lower()
    if not normalized_email:
        raise AuthValidationError("Email is required")

    user_row = conn.execute(
        text(
            """
            SELECT TOP 1 user_id AS userId
            FROM dbo.users
            WHERE LOWER(email) = :email;
            """
        ),
        {"email": normalized_email},
    ).mappings().first()

    # Do not disclose whether account exists.
    if not user_row:
        return {"message": "If the email exists, a reset code has been sent."}

    code = _generate_reset_code()
    _store_reset_code(normalized_email, code)
    _send_password_reset_email(normalized_email, code)

    return {"message": "If the email exists, a reset code has been sent."}


def verify_password_reset_code(email: str, code: str) -> dict[str, Any]:
    normalized_email = (email or "").strip().lower()
    normalized_code = (code or "").strip()

    if not normalized_email or not normalized_code:
        raise AuthValidationError("Email and code are required")

    if not _verify_reset_code(normalized_email, normalized_code):
        raise AuthUnauthorizedError("Invalid or expired reset code")

    return {"message": "Code verified"}


def reset_password_with_code(conn, email: str, code: str, new_password: str) -> dict[str, Any]:
    normalized_email = (email or "").strip().lower()
    normalized_code = (code or "").strip()
    password = new_password or ""

    if not normalized_email or not normalized_code or not password:
        raise AuthValidationError("Email, code, and new password are required")
    if len(password) < 6:
        raise AuthValidationError("Password must be at least 6 characters")

    if not _verify_reset_code(normalized_email, normalized_code):
        raise AuthUnauthorizedError("Invalid or expired reset code")

    user_row = conn.execute(
        text(
            """
            SELECT TOP 1 user_id AS userId
            FROM dbo.users
            WHERE LOWER(email) = :email;
            """
        ),
        {"email": normalized_email},
    ).mappings().first()

    # Keep generic response for unknown users.
    if not user_row:
        return {"message": "Password reset successful"}

    conn.execute(
        text(
            """
            UPDATE dbo.users
            SET password_hash = :password_hash
            WHERE user_id = :user_id;
            """
        ),
        {
            "password_hash": _hash_password(password),
            "user_id": user_row["userId"],
        },
    )

    with _reset_lock:
        _reset_codes.pop(normalized_email, None)

    return {"message": "Password reset successful"}


def create_jwt_token(payload: dict[str, Any], expires_at: datetime) -> str:
    jwt_payload = {
        **payload,
        "exp": expires_at,
    }
    return jwt.encode(jwt_payload, settings.APP_SECRET_KEY, algorithm=settings.AUTH_TOKEN_ALGORITHM)


def decode_jwt_token(token: str) -> dict[str, Any]:
    return jwt.decode(
        token,
        settings.APP_SECRET_KEY,
        algorithms=[settings.AUTH_TOKEN_ALGORITHM],
    )


def get_current_user_from_credentials(
    credentials: HTTPAuthorizationCredentials | None,
) -> dict[str, Any]:
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Missing bearer token")

    try:
        payload = decode_jwt_token(credentials.credentials)
    except ExpiredSignatureError as exc:
        raise HTTPException(status_code=401, detail="Token expired") from exc
    except InvalidTokenError as exc:
        raise HTTPException(status_code=401, detail="Invalid token") from exc

    username = payload.get("username")
    role = payload.get("role")
    user_id = payload.get("sub")
    if not username or not role or not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    return {
        "userId": str(user_id),
        "username": str(username),
        "role": str(role),
    }


def _get_role_id(conn, role_code: str) -> int:
    role_row = conn.execute(
        text(
            """
            SELECT role_id AS roleId
            FROM dbo.roles
            WHERE role_code = :role_code;
            """
        ),
        {"role_code": role_code},
    ).mappings().first()
    if not role_row:
        raise AuthValidationError("Invalid role")
    return int(role_row["roleId"])


def _admin_user_exists(conn) -> bool:
    admin_row = conn.execute(
        text(
            """
            SELECT TOP 1 u.user_id AS userId
            FROM dbo.users u
            INNER JOIN dbo.roles r ON r.role_id = u.role_id
            WHERE r.role_code = 'admin';
            """
        )
    ).mappings().first()
    return bool(admin_row)


def authenticate_user(conn, email: str, password: str) -> dict[str, Any]:
    email = (email or "").strip().lower()
    password = password or ""

    if not email or not password:
        raise AuthValidationError("Email and password are required")

    user_row = conn.execute(
        text(
            """
            SELECT TOP 1
                u.user_id AS userId,
                u.username,
                u.email,
                u.display_name AS displayName,
                r.role_code AS role,
                u.account_status AS status,
                u.password_hash AS passwordHash
            FROM dbo.users u
            INNER JOIN dbo.roles r ON r.role_id = u.role_id
            WHERE LOWER(u.email) = :email;
            """
        ),
        {"email": email},
    ).mappings().first()

    if not user_row:
        raise AuthUnauthorizedError("Invalid credentials")

    status = str(user_row["status"]).lower()
    if status == "pending":
        raise AuthUnauthorizedError(
            "Your account is pending administrator approval. You will receive an email when approved."
        )
    if status not in {"active"}:
        raise AuthUnauthorizedError("Account is not active. Please contact your administrator.")

    incoming_hash = _hash_password(password)
    db_hash = user_row.get("passwordHash")

    if db_hash and incoming_hash != str(db_hash).lower():
        raise AuthUnauthorizedError("Invalid credentials")

    if not db_hash:
        conn.execute(
            text(
                """
                UPDATE dbo.users
                SET password_hash = :password_hash
                WHERE user_id = :user_id;
                """
            ),
            {"password_hash": incoming_hash, "user_id": user_row["userId"]},
        )

    now = datetime.now(UTC)
    expires = now + timedelta(hours=settings.AUTH_TOKEN_EXPIRES_HOURS)
    token_payload = {
        "sub": str(user_row["userId"]),
        "username": user_row["username"],
        "role": user_row["role"],
        "iat": int(now.timestamp()),
    }

    return {
        "token": create_jwt_token(token_payload, expires),
        "expiresAt": expires.isoformat(),
        "user": _row_to_public_user(dict(user_row)),
    }


def register_user(
    conn,
    *,
    first_name: str,
    last_name: str,
    email: str,
    phone: str,
    username: str,
    password: str,
    role: str,
    creator_role: str | None = None,
) -> dict[str, Any]:
    first_name = (first_name or "").strip()
    last_name = (last_name or "").strip()
    email = (email or "").strip().lower()
    phone = (phone or "").strip()
    username = (username or "").strip()
    password = password or ""
    role = (role or "").strip().lower()

    if not all([first_name, last_name, email, phone, username, password, role]):
        raise AuthValidationError("All fields are required")

    # Public registration is customer-only; staff accounts are created by admin.
    if creator_role is None:
        if role != "customer":
            raise AuthValidationError("Public registration is only available for customers")
    else:
        if creator_role != "admin":
            raise AuthUnauthorizedError("Only admin can create staff accounts")
        if role in {"customer", "admin"}:
            raise AuthValidationError("Admin can create only non-customer, non-admin roles")

    if role == "admin" and _admin_user_exists(conn):
        raise AuthValidationError("System supports only one admin account")

    email_exists = conn.execute(
        text("SELECT TOP 1 user_id FROM dbo.users WHERE LOWER(email) = :email;"),
        {"email": email},
    ).mappings().first()
    if email_exists:
        raise AuthValidationError("An account with this email address already exists")

    username_exists = conn.execute(
        text("SELECT TOP 1 user_id FROM dbo.users WHERE LOWER(username) = :username;"),
        {"username": username.lower()},
    ).mappings().first()
    if username_exists:
        raise AuthValidationError("This username is already taken")

    role_id = _get_role_id(conn, role)
    display_name = f"{first_name} {last_name}".strip()

    created_row = conn.execute(
        text(
            """
            INSERT INTO dbo.users (
                role_id,
                username,
                email,
                first_name,
                last_name,
                password_hash,
                display_name,
                phone_number,
                account_status,
                created_at
            )
            OUTPUT INSERTED.user_id AS userId
            VALUES (
                :role_id,
                :username,
                :email,
                :first_name,
                :last_name,
                :password_hash,
                :display_name,
                :phone,
                :account_status,
                SYSUTCDATETIME()
            );
            """
        ),
        {
            "role_id": role_id,
            "username": username,
            "email": email,
            "first_name": first_name,
            "last_name": last_name,
            "password_hash": _hash_password(password),
            "display_name": display_name,
            "phone": phone,
            "account_status": "active" if creator_role == "admin" else "pending",
        },
    ).mappings().first()

    if not created_row:
        raise AuthError("Unable to create user")

    user_id = int(created_row["userId"])

    if role == "customer":
        conn.execute(
            text(
                """
                INSERT INTO dbo.customers (
                    user_id,
                    customer_code,
                    store_name,
                    location_text,
                    total_orders_count,
                    total_spent_amount
                )
                VALUES (
                    :user_id,
                    :customer_code,
                    :store_name,
                    :location_text,
                    0,
                    0
                );
                """
            ),
            {
                "user_id": user_id,
                "customer_code": f"CUST-{user_id:05d}",
                "store_name": f"{display_name} Store",
                "location_text": "Pending setup",
            },
        )

    return {
        "message": (
            "User account created successfully."
            if creator_role == "admin"
            else "Registration submitted. Your account is pending approval."
        ),
        "userId": str(user_id),
    }
