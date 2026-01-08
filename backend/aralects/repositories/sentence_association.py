from __future__ import annotations

from aralects.models.sentences.model import SentenceConceptAssociation
from aralects.models.sentences.schema import (
    SentenceConceptAssociationCreate,
    SentenceConceptAssociationUpdate,
)
from aralects.repositories.base import BaseRepository


class SentenceConceptAssociationRepository(
    BaseRepository[SentenceConceptAssociation, SentenceConceptAssociationCreate, SentenceConceptAssociationUpdate]
):
    @property
    def model(self) -> type[SentenceConceptAssociation]:
        return SentenceConceptAssociation


