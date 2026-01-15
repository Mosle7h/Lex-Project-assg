from __future__ import annotations

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.repositories.base import NotFoundError, get_session
from aralects.repositories.lexicon_inflection import InflectionRepository
from aralects.services.lexicon_inflection import InflectionService
from aralects.models.lexicon.schema import InflectionCreate, InflectionRead, InflectionUpdate

router = APIRouter(prefix="/lexicon/inflections", tags=["Lexicon"])


def get_service() -> InflectionService:
    return InflectionService(InflectionRepository())


@router.get("/by-lexeme/{lexeme_id}", response_model=List[InflectionRead])
async def list_inflections_by_lexeme(
    lexeme_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.list_by_lexeme(db, lexeme_id)


@router.post("", response_model=InflectionRead, status_code=status.HTTP_201_CREATED)
async def create_inflection(
    payload: InflectionCreate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.create(db, payload)


@router.get("/{inflection_id}", response_model=InflectionRead)
async def get_inflection(
    inflection_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.get(db, inflection_id)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.put("/{inflection_id}", response_model=InflectionRead)
async def update_inflection(
    inflection_id: UUID,
    payload: InflectionUpdate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.update(db, inflection_id, payload)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.delete("/{inflection_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_inflection(
    inflection_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        await service.delete(db, inflection_id)
        return None
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
