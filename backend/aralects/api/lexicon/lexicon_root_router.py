from __future__ import annotations

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.repositories.base import NotFoundError, get_session
from aralects.repositories.lexicon_root import RootRepository
from aralects.services.lexicon_root import RootService
from aralects.models.lexicon.schema import RootCreate, RootRead, RootUpdate

router = APIRouter(prefix="/lexicon/roots", tags=["Lexicon"])


def get_service() -> RootService:
    return RootService(RootRepository())


@router.get("/by-project/{project_id}", response_model=List[RootRead])
async def list_roots_by_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.list_by_project(db, project_id)


@router.post("", response_model=RootRead, status_code=status.HTTP_201_CREATED)
async def create_root(
    payload: RootCreate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.create(db, payload)


@router.get("/{root_id}", response_model=RootRead)
async def get_root(
    root_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.get(db, root_id)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.put("/{root_id}", response_model=RootRead)
async def update_root(
    root_id: UUID,
    payload: RootUpdate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.update(db, root_id, payload)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.delete("/{root_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_root(
    root_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        await service.delete(db, root_id)
        return None
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
