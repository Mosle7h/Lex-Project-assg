from __future__ import annotations

from typing import Sequence
from uuid import UUID

from sqlalchemy import delete, select, update, and_, exists, literal, String, func, text, bindparam
from sqlalchemy.dialects import postgresql as pg
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from aralects.models import Sentence, SentenceConceptAssociation
from aralects.models.sentences.model import SentenceFlag
from aralects.models.learning_concept.model import LearningConcept
from aralects.models.sentences.schema import (
    SentenceArabicVariationsUpdate,
    SentenceConceptAssociationCreate,
    SentenceCreate,
    SentenceDialogsUpdate,
    SentenceEnglishVariationsUpdate,
    SentenceExternalIdUpdate,
    SentenceFlagUpdate,
    SentenceSearchFilters,
    SentenceTitleUpdate,
    SentenceWordsUpdate,
    SentenceListItem,
    SentenceLinkedTopicsUpdate,
    SentenceListTitleByWordform,
)
from aralects.repositories.base import BaseRepository


class SentenceRepository(BaseRepository[Sentence, SentenceCreate, SentenceTitleUpdate]):
    @property
    def model(self) -> type[Sentence]:
        return Sentence

    async def list_by_project(
        self, session: AsyncSession, sentence_project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[Sentence]:
        stmt = (
            select(Sentence)
            .where(Sentence.project_id == sentence_project_id)
            .options(joinedload(Sentence.flag))
            .offset(offset)
            .limit(limit)
        )
        return await self.list(session, stmt)

    async def search_by_filters(
        self,
        session: AsyncSession,
        project_id: UUID,
        filters: SentenceSearchFilters,
        offset: int = 0,
        limit: int | None = None,
    ) -> Sequence[UUID]:
        stmt = select(Sentence.id).where(Sentence.project_id == project_id).offset(offset)

        conditions = []

        # Sentence words : search within specific JSONB properties using EXISTS + jsonb_array_elements
        if filters.words_wordform:
            # Search in wf_identifier property of word objects
            pattern = f"%{filters.words_wordform}%"
            w = func.jsonb_array_elements(Sentence.words).table_valued("value").alias("w")
            conditions.append(
                exists(select(literal(1)).select_from(w).where(w.c.value.op("->>")("wf_identifier").ilike(pattern)))
            )
        if filters.words_subgloss:
            # Search in subgloss property of word objects
            pattern = f"%{filters.words_subgloss}%"
            w2 = func.jsonb_array_elements(Sentence.words).table_valued("value").alias("w2")
            conditions.append(
                exists(select(literal(1)).select_from(w2).where(w2.c.value.op("->>")("subgloss").ilike(pattern)))
            )
        if filters.words_meaning:
            # Search in metadata.meaning property of word objects
            pattern = f"%{filters.words_meaning}%"
            w3 = func.jsonb_array_elements(Sentence.words).table_valued("value").alias("w3")
            conditions.append(
                exists(
                    select(literal(1))
                    .select_from(w3)
                    .where(w3.c.value.op("->")("metadata").op("->>")("meaning").ilike(pattern))
                )
            )

        # English variants
        if filters.english_variant:
            pattern = f"%{filters.english_variant}%"
            conditions.append(Sentence.english_variations.cast(String).ilike(pattern))

        # Arabic variants : search within specific JSONB properties of nested arrays using EXISTS + jsonb_array_elements
        if filters.arabic_wordform:
            # Search in wf_identifier within nested arabic_variations arrays
            pattern = f"%{filters.arabic_wordform}%"
            arr = func.jsonb_array_elements(Sentence.arabic_variations).table_valued("value").alias("arr")
            aw = func.jsonb_array_elements(arr.c.value).table_valued("value").alias("aw")
            conditions.append(
                exists(
                    select(literal(1)).select_from(arr, aw).where(aw.c.value.op("->>")("wf_identifier").ilike(pattern))
                )
            )
        if filters.arabic_subgloss:
            # Search in subgloss within nested arabic_variations arrays
            pattern = f"%{filters.arabic_subgloss}%"
            arr2 = func.jsonb_array_elements(Sentence.arabic_variations).table_valued("value").alias("arr2")
            aw2 = func.jsonb_array_elements(arr2.c.value).table_valued("value").alias("aw2")
            conditions.append(
                exists(
                    select(literal(1)).select_from(arr2, aw2).where(aw2.c.value.op("->>")("subgloss").ilike(pattern))
                )
            )
        if filters.arabic_meaning:
            # Search in metadata.meaning within nested arabic_variations arrays
            pattern = f"%{filters.arabic_meaning}%"
            arr3 = func.jsonb_array_elements(Sentence.arabic_variations).table_valued("value").alias("arr3")
            aw3 = func.jsonb_array_elements(arr3.c.value).table_valued("value").alias("aw3")
            conditions.append(
                exists(
                    select(literal(1))
                    .select_from(arr3, aw3)
                    .where(aw3.c.value.op("->")("metadata").op("->>")("meaning").ilike(pattern))
                )
            )

        # Linked topics (exact match)
        if filters.linked_topic:
            conditions.append(Sentence.linked_topics.contains([filters.linked_topic]))

        # Linked concepts (via association table)
        if filters.linked_concept_id:
            assoc_exists = exists(
                select(literal(1)).where(
                    SentenceConceptAssociation.sentence_id == Sentence.id,
                    SentenceConceptAssociation.concept_id == filters.linked_concept_id,
                )
            )
            conditions.append(assoc_exists)

        if conditions:
            stmt = stmt.where(and_(*conditions))

        if limit is not None:
            stmt = stmt.limit(limit)

        results = await session.execute(stmt)
        return [row[0] for row in results.all()]

    async def list_id_title_by_wordform(
            self, session: AsyncSession, project_id: UUID, wordform: str,
        ) -> Sequence[SentenceListTitleByWordform]:
        """Return sentences (id, title, occurrences) that contain the exact wordform in either words or arabic_variations."""
                
        # Subquery to count words occurrences
        w = func.jsonb_array_elements(Sentence.words).table_valued("value").alias("w")
        words_count = (
            select(
                Sentence.id.label("sentence_id"),
                func.count().label("word_count")
            )
            .select_from(Sentence)
            .join(w, literal(True))
            .where(Sentence.project_id == project_id)
            .where(w.c.value.op("->>")("wf_identifier") == bindparam("wordform_param"))
            .group_by(Sentence.id)
        ).cte("words_count")
        
        # Subquery to count arabic_variations occurrences
        arr = func.jsonb_array_elements(Sentence.arabic_variations).table_valued("value").alias("arr")
        aw = func.jsonb_array_elements(arr.c.value).table_valued("value").alias("aw")
        arabic_count = (
            select(
                Sentence.id.label("sentence_id"),
                func.count().label("arabic_count")
            )
            .select_from(Sentence)
            .join(arr, literal(True))
            .join(aw, literal(True))
            .where(Sentence.project_id == project_id)
            .where(aw.c.value.op("->>")("wf_identifier") == bindparam("wordform_param"))
            .group_by(Sentence.id)
        ).cte("arabic_count")
        
        # Main query joining the CTEs
        total_occurrences = (
            func.coalesce(words_count.c.word_count, 0) + 
            func.coalesce(arabic_count.c.arabic_count, 0)
        ).label("occurrences")
        
        stmt = (
            select(
                Sentence.id,
                Sentence.title,
                total_occurrences
            )
            .select_from(Sentence)
            .outerjoin(words_count, Sentence.id == words_count.c.sentence_id)
            .outerjoin(arabic_count, Sentence.id == arabic_count.c.sentence_id)
            .where(Sentence.project_id == project_id)
            .where(total_occurrences > 0)
            .order_by(Sentence.id)
        )
        
        result = await session.execute(stmt, {"wordform_param": wordform})
        
        return [
            SentenceListTitleByWordform(id=row[0], title=row[1], occurrences=row[2]) 
            for row in result.all()
        ]

    async def list_id_title_by_subgloss(
        self, session: AsyncSession, project_id: UUID, subgloss: str,
    ) -> Sequence[SentenceListTitleByWordform]:
        """Return sentences (id, title, occurrences) that contain the exact subgloss in either words or arabic_variations."""
                
        # Subquery to count words occurrences
        w = func.jsonb_array_elements(Sentence.words).table_valued("value").alias("w")
        words_count = (
            select(
                Sentence.id.label("sentence_id"),
                func.count().label("word_count")
            )
            .select_from(Sentence)
            .join(w, literal(True))
            .where(Sentence.project_id == project_id)
            .where(w.c.value.op("->>")("subgloss") == bindparam("subgloss_param"))
            .group_by(Sentence.id)
        ).cte("words_count")
        
        # Subquery to count arabic_variations occurrences
        arr = func.jsonb_array_elements(Sentence.arabic_variations).table_valued("value").alias("arr")
        aw = func.jsonb_array_elements(arr.c.value).table_valued("value").alias("aw")
        arabic_count = (
            select(
                Sentence.id.label("sentence_id"),
                func.count().label("arabic_count")
            )
            .select_from(Sentence)
            .join(arr, literal(True))
            .join(aw, literal(True))
            .where(Sentence.project_id == project_id)
            .where(aw.c.value.op("->>")("subgloss") == bindparam("subgloss_param"))
            .group_by(Sentence.id)
        ).cte("arabic_count")
        
        # Main query joining the CTEs
        total_occurrences = (
            func.coalesce(words_count.c.word_count, 0) + 
            func.coalesce(arabic_count.c.arabic_count, 0)
        ).label("occurrences")
        
        stmt = (
            select(
                Sentence.id,
                Sentence.title,
                total_occurrences
            )
            .select_from(Sentence)
            .outerjoin(words_count, Sentence.id == words_count.c.sentence_id)
            .outerjoin(arabic_count, Sentence.id == arabic_count.c.sentence_id)
            .where(Sentence.project_id == project_id)
            .where(total_occurrences > 0)
            .order_by(Sentence.id)
        )
        
        result = await session.execute(stmt, {"subgloss_param": subgloss})
        
        return [
            SentenceListTitleByWordform(id=row[0], title=row[1], occurrences=row[2]) 
            for row in result.all()
        ]

    async def list_sentence_ids_with_unmatched_lexemes(
            self, session: AsyncSession, project_id: UUID,
        ) -> Sequence[UUID]:
        
        # Subquery to check if a sentence has ANY mismatched word
        w = func.jsonb_array_elements(Sentence.words).table_valued("value").alias("w")
        
        wf_identifier = w.c.value.op("->>")("wf_identifier")
        subgloss = w.c.value.op("->>")("subgloss")
        
        # Pre extract lexemes from wf_identifier 
        wf_lexeme = func.regexp_replace(
            func.substring(wf_identifier, r'lex:([^/]+)'),
            r'[ًٌٍَُِّْ-]', # Remove all Arabic vowel markers
            '',
            'g'
        )
        
        # Pre extract base form from subgloss
        subgloss_lexeme = func.regexp_replace(
            func.split_part(
                func.substring(subgloss, r'///(.*)'),
                '-',
                1
            ),
            r'[ًٌٍَُِّْ-]', # Remove all Arabic vowel markers
            '',
            'g'
        )
        
        # Build the mismatch condition
        has_mismatch = exists(
            select(1)
            .select_from(w)
            .where(wf_identifier.contains("lex:"))
            .where(subgloss.contains("///"))
            .where(wf_identifier.isnot(None))
            .where(subgloss.isnot(None))
            .where(wf_lexeme != subgloss_lexeme)
            .where(wf_lexeme != '')
            .where(subgloss_lexeme != '')
            .correlate(Sentence)
        )
        
        stmt = (
            select(Sentence.id)
            .where(Sentence.project_id == project_id)
            .where(has_mismatch)
            .order_by(Sentence.id)
        )
        
        result = await session.execute(stmt)
        return [row[0] for row in result.all()]

    async def list_minimal_by_project(
        self, session: AsyncSession, sentence_project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[SentenceListItem]:
        stmt = (
            select(
                Sentence.id,
                Sentence.title,
                SentenceFlag.id.label("flag_id"),
                SentenceFlag.name.label("flag_name"),
            )
            .outerjoin(SentenceFlag, Sentence.flag_id == SentenceFlag.id)
            .where(Sentence.project_id == sentence_project_id)
            .order_by(Sentence.id)
            .offset(offset)
        )
        if limit is not None:
            stmt = stmt.limit(limit)

        rows = (await session.execute(stmt)).mappings().all()
        return [
            SentenceListItem(
                id=row["id"],
                title=row["title"],
                flag_id=row["flag_id"],
                flag_name=row["flag_name"],
            )
            for row in rows
        ]

    async def get_with_content(self, session: AsyncSession, sentence_id: UUID) -> Sentence:
        stmt = (
            select(Sentence)
            .where(Sentence.id == sentence_id)
            .options(
                joinedload(Sentence.flag),
                joinedload(Sentence.learning_concepts).joinedload(LearningConcept.latest_version),
                joinedload(Sentence.concept_associations),
            )
        )
        return await self.get_unique(session, stmt)

    async def update_sentence_title(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceTitleUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def update_sentence_flag(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceFlagUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def update_sentence_words(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceWordsUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def bulk_replace_wordforms(
        self,
        session: AsyncSession,
        project_id: UUID,
        sentence_ids: list[UUID],
        old_wordform: str,
        new_wordform: str,
    ) -> int:
        """
        Replace all occurrences of old_wordform with new_wordform 
        across specified sentences. Returns count of updated sentences.
        """
        
        stmt = text("""
            UPDATE sentence
            SET
                words = COALESCE((
                    SELECT jsonb_agg(
                        CASE
                            WHEN elem->>'wf_identifier' = :old_wordform
                            THEN elem || jsonb_build_object('wf_identifier', :new_wordform)
                            ELSE elem
                        END
                    )
                    FROM jsonb_array_elements(COALESCE(words, '[]'::jsonb)) AS elem
                ), '[]'::jsonb),

                arabic_variations = COALESCE((
                    SELECT jsonb_agg(
                        CASE
                            WHEN arr_elem IS NULL THEN arr_elem
                            ELSE (
                                SELECT jsonb_agg(
                                    CASE
                                        WHEN inner_elem->>'wf_identifier' = :old_wordform
                                        THEN inner_elem || jsonb_build_object('wf_identifier', :new_wordform)
                                        ELSE inner_elem
                                    END
                                )
                                FROM jsonb_array_elements(COALESCE(arr_elem, '[]'::jsonb)) AS inner_elem
                            )
                        END
                    )
                    FROM jsonb_array_elements(COALESCE(arabic_variations, '[]'::jsonb)) AS arr_elem
                ), '[]'::jsonb)
            WHERE id = ANY(:sentence_ids)
            AND project_id = :project_id
            AND (
                COALESCE(words, '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('wf_identifier', :old_wordform))
                OR COALESCE(arabic_variations, '[]'::jsonb) @> jsonb_build_array(
                    jsonb_build_array(jsonb_build_object('wf_identifier', :old_wordform))
                )
            )
        """)

        stmt = stmt.bindparams(
            bindparam("old_wordform", type_=String()),
            bindparam("new_wordform", type_=String()),
            bindparam("project_id", type_=pg.UUID()),
            bindparam("sentence_ids", type_=pg.ARRAY(pg.UUID())),
        )
            
        result = await session.execute(
            stmt,
            {
                "sentence_ids": sentence_ids,
                "project_id": project_id,
                "old_wordform": old_wordform,
                "new_wordform": new_wordform,
            }
        )
        
        return result.rowcount or 0


    async def bulk_replace_subglosses(
        self,
        session: AsyncSession,
        project_id: UUID,
        sentence_ids: list[UUID],
        old_subgloss: str,
        new_subgloss: str,
    ) -> int:
        """
        Replace all occurrences of old_subgloss with new_subgloss 
        across specified sentences. Returns count of updated sentences.
        """

        stmt = text("""
            UPDATE sentence
            SET
                words = COALESCE((
                    SELECT jsonb_agg(
                        CASE 
                            WHEN elem->>'subgloss' = :old_subgloss 
                            THEN elem || jsonb_build_object('subgloss', :new_subgloss)
                            ELSE elem
                        END
                    )
                    FROM jsonb_array_elements(COALESCE(words, '[]'::jsonb)) AS elem
                ), '[]'::jsonb),
                arabic_variations = COALESCE((
                    SELECT jsonb_agg(
                        CASE
                            WHEN arr_elem IS NULL THEN arr_elem
                            ELSE (
                                SELECT jsonb_agg(
                                    CASE
                                        WHEN inner_elem->>'subgloss' = :old_subgloss
                                        THEN inner_elem || jsonb_build_object('subgloss', :new_subgloss)
                                        ELSE inner_elem
                                    END
                                )
                                FROM jsonb_array_elements(COALESCE(arr_elem, '[]'::jsonb)) AS inner_elem
                            )
                        END
                    )
                    FROM jsonb_array_elements(COALESCE(arabic_variations, '[]'::jsonb)) AS arr_elem
                ), '[]'::jsonb)
            WHERE id = ANY(:sentence_ids)
            AND project_id = :project_id
            AND (
                COALESCE(words, '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('subgloss', :old_subgloss))
                OR COALESCE(arabic_variations, '[]'::jsonb) @> jsonb_build_array(
                    jsonb_build_array(jsonb_build_object('subgloss', :old_subgloss))
                )
            )
        """)

        stmt = stmt.bindparams(
            bindparam("old_subgloss", type_=String()),
            bindparam("new_subgloss", type_=String()),
            bindparam("project_id", type_=pg.UUID()),
            bindparam("sentence_ids", type_=pg.ARRAY(pg.UUID())),
        )

        result = await session.execute(
            stmt,
            {
                "sentence_ids": sentence_ids,
                "project_id": project_id,
                "old_subgloss": old_subgloss,
                "new_subgloss": new_subgloss,
            }
        )

        return result.rowcount or 0

    async def update_sentence_english_variations(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceEnglishVariationsUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def update_sentence_arabic_variations(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceArabicVariationsUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def update_sentence_dialogs(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceDialogsUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def update_sentence_linked_topics(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceLinkedTopicsUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def update_sentence_external_id(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceExternalIdUpdate
    ) -> Sentence:
        stmt = (
            update(Sentence)
            .where(Sentence.id == sentence_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(Sentence)
        )
        return await self.update_one(session, stmt)

    async def add_concept_association(self, session: AsyncSession, data: SentenceConceptAssociationCreate) -> None:
        # Check if association already exists
        existing_stmt = select(SentenceConceptAssociation).where(
            SentenceConceptAssociation.sentence_id == data.sentence_id,
            SentenceConceptAssociation.concept_id == data.concept_id,
        )
        existing = await session.execute(existing_stmt)

        if not existing.scalar_one_or_none():
            # Create new association
            association = SentenceConceptAssociation(
                sentence_id=data.sentence_id, concept_id=data.concept_id, frequency=data.frequency
            )
            session.add(association)

    async def update_concept_association_frequency(
        self, session: AsyncSession, sentence_id: UUID, concept_id: UUID, frequency: int
    ) -> SentenceConceptAssociation:
        stmt = (
            update(SentenceConceptAssociation)
            .where(
                SentenceConceptAssociation.sentence_id == sentence_id,
                SentenceConceptAssociation.concept_id == concept_id,
            )
            .values(frequency=frequency)
            .returning(SentenceConceptAssociation)
        )
        return await self.update_one(session, stmt)

    async def remove_concept_association(self, session: AsyncSession, sentence_id: UUID, concept_id: UUID) -> None:
        stmt = delete(SentenceConceptAssociation).where(
            SentenceConceptAssociation.sentence_id == sentence_id, SentenceConceptAssociation.concept_id == concept_id
        )
        await session.execute(stmt)
