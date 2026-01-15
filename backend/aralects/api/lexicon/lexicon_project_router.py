from __future__ import annotations

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.repositories.base import get_session, NotFoundError
from aralects.repositories.lexicon_project import LexiconProjectRepository
from aralects.services.lexicon_project import LexiconProjectService
from aralects.models.lexicon.schema import (
    LexiconProjectCreate,
    LexiconProjectRead,
    LexiconProjectUpdate,
)

router = APIRouter(prefix="/lexicon/projects", tags=["Lexicon"])


def get_service() -> LexiconProjectService:
    return LexiconProjectService(LexiconProjectRepository())


@router.post("", response_model=LexiconProjectRead, status_code=status.HTTP_201_CREATED)
async def create_lexicon_project(
    payload: LexiconProjectCreate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.create(db, payload)


@router.get("", response_model=List[LexiconProjectRead])
async def list_lexicon_projects(
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.list(db)


@router.get("/{project_id}", response_model=LexiconProjectRead)
async def get_lexicon_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.get(db, project_id)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.put("/{project_id}", response_model=LexiconProjectRead)
async def update_lexicon_project(
    project_id: UUID,
    payload: LexiconProjectUpdate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.update(db, project_id, payload)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_lexicon_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        await service.delete(db, project_id)
        return None
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
