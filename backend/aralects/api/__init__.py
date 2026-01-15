from aralects.api.ai.router import router as ai_router
from aralects.api.auth.router import router as auth_router
from aralects.api.language_phrase.language_phrase_router import router as language_phrase_router
from aralects.api.language_phrase.phrase_flag_router import router as phrase_flag_router
from aralects.api.language_phrase.phrase_group_router import router as phrase_group_router
from aralects.api.language_phrase.phrase_project_router import router as phrase_project_router
from aralects.api.learning_concept.concept_flag_router import router as concept_flag_router
from aralects.api.learning_concept.concept_group_router import router as concept_group_router
from aralects.api.learning_concept.concept_project_router import router as concept_project_router
from aralects.api.learning_concept.learning_concept_router import router as learning_concept_router
from aralects.api.organization.router import router as organization_router
from aralects.api.sentence.sentence_flag_router import router as sentence_flag_router
from aralects.api.sentence.sentence_project_router import router as sentence_project_router
from aralects.api.sentence.sentence_router import router as sentence_router
from aralects.api.user.router import router as user_router
from .lexicon import lexicon_router



__all__ = [
    "ai_router",
    "auth_router",
    "language_phrase_router",
    "phrase_flag_router",
    "phrase_group_router",
    "phrase_project_router",
    "concept_flag_router",
    "concept_group_router",
    "concept_project_router",
    "learning_concept_router",
    "organization_router",
    "sentence_flag_router",
    "sentence_project_router",
    "sentence_router",
    "user_router",
]
