import asyncio

import typer

from aralects.models.organization.schema import OrganizationCreate
from aralects.repositories.base import managed_session
from aralects.repositories.organization import OrganizationRepository

app = typer.Typer()


async def _create_org(*, name: str) -> None:
    """Create a new organization in the database."""
    org_repo = OrganizationRepository()
    org_data = OrganizationCreate(name=name)
    try:
        async with managed_session() as session:
            org = await org_repo.create(session, org_data)
            print("✅ Organization created successfully!")
            print(f"   ID: {org.id}")
            print(f"   Name: {org.name}")
            print(f"   Created at: {org.created_at}")

    except Exception as e:
        print(f"❌ Error creating organization: {e}")
        raise e


@app.command()
def create_org(
    name: str = typer.Option(..., help="Organization's name"),
) -> None:
    """Create a new organization in the database."""
    asyncio.run(_create_org(name=name))


if __name__ == "__main__":
    app()
