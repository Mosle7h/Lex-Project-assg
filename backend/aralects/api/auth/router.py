from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import OAuth2PasswordRequestForm

from aralects.utils.auth import ACCESS_TOKEN_EXPIRE_MINUTES, UNAUTHORIZED_EXCEPTION, authenticate_user, create_access_token
from aralects.models.user.schema import Token
from aralects.repositories.base import AsyncSession, get_session


router = APIRouter(prefix="/auth", tags=["auth"], responses={401: {"description": "Incorrect username or password"}})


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
    # if user.disabled:
    #     raise HTTPException(
    #         status_code=status.HTTP_401_UNAUTHORIZED,
    #         detail={"message": "E-mail is not verified", "email": user.email},
    #         headers={"WWW-Authenticate": "Bearer"},
    #     )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(data={"sub": user.email}, expires_delta=access_token_expires)
    response.set_cookie(
        key="Authorization",
        value=f"{access_token}",
        httponly=True,  # Important for security
        secure=True,  # Recommended for HTTPS
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # Cookie lifetime in seconds (10 hours)
    )
    return {"message": "Logged in successfully"}


@router.post("/logout")
async def logout(response: Response) -> Response:
    response.status_code = 200
    response.delete_cookie(key="Authorization", secure=True, httponly=True)
    return response
