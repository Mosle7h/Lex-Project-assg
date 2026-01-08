from uuid import UUID

from fastapi import APIRouter, Depends, status

from aralects.models.language_function.schema import (
    FunctionVersionRead,
    LanguageFunctionContentUpdate,
    LanguageFunctionLevelUpdate,
    LanguageFunctionRead,
    LanguageFunctionUpdateWithOrderIndex,
    LanguageFunctionWithContentCreate,
    LanguageFunctionWithContentRead,
    ConceptFunctionAssociationUpdateOrderIndex,
    ConceptFunctionAssociationUpdateRepetitions,
)
from aralects.models.learning_concept.schema import EnrichedLearningConceptRead
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.repositories.base import AsyncSession, get_session
from aralects.services.language_function import LanguageFunctionService

router = APIRouter(prefix="/language-function", tags=["Language Functions"])


@router.post("")
async def create_language_function(
    payload: LanguageFunctionWithContentCreate,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionWithContentRead]:
    language_function = await language_function_service.create_language_function(session, payload)
    return SuccessResponse(data=language_function)


@router.get("/{language_function_id}/details")
async def get_language_function(
    language_function_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionWithContentRead]:
    language_function = await language_function_service.get_language_function(session, language_function_id)
    return SuccessResponse(data=language_function)


@router.get("/{language_function_id}/details-old")
async def get_language_function_old(
    language_function_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionWithContentRead]:
    language_function = await language_function_service.get_language_function_old(session, language_function_id)
    return SuccessResponse(data=language_function)


@router.get("/{language_function_id}/details-unoptimized")
async def get_language_function_unoptimized(
    language_function_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionWithContentRead]:
    language_function = await language_function_service.get_language_function_unoptimized(session, language_function_id)
    return SuccessResponse(data=language_function)


@router.put("/{language_function_id}/update-content")
async def update_language_function_content(
    language_function_id: UUID,
    payload: LanguageFunctionContentUpdate,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionWithContentRead]:
    language_function = await language_function_service.update_language_function_content(
        session, language_function_id, payload
    )
    return SuccessResponse(data=language_function)


@router.patch("/{language_function_id}/update-level")
async def update_language_function_level(
    language_function_id: UUID,
    payload: LanguageFunctionLevelUpdate,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionRead]:
    language_function = await language_function_service.update_language_function_level(
        session, language_function_id, payload
    )
    return SuccessResponse(data=language_function)


@router.patch("/{language_function_id}/order")
async def update_language_function_order_index(
    language_function_id: UUID,
    payload: LanguageFunctionUpdateWithOrderIndex,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessResponse[LanguageFunctionRead]:
    language_function = await language_function_service.update_language_function_order_index(
        session, language_function_id, payload
    )
    return SuccessResponse(data=language_function)


@router.get("/{language_function_id}/concepts")
async def get_related_concepts(
    language_function_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessListResponse[EnrichedLearningConceptRead]:
    concepts = await language_function_service.get_related_concepts(session, language_function_id)
    return SuccessListResponse(data=concepts)


@router.post("/{language_function_id}/concepts/{concept_id}", status_code=status.HTTP_204_NO_CONTENT)
async def add_concept_to_function(
    language_function_id: UUID,
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> None:
    await language_function_service.add_concept_to_function(session, language_function_id, concept_id)


@router.patch("/{language_function_id}/concepts/{concept_id}/order")
async def update_concept_order_index(
    language_function_id: UUID,
    concept_id: UUID,
    payload: ConceptFunctionAssociationUpdateOrderIndex,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> None:
    await language_function_service.update_concept_order_index(session, language_function_id, concept_id, payload)


@router.patch("/{language_function_id}/concepts/{concept_id}/repetitions")
async def update_concept_repetitions(
    language_function_id: UUID,
    concept_id: UUID,
    payload: ConceptFunctionAssociationUpdateRepetitions,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> None:
    await language_function_service.update_concept_repetitions(session, language_function_id, concept_id, payload)


@router.delete("/{language_function_id}/concepts/{concept_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_concept_from_function(
    language_function_id: UUID,
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> None:
    await language_function_service.remove_concept_from_function(session, language_function_id, concept_id)


@router.delete("/{language_function_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_language_function(
    language_function_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> None:
    await language_function_service.delete_language_function(session, language_function_id)


@router.get("/{language_function_id}/versions")
async def get_versions(
    language_function_id: UUID,
    session: AsyncSession = Depends(get_session),
    language_function_service: LanguageFunctionService = Depends(),
) -> SuccessListResponse[FunctionVersionRead]:
    versions = await language_function_service.get_versions(session, language_function_id)
    return SuccessListResponse(data=versions)
