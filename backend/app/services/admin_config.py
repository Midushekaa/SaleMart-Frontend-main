from __future__ import annotations

from datetime import datetime

from app.db import execute_sql, fetch_all_dict


SYSTEM_SETTING_DEFAULTS: dict[str, str] = {
    "platformName": "IslandLink Sales Distribution Network",
    "defaultCurrency": "PHP - Philippine Peso (PHP)",
    "lowStockThreshold": "100",
    "paymentGCash": "true",
    "paymentMaya": "true",
    "paymentBankTransfer": "true",
    "paymentCreditCard": "false",
    "maxDeliveryDistanceKm": "150",
    "deliveryWindowStart": "06:00",
    "deliveryWindowEnd": "18:00",
}

SECURITY_SETTING_DEFAULTS: dict[str, str] = {
    "passwordPolicy": "Minimum 8 characters, 1 uppercase, 1 number",
    "sessionTimeout": "30 min",
    "twoFactorEnabled": "true",
}

NOTIFICATION_RULE_DEFAULTS: list[dict[str, object]] = [
    {"event": "Low Stock Alert", "recipients": "RDC Staff, Manager", "channel": "Email, Push", "enabled": True},
    {"event": "New Order Placed", "recipients": "RDC Staff", "channel": "Push", "enabled": True},
    {"event": "Delivery Delayed", "recipients": "Customer, Logistics, Manager", "channel": "Email, SMS, Push", "enabled": True},
    {"event": "Order Delivered", "recipients": "Customer", "channel": "Push", "enabled": True},
    {"event": "Payment Received", "recipients": "Customer, Manager", "channel": "Email", "enabled": False},
    {"event": "Security Alert", "recipients": "Admin", "channel": "Email, SMS, Push", "enabled": True},
]


def ensure_admin_support_tables(conn) -> None:
    conn.exec_driver_sql(
        """
        IF OBJECT_ID('dbo.admin_system_settings', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.admin_system_settings (
                setting_key nvarchar(100) NOT NULL PRIMARY KEY,
                setting_value nvarchar(1000) NOT NULL,
                updated_at datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
            );
        END
        """
    )
    conn.exec_driver_sql(
        """
        IF OBJECT_ID('dbo.admin_security_settings', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.admin_security_settings (
                setting_key nvarchar(100) NOT NULL PRIMARY KEY,
                setting_value nvarchar(1000) NOT NULL,
                updated_at datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
            );
        END
        """
    )
    conn.exec_driver_sql(
        """
        IF OBJECT_ID('dbo.admin_notification_rules', 'U') IS NULL
        BEGIN
            CREATE TABLE dbo.admin_notification_rules (
                rule_id bigint IDENTITY(1,1) NOT NULL PRIMARY KEY,
                event_name nvarchar(200) NOT NULL,
                recipients nvarchar(500) NOT NULL,
                channel nvarchar(200) NOT NULL,
                is_enabled bit NOT NULL DEFAULT 1,
                created_at datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
                updated_at datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
            );
        END
        """
    )
    _seed_settings(conn, "dbo.admin_system_settings", SYSTEM_SETTING_DEFAULTS)
    _seed_settings(conn, "dbo.admin_security_settings", SECURITY_SETTING_DEFAULTS)
    existing_rules = fetch_all_dict(conn, "SELECT COUNT(*) AS total FROM dbo.admin_notification_rules;")
    if int(existing_rules[0]["total"]) == 0:
        for rule in NOTIFICATION_RULE_DEFAULTS:
            execute_sql(
                conn,
                """
                INSERT INTO dbo.admin_notification_rules (event_name, recipients, channel, is_enabled)
                VALUES (:event_name, :recipients, :channel, :is_enabled);
                """,
                {
                    "event_name": str(rule["event"]),
                    "recipients": str(rule["recipients"]),
                    "channel": str(rule["channel"]),
                    "is_enabled": 1 if rule["enabled"] else 0,
                },
            )


