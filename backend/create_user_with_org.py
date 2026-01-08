import asyncio
from uuid import UUID

import typer

from aralects.models.user.schema import UserCreatePlainPassword
from aralects.repositories.base import managed_session
from aralects.repositories.organization import OrganizationRepository, UserOrganizationRepository
from aralects.repositories.user import UserRepository

app = typer.Typer()


async def _create_user_with_org(*, name: str, email: str, password: str, organization_id: str) -> None:
    """Create a new user in the database."""
    user_repo = UserRepository()
    organization_repo = OrganizationRepository()
    user_organization_repo = UserOrganizationRepository()
    user_data = UserCreatePlainPassword(name=name, email=email, password=password)
    try:
        async with managed_session() as session:
            organization = await organization_repo.get_by_uuid(session, UUID(organization_id))
            user = await user_repo.create_user(session, user_data)
            await user_organization_repo.add_member(session, user.id, organization.id, role="user")
            await user_repo.update_active_organization(session, user.id, organization.id)
            print("✅ User created successfully with organization access!")
            print(f"   ID: {user.id}")
            print(f"   Name: {user.name}")
            print(f"   Email: {user.email}")
            print(f"   Organization: {organization.name}")
            print(f"   Created at: {user.created_at}")

    except Exception as e:
        print(f"❌ Error creating user with organization access: {e}")
        raise e


@app.command()
def create_user_with_org(
    name: str = typer.Option(..., help="User's full name"),
    email: str = typer.Option(..., help="User's email address"),
    password: str = typer.Option(..., help="User's password"),
    organization_id: str = typer.Option(..., help="Organization's ID"),
) -> None:
    """Create a new user in the database."""
    asyncio.run(_create_user_with_org(name=name, email=email, password=password, organization_id=organization_id))


if __name__ == "__main__":
    app()
