from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "ISDN Backend"
    APP_ENV: str = "dev"
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8000
    APP_SECRET_KEY: str = "change-this-secret"
    AUTH_TOKEN_EXPIRES_HOURS: int = 24
    AUTH_TOKEN_ALGORITHM: str = "HS256"
    CORS_ORIGINS: str = "http://localhost:5173"

    SQLSERVER_HOST: str = "localhost"
    SQLSERVER_INSTANCE: str | None = None
    SQLSERVER_PORT: int | None = 1433
    SQLSERVER_DATABASE: str = "ISDN_DB"
    SQLSERVER_TRUSTED_CONNECTION: bool = True
    SQLSERVER_USERNAME: str | None = None
    SQLSERVER_PASSWORD: str | None = None
    SQLSERVER_DRIVER: str = "ODBC Driver 17 for SQL Server"
    SQLSERVER_ENCRYPT: bool = True
    SQLSERVER_TRUST_SERVER_CERTIFICATE: bool = True

    SMTP_HOST: str | None = None
    SMTP_PORT: int = 587
    SMTP_USERNAME: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_USE_TLS: bool = True
    SMTP_FROM_EMAIL: str | None = None
    SMTP_FROM_NAME: str = "ISDN Support"
    RESET_CODE_EXPIRES_MINUTES: int = 10

    UPLOAD_DIR: str = "uploads"
    UPLOAD_URL_PREFIX: str = "/uploads"
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024


settings = Settings()
