import logging
from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from jwt.exceptions import InvalidTokenError
from passlib.context import CryptContext
from sqlalchemy import select

from aralects.config import config
from aralects.models.user.model import User
from aralects.repositories.base import AsyncSession, get_session

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 600  # 10 hours

logging.getLogger("passlib").setLevel(logging.ERROR)
logger = logging.getLogger(__name__)


UNAUTHORIZED_EXCEPTION = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "cookie; cookie-name=Authorization"},
)


# https://stackoverflow.com/questions/48408530/what-www-authenticate-header-should-a-http-server-return-in-a-401-response-when
# https://freedium.cfd/https://nilsdebruin.medium.com/fastapi-how-to-add-basic-and-cookie-authentication-a45c85ef47d3
class OAuth2PasswordBearerCookie(OAuth2PasswordBearer):
    async def __call__(self, request: Request) -> str | None:
        authorization = request.cookies.get("Authorization")
        if not authorization:
            if self.auto_error:
                raise UNAUTHORIZED_EXCEPTION
            else:
                return None
        return authorization


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/v1/auth/token")
oauth2_cookie_scheme = OAuth2PasswordBearerCookie(tokenUrl="api/v1/auth/login")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


async def get_user(session: AsyncSession, email: str) -> User | None:
    user = await session.execute(select(User).where(User.email == email))
    user = user.scalar_one_or_none()
    return user


async def authenticate_user(session: AsyncSession, email: str, password: str) -> User | None:
    user = await get_user(session, email)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, config.JWT_SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


# Use oauth2 cookie scheme for the automatic doc generation
async def get_email_from_cookie(token: Annotated[str, Depends(oauth2_cookie_scheme)]) -> str:
    try:
        payload = jwt.decode(token, config.JWT_SECRET_KEY, algorithms=[ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise UNAUTHORIZED_EXCEPTION
        return email
    except InvalidTokenError:
        raise UNAUTHORIZED_EXCEPTION from None


async def get_current_user(
    email: Annotated[str, Depends(get_email_from_cookie)], session: Annotated[AsyncSession, Depends(get_session)]
) -> User:
    # Get the user from the session
    user = await get_user(session, email=email)
    if user is None:
        raise UNAUTHORIZED_EXCEPTION
    return user


async def get_current_user_with_org(
    email: Annotated[str, Depends(get_email_from_cookie)], session: Annotated[AsyncSession, Depends(get_session)]
) -> User:
    """Get current user with active organization loaded."""
    from aralects.repositories.user import UserRepository  # I think this is here to prevent circular import

    user_repo = UserRepository()
    user = await get_user(session, email=email)
    if user is None:
        raise UNAUTHORIZED_EXCEPTION
    user_with_org = await user_repo.get_with_active_org(session, user.id)
    return user_with_org


async def require_active_organization(current_user: Annotated[User, Depends(get_current_user)]) -> UUID:
    """Require user to have an active organization."""

    if not current_user.active_organization_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active organization selected")
    return current_user.active_organization_id


# Old: uses bearer token in header instead of cookie
async def get_current_user_header(
    session: Annotated[AsyncSession, Depends(get_session)], token: Annotated[str, Depends(oauth2_scheme)]
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, config.JWT_SECRET_KEY, algorithms=[ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise credentials_exception
    except InvalidTokenError:
        raise credentials_exception from None
    user = await get_user(session, email)
    if user is None:
        raise credentials_exception
    return user
