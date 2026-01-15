from __future__ import annotations

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.repositories.base import NotFoundError, get_session
from aralects.repositories.lexicon_lexeme import LexemeRepository
from aralects.services.lexicon_lexeme import LexemeService
from aralects.models.lexicon.schema import LexemeCreate, LexemeRead, LexemeUpdate

router = APIRouter(prefix="/lexicon/lexemes", tags=["Lexicon"])


def get_service() -> LexemeService:
    return LexemeService(LexemeRepository())


@router.get("/by-root/{root_id}", response_model=List[LexemeRead])
async def list_lexemes_by_root(
    root_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.list_by_root(db, root_id)


@router.post("", response_model=LexemeRead, status_code=status.HTTP_201_CREATED)
async def create_lexeme(
    payload: LexemeCreate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    return await service.create(db, payload)


@router.get("/{lexeme_id}", response_model=LexemeRead)
async def get_lexeme(
    lexeme_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.get(db, lexeme_id)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.put("/{lexeme_id}", response_model=LexemeRead)
async def update_lexeme(
    lexeme_id: UUID,
    payload: LexemeUpdate,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        return await service.update(db, lexeme_id, payload)
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)


@router.delete("/{lexeme_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_lexeme(
    lexeme_id: UUID,
    db: AsyncSession = Depends(get_session),
):
    service = get_service()
    try:
        await service.delete(db, lexeme_id)
        return None
    except NotFoundError as e:
        raise HTTPException(status_code=404, detail=e.message)
