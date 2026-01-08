import asyncio

import typer

from aralects.models.user.schema import UserCreatePlainPassword
from aralects.repositories.base import managed_session
from aralects.repositories.user import UserRepository

app = typer.Typer()


async def _create_user(*, name: str, email: str, password: str) -> None:
    """Create a new user in the database."""
    user_repo = UserRepository()
    user_data = UserCreatePlainPassword(name=name, email=email, password=password)
    try:
        async with managed_session() as session:
            user = await user_repo.create_user(session, user_data)
            print("✅ User created successfully!")
            print(f"   ID: {user.id}")
            print(f"   Name: {user.name}")
            print(f"   Email: {user.email}")
            print(f"   Created at: {user.created_at}")

    except Exception as e:
        print(f"❌ Error creating user: {e}")
        raise e


@app.command()
def create_user(
    name: str = typer.Option(..., help="User's full name"),
    email: str = typer.Option(..., help="User's email address"),
    password: str = typer.Option(..., help="User's password"),
) -> None:
    """Create a new user in the database."""
    asyncio.run(_create_user(name=name, email=email, password=password))


if __name__ == "__main__":
    app()
