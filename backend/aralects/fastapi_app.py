import logging
from typing import Any, AsyncContextManager, Callable, Mapping, Self
import fastapi
from fastapi import Depends, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from aralects.api.ai import ai_router
from aralects.api.auth import auth_router
from aralects.api.language_function import (
    function_project_router,
    language_function_router,
    level_router,
)
from aralects.api.language_phrase import (
    language_phrase_router,
    phrase_flag_router,
    phrase_group_router,
    phrase_project_router,
)
from aralects.api.learning_concept import (
    concept_flag_router,
    concept_group_router,
    concept_project_router,
    learning_concept_router,
)
from aralects.api.organization import organization_router
from aralects.api.sentence import sentence_flag_router, sentence_project_router, sentence_router
from aralects.api.user import user_router

# ✅ ADD THIS
from aralects.api.lexicon import lexicon_router

from aralects.errors import UserFacingError, ValidationError
from aralects.repositories.base import ConstraintViolationError, NotFoundError, NotUniqueError
from aralects.utils.auth import get_current_user

logger = logging.getLogger(__name__)


def handle_exceptions(request: Request, e: Exception) -> JSONResponse:
    if isinstance(e, NotFoundError):
        return JSONResponse(status_code=status.HTTP_404_NOT_FOUND, content={"detail": e.message})
    elif isinstance(e, NotUniqueError):
        return JSONResponse(status_code=status.HTTP_409_CONFLICT, content={"detail": e.message})
    elif isinstance(e, ConstraintViolationError):
        return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content={"detail": str(e)})
    elif isinstance(e, ValidationError):
        return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content={"detail": str(e)})
    elif isinstance(e, UserFacingError):
        return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content={"detail": str(e)})

    logger.exception(e)
    return JSONResponse(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, content={"detail": str(e)})


class App(fastapi.FastAPI):
    def __init__(  # type: ignore[explicit-any]
        self,
        lifespan: Callable[[Self], AsyncContextManager[Mapping[str, Any]]] | None = None,
    ) -> None:
        super().__init__(title="Aralects API", lifespan=lifespan)

        self.add_middleware(
            CORSMiddleware,
            allow_origins=[
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://0.0.0.0:3000",
            ],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

        auth_dependencies: list = [Depends(get_current_user)]

        # Auth-required routes
        self.include_router(concept_project_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(learning_concept_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(concept_group_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(concept_flag_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(phrase_project_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(phrase_flag_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(phrase_group_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(language_phrase_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(language_function_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(sentence_project_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(sentence_flag_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(sentence_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(level_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(function_project_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(organization_router, prefix="/api/v1", dependencies=auth_dependencies)
        self.include_router(ai_router, prefix="/api/v1", dependencies=auth_dependencies)

        # ✅ ADD THIS
        self.include_router(lexicon_router, prefix="/api/v1", dependencies=auth_dependencies)

        # Authless routes
        self.include_router(user_router, prefix="/api/v1")
        self.include_router(auth_router, prefix="/api/v1")

        # Exception handlers
        self.add_exception_handler(NotFoundError, handle_exceptions)
        self.add_exception_handler(NotUniqueError, handle_exceptions)
        self.add_exception_handler(ConstraintViolationError, handle_exceptions)
        self.add_exception_handler(ValidationError, handle_exceptions)
        self.add_exception_handler(UserFacingError, handle_exceptions)
        self.add_exception_handler(Exception, handle_exceptions)
