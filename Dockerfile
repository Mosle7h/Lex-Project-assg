# -------------------------------
# BASE BUILD
# -------------------------------
FROM python:3.11-slim AS base

WORKDIR /home/aralects/backend

# set env variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install postgres connector dependencies
RUN apt update && apt install --no-install-recommends libpq5 -y

RUN mkdir -p /home/aralects/backend

# Temporarily use uv command from remote image to install dependencies
# Mount the lock and pyproject.toml to speed up image build time if these files are not changed
RUN --mount=from=ghcr.io/astral-sh/uv,source=/uv,target=/bin/uv \
    --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=backend/uv.lock,target=uv.lock \
    --mount=type=bind,source=backend/pyproject.toml,target=pyproject.toml \
    uv sync --no-dev --frozen --no-install-project


ENV PATH="/home/aralects/backend/.venv/bin:$PATH"

# Copy in backend files
COPY backend/*.py .
COPY backend/aralects ./aralects
COPY backend/migrations ./migrations
# COPY backend/templates ./templates
COPY backend/alembic.ini .

# -------------------------------
# DEV BUILD - JUST BACKEND
# -------------------------------
FROM base AS dev

WORKDIR /home/aralects/backend

# Create empty assets folder
RUN mkdir -p /home/aralects/backend/assets

CMD ["fastapi", "dev", "aralects/main.py", "--host", "0.0.0.0"]

# -------------------------------
# FRONTEND BUILD STAGE
# Build frontend build export dist folder 
# -------------------------------

FROM node:lts-alpine AS temp-frontend
# Need python for node-gyp in building
RUN apk --update --no-cache add \
    libc6-compat \
    automake \
    libtool \
    autoconf \
    build-base \
    zlib \
    zlib-dev \
    python3 make gcc g++

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /home/aralects/frontend
COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN pnpm install

# Copy in frontend source
COPY frontend/ .

# Temporary setup - need local env as the 'production' build is landing page only
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
# ENV VITE_API_URL="http://localhost:8000"/

RUN pnpm run build

# -------------------------------
# SPA BUILD WITH MINIMAL DEPS
# -------------------------------
FROM base AS spa

WORKDIR /home/aralects/backend

# Copy in frontend build so we can serve it from FastAPI
COPY --from=temp-frontend /home/aralects/frontend/dist /home/aralects/frontend/dist
RUN \
    cp -r /home/aralects/frontend/dist/assets /home/aralects/backend && \
    cp /home/aralects/frontend/dist/manifest.json /home/aralects/backend/assets && \
    cp /home/aralects/frontend/dist/index.html /home/aralects/backend/assets

CMD ["fastapi", "run", "--workers", "1", "aralects/main.py", "--proxy-headers"]