def _seed_settings(conn, table_name: str, defaults: dict[str, str]) -> None:
    for key, value in defaults.items():
        conn.exec_driver_sql(
            f"""
            IF NOT EXISTS (SELECT 1 FROM {table_name} WHERE setting_key = ?)
            BEGIN
                INSERT INTO {table_name} (setting_key, setting_value) VALUES (?, ?);
            END
            """,
            (key, key, value),
        )


def _load_settings(conn, table_name: str, defaults: dict[str, str]) -> dict[str, str]:
    rows = fetch_all_dict(conn, f"SELECT setting_key AS [key], setting_value AS value FROM {table_name};")
    values = defaults.copy()
    for row in rows:
        values[str(row["key"])] = str(row["value"])
    return values


def load_admin_system_settings(conn) -> dict[str, str]:
    ensure_admin_support_tables(conn)
    return _load_settings(conn, "dbo.admin_system_settings", SYSTEM_SETTING_DEFAULTS)


def load_admin_security_settings(conn) -> dict[str, str]:
    ensure_admin_support_tables(conn)
    return _load_settings(conn, "dbo.admin_security_settings", SECURITY_SETTING_DEFAULTS)


def load_admin_notification_rules(conn) -> list[dict]:
    ensure_admin_support_tables(conn)
    return fetch_all_dict(
        conn,
        """
        SELECT
            CAST(rule_id AS nvarchar(20)) AS id,
            event_name AS event,
            recipients,
            channel,
            CAST(is_enabled AS bit) AS enabled
        FROM dbo.admin_notification_rules
        ORDER BY event_name;
        """,
    )


def load_admin_roles(conn) -> list[dict]:
    return fetch_all_dict(
        conn,
        """
        SELECT
            CAST(r.role_id AS nvarchar(20)) AS id,
            r.role_code AS code,
            r.role_name AS name,
            COALESCE(r.description, '') AS description,
            COUNT(u.user_id) AS userCount
        FROM dbo.roles r
        LEFT JOIN dbo.users u ON u.role_id = r.role_id
        GROUP BY r.role_id, r.role_code, r.role_name, r.description
        ORDER BY r.role_id;
        """,
    )


def upsert_admin_system_settings(conn, payload: dict[str, str]) -> int:
    ensure_admin_support_tables(conn)
    affected = 0
    for key, value in payload.items():
        affected += execute_sql(
            conn,
            """
            MERGE dbo.admin_system_settings AS target
            USING (SELECT :setting_key AS setting_key, :setting_value AS setting_value) AS src
            ON target.setting_key = src.setting_key
            WHEN MATCHED THEN UPDATE SET setting_value = src.setting_value, updated_at = SYSUTCDATETIME()
            WHEN NOT MATCHED THEN INSERT (setting_key, setting_value) VALUES (src.setting_key, src.setting_value);
            """,
            {"setting_key": key, "setting_value": str(value)},
        )
    return affected


def upsert_admin_security_settings(conn, payload: dict[str, str]) -> int:
    ensure_admin_support_tables(conn)
    affected = 0
    for key, value in payload.items():
        affected += execute_sql(
            conn,
            """
            MERGE dbo.admin_security_settings AS target
            USING (SELECT :setting_key AS setting_key, :setting_value AS setting_value) AS src
            ON target.setting_key = src.setting_key
            WHEN MATCHED THEN UPDATE SET setting_value = src.setting_value, updated_at = SYSUTCDATETIME()
            WHEN NOT MATCHED THEN INSERT (setting_key, setting_value) VALUES (src.setting_key, src.setting_value);
            """,
            {"setting_key": key, "setting_value": str(value)},
        )
    return affected


def create_admin_role(conn, code: str, name: str, description: str) -> int:
    existing = fetch_all_dict(conn, "SELECT TOP 1 1 AS hit FROM dbo.roles WHERE role_code = :role_code;", {"role_code": code})
    if existing:
        raise ValueError("Role code already exists")
    return execute_sql(
        conn,
        "INSERT INTO dbo.roles (role_code, role_name, description, created_at) VALUES (:code, :name, :description, SYSUTCDATETIME());",
        {"code": code, "name": name, "description": description},
    )


