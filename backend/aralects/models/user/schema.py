from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    name: str = Field(..., max_length=255)


class UserCreatePlainPassword(UserBase):
    password: str = Field(..., min_length=8)


class UserCreate(UserBase):
    hashed_password: str = Field(...)


class UserUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    email: EmailStr | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class UserRead(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str
