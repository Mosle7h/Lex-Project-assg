from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends
from fastapi import status

from aralects.models.language_function.schema import EnrichedLanguageFunctionRead, LevelRead, LevelUpdate, LevelCreate
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.level import LevelService


router = APIRouter(prefix="/level", tags=["Language Functions"])


@router.post("")
async def create_level(
    level_create: LevelCreate,
    session: AsyncSession = Depends(get_session),
    level_service: LevelService = Depends(),
) -> SuccessResponse[LevelRead]:
    level = await level_service.create_level(session, level_create)
    return SuccessResponse(data=level)


@router.patch("/{level_id}")
async def update_level(
    level_id: UUID,
    level_name: Annotated[str, Body(max_length=255)],
    level_description: Annotated[str | None, Body()] = None,
    session: AsyncSession = Depends(get_session),
    level_service: LevelService = Depends(),
) -> SuccessResponse[LevelRead]:
    level = await level_service.update_level(
        session, level_id, LevelUpdate(name=level_name, description=level_description)
    )
    return SuccessResponse(data=level)


@router.patch("/{level_id}/order")
async def update_level_order(
    level_id: UUID,
    level_order: Annotated[float, Body()],
    session: AsyncSession = Depends(get_session),
    level_service: LevelService = Depends(),
) -> SuccessResponse[LevelRead]:
    level = await level_service.update_level(session, level_id, LevelUpdate(order_index=level_order))
    return SuccessResponse(data=level)


@router.delete("/{level_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_level(
    level_id: UUID,
    session: AsyncSession = Depends(get_session),
    level_service: LevelService = Depends(),
) -> None:
    await level_service.delete_level(session, level_id)


@router.get("/{level_id}/functions")
async def list_functions(
    level_id: UUID,
    session: AsyncSession = Depends(get_session),
    level_service: LevelService = Depends(),
) -> SuccessListResponse[EnrichedLanguageFunctionRead]:
    functions = await level_service.list_functions(session, level_id)
    return SuccessListResponse(data=functions)