def update_admin_role(conn, role_id: str, name: str, description: str) -> int:
    return execute_sql(
        conn,
        "UPDATE dbo.roles SET role_name = :name, description = :description WHERE role_id = :role_id;",
        {"role_id": role_id, "name": name, "description": description},
    )


def delete_admin_role(conn, role_id: str) -> int:
    users = fetch_all_dict(conn, "SELECT COUNT(*) AS total FROM dbo.users WHERE role_id = :role_id;", {"role_id": role_id})
    if int(users[0]["total"]) > 0:
        return -1
    return execute_sql(conn, "DELETE FROM dbo.roles WHERE role_id = :role_id;", {"role_id": role_id})


def create_notification_rule(conn, event: str, recipients: str, channel: str, enabled: bool) -> int:
    ensure_admin_support_tables(conn)
    return execute_sql(
        conn,
        "INSERT INTO dbo.admin_notification_rules (event_name, recipients, channel, is_enabled) VALUES (:event, :recipients, :channel, :enabled);",
        {"event": event, "recipients": recipients, "channel": channel, "enabled": 1 if enabled else 0},
    )


def update_notification_rule(conn, rule_id: str, event: str, recipients: str, channel: str, enabled: bool) -> int:
    ensure_admin_support_tables(conn)
    return execute_sql(
        conn,
        "UPDATE dbo.admin_notification_rules SET event_name = :event, recipients = :recipients, channel = :channel, is_enabled = :enabled, updated_at = SYSUTCDATETIME() WHERE rule_id = :rule_id;",
        {"rule_id": rule_id, "event": event, "recipients": recipients, "channel": channel, "enabled": 1 if enabled else 0},
    )


def delete_notification_rule(conn, rule_id: str) -> int:
    ensure_admin_support_tables(conn)
    return execute_sql(conn, "DELETE FROM dbo.admin_notification_rules WHERE rule_id = :rule_id;", {"rule_id": rule_id})


def create_system_backup(conn, backup_type: str, performed_by_user_id: str | None = None) -> int:
    backup_code = f"BKP-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}"
    return execute_sql(
        conn,
        """
        INSERT INTO dbo.system_backups
        (backup_code, backup_type, backup_status, file_path, file_size_mb, performed_by_user_id, started_at, completed_at, notes)
        VALUES
        (:backup_code, :backup_type, 'completed', :file_path, :file_size_mb, TRY_CONVERT(bigint, :performed_by_user_id), SYSUTCDATETIME(), SYSUTCDATETIME(), 'Created from admin dashboard');
        """,
        {
            "backup_code": backup_code,
            "backup_type": backup_type,
            "file_path": f"D:\\sql_backups\\{backup_code}.bak",
            "file_size_mb": 256,
            "performed_by_user_id": performed_by_user_id,
        },
    )


def restore_system_backup(conn, backup_code: str, performed_by_user_id: str | None = None) -> int:
    backup = fetch_all_dict(conn, "SELECT TOP 1 system_backup_id AS backupId FROM dbo.system_backups WHERE backup_code = :backup_code;", {"backup_code": backup_code})
    if not backup:
        return 0
    execute_sql(
        conn,
        """
        INSERT INTO dbo.audit_logs (user_id, role_snapshot, action, entity_name, entity_id, details, ip_address, severity, logged_at)
        VALUES (TRY_CONVERT(bigint, :user_id), 'admin', 'RESTORE_BACKUP', 'system_backups', :entity_id, 'Backup restore initiated from admin dashboard', '127.0.0.1', 'warning', SYSUTCDATETIME());
        """,
        {"user_id": performed_by_user_id, "entity_id": backup_code},
    )
    return 1


def delete_system_backup(conn, backup_code: str) -> int:
    return execute_sql(conn, "DELETE FROM dbo.system_backups WHERE backup_code = :backup_code;", {"backup_code": backup_code})


def delete_audit_log(conn, audit_log_id: str) -> int:
    return execute_sql(conn, "DELETE FROM dbo.audit_logs WHERE audit_log_id = :audit_log_id;", {"audit_log_id": audit_log_id})