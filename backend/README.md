# ISDN FastAPI Backend

## Setup

1. Create virtual env and install deps:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

2. Copy `.env.example` to `.env`.

By default the backend uses Windows Authentication (`SQLSERVER_TRUSTED_CONNECTION=true`).

If you prefer SQL login authentication, set:
- `SQLSERVER_TRUSTED_CONNECTION=false`
- `SQLSERVER_USERNAME=<your_user>`
- `SQLSERVER_PASSWORD=<your_password>`

3. Run server:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API

- `GET /health`
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/bootstrap?role=customer&username=maria.tan`

### JWT Authentication

- `POST /api/auth/login` returns a JWT token in `token`.
- Send this token as `Authorization: Bearer <token>` for protected routes.
- Protected routes include:
	- `GET /api/bootstrap`
	- All `/api/actions/*` endpoints
