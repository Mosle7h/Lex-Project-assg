from typing import Annotated

from fastapi import APIRouter, Depends

from aralects.models.organization.schema import ActiveOrganizationUpdate
from aralects.models.user.model import User
from aralects.models.user.schema import UserRead  # UserCreatePlainPassword,
from aralects.repositories.base import AsyncSession, get_session
from aralects.repositories.user import UserRepository
from aralects.response_models import SuccessResponse
from aralects.services.organization import OrganizationService
from aralects.utils.auth import get_current_user, get_current_user_header

router = APIRouter(prefix="/user", tags=["user"])


# @router.post("/signup")
# async def register_user(
#     user_data: Annotated[UserCreatePlainPassword, Depends()],
#     user_repo: Annotated[UserRepository, Depends()],
#     session: Annotated[AsyncSession, Depends(get_session)],
# ) -> SuccessResponse[UserRead]:
#     user = await user_repo.create_user(session, user_data)
#     return SuccessResponse(data=user)


@router.get("/me")
async def read_user_me(current_user: Annotated[User, Depends(get_current_user)]) -> SuccessResponse[UserRead]:
    return SuccessResponse(data=UserRead.model_validate(current_user))

from aralects.utils.auth import get_current_user
...
@router.get("/me-header")
async def read_users_me_header(
    current_user: Annotated[User, Depends(get_current_user)],
) -> SuccessResponse[UserRead]:
    return SuccessResponse(data=UserRead.model_validate(current_user))


@router.put("/active-organization")
async def update_active_organization(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    request: ActiveOrganizationUpdate,
    org_service: Annotated[OrganizationService, Depends()],
    user_repo: Annotated[UserRepository, Depends()],
) -> SuccessResponse[UserRead]:
    """Switch user's active organization."""
    # Validate user is member of target org
    await org_service.check_user_access(session, current_user.id, request.organization_id)
    # Update active org
    updated_user = await user_repo.update_active_organization(session, current_user.id, request.organization_id)
    return SuccessResponse(data=UserRead.model_validate(updated_user))
