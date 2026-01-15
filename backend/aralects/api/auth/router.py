from datetime import timedelta
import os
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import OAuth2PasswordRequestForm

from aralects.utils.auth import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    UNAUTHORIZED_EXCEPTION,
    authenticate_user,
    create_access_token,
)
from aralects.models.user.schema import Token
from aralects.repositories.base import AsyncSession, get_session


router = APIRouter(prefix="/auth", tags=["auth"], responses={401: {"description": "Incorrect username or password"}})

# Treat anything except explicit "production" as dev-friendly
ENVIRONMENT = os.getenv("ENVIRONMENT", "development").lower()
IS_DEV = ENVIRONMENT != "production"


@router.post("/token")
async def login_for_access_token(
    session: Annotated[AsyncSession, Depends(get_session)],
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
) -> Token:
    user = await authenticate_user(session, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(data={"sub": user.email}, expires_delta=access_token_expires)
    return Token(access_token=access_token, token_type="bearer")


@router.post("/login")
async def cookie_login(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    response: Response,
    session: Annotated[AsyncSession, Depends(get_session)],
) -> dict:
    user = await authenticate_user(session, form_data.username, form_data.password)
    if user is None:
        raise UNAUTHORIZED_EXCEPTION

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(data={"sub": user.email}, expires_delta=access_token_expires)

    # IMPORTANT:
    # - secure must be False on http://localhost or browser/curl won't send cookie back
    # - samesite helps browser accept cookie behavior
    response.set_cookie(
        key="Authorization",
        value=access_token,
        httponly=True,
        secure=not IS_DEV,
        samesite="lax",
        path="/",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )

    return {"message": "Logged in successfully"}


@router.post("/logout")
async def logout(response: Response) -> Response:
    response.status_code = 200
    # Use same cookie attributes when deleting to ensure browser removes it
    response.delete_cookie(
        key="Authorization",
        path="/",
        samesite="lax",
        secure=not IS_DEV,
        httponly=True,
    )
    return response
