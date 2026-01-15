# aralects/main.py
import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator, Awaitable, Callable

from alembic import command
from alembic.config import Config
from fastapi import FastAPI, Request, Response, status
from fastapi.responses import FileResponse
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import Connection

from aralects.config import config
from aralects.fastapi_app import App
from aralects.response_models import SuccessResponse
from aralects.repositories.base import engine  # your async engine
from aralects.sentry import setup_sentry
from aralects.api import lexicon_router  # import your routers

# ----------------- Logging -----------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ----------------- Sentry -----------------
setup_sentry()


# ----------------- Alembic migrations -----------------
def run_upgrade(connection: Connection, cfg: Config) -> None:
    cfg.attributes["connection"] = connection
    command.upgrade(cfg, "head")


async def run_migrations() -> None:
    path = Path(__file__).parent.parent / "alembic.ini"
    alembic_cfg = Config(path)
    loc = alembic_cfg.get_main_option("script_location")
    if not loc:
        raise Exception("Something went wrong - alembic config is None")
    logger.info(f"Running migrations from '{loc}'")
    alembic_cfg.set_main_option("script_location", str(loc))
    alembic_cfg.config_file_name = None  # prevent alembic from overriding logs

    async with engine.begin() as conn:
        await conn.run_sync(run_upgrade, alembic_cfg)


# ----------------- Lifespan context -----------------
@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    # Run migrations on startup in development
    if config.environment == "development":
        await run_migrations()
    yield


# ----------------- FastAPI app -----------------
app = App(lifespan=lifespan)  # create FastAPI instance with lifespan
app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=6)

# Mount static assets
app.mount("/assets", StaticFiles(directory=config.assets_path), name="static")

# ----------------- Include routers -----------------
app.include_router(lexicon_router)

# ----------------- Middleware -----------------
@app.middleware("http")
async def delete_auth_cookie_on_exception(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    response = await call_next(request)
    if response.status_code == status.HTTP_401_UNAUTHORIZED:
        response.delete_cookie(key="Authorization", secure=False, httponly=True)
    return response


# ----------------- Healthcheck endpoint -----------------
@app.get("/healthcheck", response_model_exclude_none=True)
async def healthcheck() -> SuccessResponse[None]:
    return SuccessResponse()


# ----------------- Production fallback -----------------
if config.environment == "production":

    @app.get("/{rest_of_path:path}", include_in_schema=False)
    def index(request: Request, rest_of_path: str) -> FileResponse:
        # Return the index.html file from the assets folder
        return FileResponse(config.assets_path / "index.html")
