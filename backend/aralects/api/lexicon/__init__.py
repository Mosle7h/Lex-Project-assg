from fastapi import APIRouter

from .lexicon_project_router import router as lexicon_project_router
from .lexicon_root_router import router as lexicon_root_router
from .lexicon_lexeme_router import router as lexicon_lexeme_router
from .lexicon_inflection_router import router as lexicon_inflection_router
from .lexicon_import_router import router as lexicon_import_router

lexicon_router = APIRouter()

lexicon_router.include_router(lexicon_project_router)
lexicon_router.include_router(lexicon_root_router)
lexicon_router.include_router(lexicon_lexeme_router)
lexicon_router.include_router(lexicon_inflection_router)
lexicon_router.include_router(lexicon_import_router)
__all__ = ["lexicon_router"]
