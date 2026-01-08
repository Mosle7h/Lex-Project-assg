from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, status

from aralects.models.language_phrase.schema import (
    LanguagePhraseContentUpdate,
    LanguagePhraseCreate,
    LanguagePhraseFlagUpdate,
    LanguagePhraseGroupUpdate,
    LanguagePhraseLinkedWordsUpdate,
    LanguagePhraseRead,
    LanguagePhraseUpdateWithOrderIndex,
)
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessResponse
from aralects.services.language_phrase import LanguagePhraseService

router = APIRouter(prefix="/language-phrase", tags=["Language Phrases"])


@router.post("")
async def create_language_phrase(
    phrase_create: LanguagePhraseCreate,
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.create_phrase(session, phrase_create)
    return SuccessResponse(data=phrase)


@router.get("/{phrase_id}")
async def get_language_phrase(
    phrase_id: UUID,
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.get_phrase(session, phrase_id)
    return SuccessResponse(data=phrase)


@router.put("/{phrase_id}")
async def update_language_phrase_content(
    phrase_id: UUID,
    gloss: Annotated[str, Body(max_length=512)],
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.update_phrase_content(session, phrase_id, LanguagePhraseContentUpdate(gloss=gloss))
    return SuccessResponse(data=phrase)


@router.patch("/{phrase_id}/group")
async def update_language_phrase_group(
    phrase_id: UUID,
    payload: LanguagePhraseGroupUpdate,
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.update_phrase_group(session, phrase_id, payload)
    return SuccessResponse(data=phrase)


@router.patch("/{phrase_id}/flag")
async def update_language_phrase_flag(
    phrase_id: UUID,
    payload: LanguagePhraseFlagUpdate,
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.update_phrase_flag(session, phrase_id, payload)
    return SuccessResponse(data=phrase)


@router.patch("/{phrase_id}/order")
async def update_language_phrase_order(
    phrase_id: UUID,
    order_index: Annotated[float, Body()],
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.update_phrase_order_index(
        session, phrase_id, LanguagePhraseUpdateWithOrderIndex(order_index=order_index)
    )
    return SuccessResponse(data=phrase)


@router.patch("/{phrase_id}/linked-words")
async def update_language_phrase_linked_words(
    phrase_id: UUID,
    linked_words: Annotated[list[dict], Body()],
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> SuccessResponse[LanguagePhraseRead]:
    phrase = await phrase_service.update_phrase_linked_words(
        session, phrase_id, LanguagePhraseLinkedWordsUpdate(linked_words=linked_words)
    )
    return SuccessResponse(data=phrase)


@router.delete("/{phrase_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_language_phrase(
    phrase_id: UUID,
    session: AsyncSession = Depends(get_session),
    phrase_service: LanguagePhraseService = Depends(),
) -> None:
    await phrase_service.delete_phrase(session, phrase_id)
