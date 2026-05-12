from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.core.settings import settings
from app.routers.auth import router as auth_router
from app.routers.actions import router as actions_router
from app.routers.bootstrap import router as bootstrap_router
from app.db import get_conn

app = FastAPI(title=settings.APP_NAME)

uploads_root = Path(settings.UPLOAD_DIR)
uploads_root.mkdir(parents=True, exist_ok=True)
app.mount(settings.UPLOAD_URL_PREFIX, StaticFiles(directory=str(uploads_root)), name="uploads")

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    with get_conn() as conn:
        conn.exec_driver_sql("SELECT 1")
    return {"status": "ok"}


app.include_router(bootstrap_router)
app.include_router(actions_router)
app.include_router(auth_router)
