from __future__ import annotations

from contextlib import contextmanager
from urllib.parse import quote_plus

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from app.core.settings import settings


def _build_server_target() -> str:
    host = settings.SQLSERVER_HOST
    instance = (settings.SQLSERVER_INSTANCE or "").strip()
    if instance:
        return f"{host}\\{instance}"
    if settings.SQLSERVER_PORT:
        return f"{host},{settings.SQLSERVER_PORT}"
    return host


_connection_parts = [
    f"DRIVER={{{settings.SQLSERVER_DRIVER}}}",
    f"SERVER={_build_server_target()}",
    f"DATABASE={settings.SQLSERVER_DATABASE}",
    f"Encrypt={'yes' if settings.SQLSERVER_ENCRYPT else 'no'}",
    f"TrustServerCertificate={'yes' if settings.SQLSERVER_TRUST_SERVER_CERTIFICATE else 'no'}",
]

if settings.SQLSERVER_TRUSTED_CONNECTION:
    _connection_parts.append("Trusted_Connection=yes")
else:
    if not settings.SQLSERVER_USERNAME or settings.SQLSERVER_PASSWORD is None:
        raise ValueError(
            "SQLSERVER_USERNAME and SQLSERVER_PASSWORD are required when SQLSERVER_TRUSTED_CONNECTION is false."
        )
    _connection_parts.extend([
        f"UID={settings.SQLSERVER_USERNAME}",
        f"PWD={settings.SQLSERVER_PASSWORD}",
    ])

_connection_str = ";".join(_connection_parts) + ";"

engine: Engine = create_engine(
    f"mssql+pyodbc:///?odbc_connect={quote_plus(_connection_str)}",
    pool_pre_ping=True,
)


@contextmanager
def get_conn():
    with engine.begin() as conn:
        yield conn


def fetch_all_dict(conn, sql: str, params: dict | None = None) -> list[dict]:
    rows = conn.execute(text(sql), params or {}).mappings().all()
    return [dict(r) for r in rows]


def execute_sql(conn, sql: str, params: dict | None = None) -> int:
    result = conn.execute(text(sql), params or {})
    return int(result.rowcount or 0)
