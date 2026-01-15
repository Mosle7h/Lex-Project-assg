# aralects/api/lexicon/lexicon_import_router.py
from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from aralects.repositories.base import get_session
from aralects.services.lexicon_import import LexiconImportService

router = APIRouter(prefix="/lexicon", tags=["Lexicon"])


def get_service() -> LexiconImportService:
    return LexiconImportService()


@router.post(
    "/projects/{project_id}/import/maknuune",
    status_code=status.HTTP_200_OK,
)
async def import_maknuune_tsv(
    project_id: UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_session),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")
    if not file.filename.lower().endswith((".tsv", ".txt")):
        raise HTTPException(status_code=400, detail="Please upload a TSV file.")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file.")

    service = get_service()
    try:
        result = await service.import_maknuune_tsv(db=db, project_id=project_id, raw_bytes=raw)
        return result
    except ValueError as e:
        # For parsing / missing headers, etc.
        raise HTTPException(status_code=400, detail=str(e))
