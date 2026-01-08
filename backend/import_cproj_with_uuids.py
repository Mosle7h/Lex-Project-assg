import asyncio
from pathlib import Path
from typing import Annotated
from uuid import UUID

import typer
from fastapi import UploadFile

from aralects.repositories.base import managed_session
from aralects.repositories.concept_flag import ConceptFlagRepository
from aralects.repositories.concept_group import ConceptGroupRepository
from aralects.repositories.concept_project import ConceptProjectRepository
from aralects.repositories.concept_version import ConceptVersionRepository
from aralects.repositories.learning_concept import LearningConceptRepository
from aralects.services.ai_service import AIService
from aralects.services.concept_flag import ConceptFlagService
from aralects.services.concept_group import ConceptGroupService
from aralects.services.concept_project import ConceptProjectService
from aralects.services.learning_concept import LearningConceptService

app = typer.Typer()


async def import_cproj_with_uuids(project_service: ConceptProjectService, upload_file: UploadFile) -> None:
    async with managed_session() as session:
        result = await project_service.create_project(session, "Test Project", None, upload_file, accept_uuids=True)
        print(result.project.id)
        print("Successfully imported project")


@app.command()
def main(file_path: Annotated[Path, typer.Argument(help="File path to the JSON file")]) -> None:
    """Delete the latest version for every concept in the given project."""
    # asyncio.run(_undo_latest_versions(project_id=project_id,))
    concept_repo = LearningConceptRepository()
    version_repo = ConceptVersionRepository()
    ai_service = AIService()
    concept_group_service = ConceptGroupService(group_repo=ConceptGroupRepository())
    flag_repo = ConceptFlagRepository()
    project_service = ConceptProjectService(
        project_repo=ConceptProjectRepository(),
        concept_service=LearningConceptService(
            concept_repo=concept_repo,
            version_repo=version_repo,
            ai_service=ai_service,
            concept_group_service=concept_group_service,
        ),
        flag_service=ConceptFlagService(flag_repo=flag_repo),
    )
    # UploadFile expects a BinaryIO, which is the typed version of the return of open() in binary mode.
    with open(file_path, "rb") as file:
        upload_file = UploadFile(file=file)
        asyncio.run(import_cproj_with_uuids(project_service, upload_file))


if __name__ == "__main__":
    app()
