from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, Query, status

from aralects.models.sentences.schema import (
    SentenceArabicVariationsUpdate,
    SentenceCreate,
    SentenceDialogsUpdate,
    SentenceEnglishVariationsUpdate,
    SentenceFlagUpdate,
    SentenceRead,
    SentenceSearchFilters,
    SentenceTitleUpdate,
    SentenceListItem,
    SentenceWithContentRead,
    SentenceWordsUpdate,
    SentenceLinkedTopicsUpdate,
    SentenceListTitleByWordform,
)
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.sentence import SentenceService

router = APIRouter(prefix="/sentence", tags=["Sentences"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_sentence(
    payload: SentenceCreate,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.create_sentence(session, payload)
    return SuccessResponse(data=sentence)


@router.get("/sentences")
async def list_sentences(
    project_id: Annotated[UUID, Query()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessListResponse[SentenceRead]:
    sentences = await sentence_service.list_sentences(session, project_id)
    return SuccessListResponse(data=sentences)

@router.get("/sentences/minimal")
async def list_sentences_minimal(
    project_id: Annotated[UUID, Query()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessListResponse[SentenceListItem]:
    sentences = await sentence_service.list_sentences_minimal(session, project_id)
    return SuccessListResponse(data=sentences)

@router.get("/sentences/wordform")
async def list_sentences_titles_by_wordform(
    project_id: Annotated[UUID, Query()],
    wordform: Annotated[str, Query()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessListResponse[SentenceListTitleByWordform]:
    sentences = await sentence_service.list_sentence_ids_and_titles_by_wordform(session, project_id, wordform)
    return SuccessListResponse(data=sentences)

@router.get("/sentences/subgloss")
async def list_sentences_titles_by_subgloss(
    project_id: Annotated[UUID, Query()],
    subgloss: Annotated[str, Query()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessListResponse[SentenceListTitleByWordform]:
    sentences = await sentence_service.list_sentence_ids_and_titles_by_subgloss(session, project_id, subgloss)
    return SuccessListResponse(data=sentences)

@router.get("/sentences/unmatched-lexemes")
async def list_sentences_with_unmatched_lexemes(
    project_id: Annotated[UUID, Query()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessListResponse[UUID]:
    sentence_ids = await sentence_service.list_sentence_ids_with_unmatched_lexemes(session, project_id)
    return SuccessListResponse(data=sentence_ids)

@router.get("/search")
async def search_sentence_ids(
    project_id: Annotated[UUID, Query()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
    filters: Annotated[SentenceSearchFilters, Depends()],
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int | None, Query(ge=1)] = None,
) -> SuccessListResponse[UUID]:
    ids = await sentence_service.search_sentence_ids(session, project_id, filters, offset, limit)
    return SuccessListResponse(data=ids)

@router.get("/{sentence_id}")
async def get_sentence(
    sentence_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceWithContentRead]:
    sentence = await sentence_service.get_sentence_with_content(session, sentence_id)
    return SuccessResponse(data=sentence)

@router.patch("/{sentence_id}/title")
async def update_sentence_title(
    sentence_id: UUID,
    title: Annotated[str, Body(max_length=255)],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_title(session, sentence_id, SentenceTitleUpdate(title=title))
    return SuccessResponse(data=sentence)


@router.patch("/{sentence_id}/flag")
async def update_sentence_flag(
    sentence_id: UUID,
    payload: SentenceFlagUpdate,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_flag(session, sentence_id, payload)
    return SuccessResponse(data=sentence)


@router.patch("/{sentence_id}/words")
async def update_sentence_words(
    sentence_id: UUID,
    words: Annotated[list[dict], Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_words(session, sentence_id, SentenceWordsUpdate(words=words))
    return SuccessResponse(data=sentence)


@router.patch("/{sentence_id}/english-variations")
async def update_sentence_english_variations(
    sentence_id: UUID,
    english_variations: Annotated[list[str], Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_english_variations(
        session, sentence_id, SentenceEnglishVariationsUpdate(english_variations=english_variations)
    )
    return SuccessResponse(data=sentence)


@router.patch("/{sentence_id}/arabic-variations")
async def update_sentence_arabic_variations(
    sentence_id: UUID,
    arabic_variations: Annotated[list[list[dict]], Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_arabic_variations(
        session, sentence_id, SentenceArabicVariationsUpdate(arabic_variations=arabic_variations)
    )
    return SuccessResponse(data=sentence)


@router.patch("/{sentence_id}/dialogs")
async def update_sentence_dialogs(
    sentence_id: UUID,
    dialogs: Annotated[list[dict], Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_dialogs(
        session, sentence_id, SentenceDialogsUpdate(dialogs=dialogs)
    )
    return SuccessResponse(data=sentence)


@router.patch("/{sentence_id}/linked-topics")
async def update_sentence_linked_topics(
    sentence_id: UUID,
    linked_topics: Annotated[list[str], Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[SentenceRead]:
    sentence = await sentence_service.update_sentence_linked_topics(session, sentence_id, SentenceLinkedTopicsUpdate(linked_topics=linked_topics))
    return SuccessResponse(data=sentence)


@router.post("/{sentence_id}/concepts/{concept_id}")
async def add_sentence_concept_association(
    sentence_id: UUID,
    concept_id: UUID,
    frequency: Annotated[int, Body(ge=1)],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[bool]:
    await sentence_service.add_concept_association(session, sentence_id, concept_id, frequency)
    return SuccessResponse(data=True)


@router.patch("/{sentence_id}/concepts/{concept_id}/frequency")
async def update_sentence_concept_association_frequency(
    sentence_id: UUID,
    concept_id: UUID,
    frequency: Annotated[int, Body(ge=1)],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[bool]:
    await sentence_service.update_concept_association_frequency(session, sentence_id, concept_id, frequency)
    return SuccessResponse(data=True)


@router.delete("/{sentence_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sentence(
    sentence_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> None:
    await sentence_service.delete_sentence(session, sentence_id)


@router.delete("/{sentence_id}/concepts/{concept_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_sentence_concept_association(
    sentence_id: UUID,
    concept_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> None:
    await sentence_service.remove_concept_association(session, sentence_id, concept_id)


@router.post("/bulk-replace-wordforms")
async def bulk_replace_wordforms(
    project_id: Annotated[UUID, Body()],
    sentence_ids: Annotated[list[UUID], Body()],
    old_wordform: Annotated[str, Body()],
    new_wordform: Annotated[str, Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[int]:
    """Bulk replace wordforms across multiple sentences."""
    updated_count = await sentence_service.bulk_replace_wordforms(
        session, project_id, sentence_ids, old_wordform, new_wordform
    )
    return SuccessResponse(data=updated_count)


@router.post("/bulk-replace-subglosses")
async def bulk_replace_subglosses(
    project_id: Annotated[UUID, Body()],
    sentence_ids: Annotated[list[UUID], Body()],
    old_subgloss: Annotated[str, Body()],
    new_subgloss: Annotated[str, Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_service: Annotated[SentenceService, Depends()],
) -> SuccessResponse[int]:
    """Bulk replace subglosses across multiple sentences."""
    updated_count = await sentence_service.bulk_replace_subglosses(
        session, project_id, sentence_ids, old_subgloss, new_subgloss
    )
    return SuccessResponse(data=updated_count)


