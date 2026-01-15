# -------------------------------
# BASE BUILD (backend deps)
# -------------------------------
FROM python:3.11-slim AS base

WORKDIR /home/aralects/backend

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt update && apt install --no-install-recommends libpq5 -y

RUN mkdir -p /home/aralects/backend

RUN --mount=from=ghcr.io/astral-sh/uv,source=/uv,target=/bin/uv \
    --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=backend/uv.lock,target=uv.lock \
    --mount=type=bind,source=backend/pyproject.toml,target=pyproject.toml \
    uv sync --no-dev --frozen --no-install-project

ENV PATH="/home/aralects/backend/.venv/bin:$PATH"

COPY backend/*.py .
COPY backend/aralects ./aralects
COPY backend/migrations ./migrations
COPY backend/alembic.ini .

# -------------------------------
# DEV BUILD (backend only)
# -------------------------------
FROM base AS dev

WORKDIR /home/aralects/backend
RUN mkdir -p /home/aralects/backend/assets

CMD ["fastapi", "dev", "aralects/main.py", "--host", "0.0.0.0", "--port", "8000"]

# -------------------------------
# FRONTEND BUILD (prod only)
# -------------------------------
FROM node:20-alpine AS frontend-build

WORKDIR /home/aralects/frontend

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN pnpm install

COPY frontend/ .

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN pnpm run build

# -------------------------------
# SPA IMAGE (prod only)
# -------------------------------
FROM base AS spa

WORKDIR /home/aralects/backend

COPY --from=frontend-build /home/aralects/frontend/dist /home/aralects/frontend/dist

RUN mkdir -p /home/aralects/backend/assets && \
    cp -r /home/aralects/frontend/dist/assets /home/aralects/backend && \
    cp /home/aralects/frontend/dist/manifest.json /home/aralects/backend/assets && \
    cp /home/aralects/frontend/dist/index.html /home/aralects/backend/assets

CMD ["fastapi", "run", "--workers", "1", "aralects/main.py", "--proxy-headers", "--host", "0.0.0.0", "--port", "8000"]
