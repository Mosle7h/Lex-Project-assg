import asyncio
from uuid import UUID

import typer

from aralects.repositories.base import managed_session
from aralects.repositories.concept_project import ConceptProjectRepository
from aralects.repositories.learning_concept import LearningConceptRepository
from aralects.repositories.concept_version import ConceptVersionRepository


app = typer.Typer(help="Utilities for undoing concept project imports")


async def _undo_latest_versions(*, project_id: UUID, dry_run: bool) -> None:
    project_repo = ConceptProjectRepository()
    concept_repo = LearningConceptRepository()
    version_repo = ConceptVersionRepository()

    async with managed_session() as session:
        # Ensure project exists and get basic info
        project = await project_repo.get_by_uuid(session, project_id)
        print(f"Project: {project.name} ({project.id})")

        # Fetch all concepts in project
        concepts = await concept_repo.list_by_project(session, project_id)
        print(f"Found {len(concepts)} concepts in project")
        if not concepts:
            return

        deleted_count = 0
        errors_count = 0

        for concept in concepts:
            try:
                latest = await version_repo.get_latest_version(session, concept.id)
                if dry_run:
                    print(
                        f"DRY RUN - Would delete latest version v{latest.version_id} for concept {concept.id}: '{latest.name}'"
                    )
                else:
                    deleted = await version_repo.delete_latest_version(session, concept.id)
                    print(f"Deleted latest version v{deleted.version_id} for concept {concept.id}: '{deleted.name}'")
                    deleted_count += 1
            except Exception as e:
                print(f"❌ Failed for concept {concept.id}: {e}")
                errors_count += 1

        if dry_run:
            print("Dry run complete. No changes were committed.")
        else:
            print(f"Done. Deleted {deleted_count} versions. Errors: {errors_count}.")


@app.command()
def undo(
    project_id: UUID = typer.Argument(..., help="Concept project UUID"),
    dry_run: bool = typer.Option(False, help="Print actions without deleting"),
) -> None:
    """Delete the latest version for every concept in the given project."""
    asyncio.run(_undo_latest_versions(project_id=project_id, dry_run=dry_run))


if __name__ == "__main__":
    app()
