from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class OrganizationBase(BaseModel):
    name: str = Field(..., max_length=255)


class OrganizationCreate(OrganizationBase): ...


class OrganizationUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class OrganizationRead(OrganizationBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class UserOrganizationBase(BaseModel):
    user_id: UUID
    organization_id: UUID
    role: str = Field(default="user", max_length=50)


class UserOrganizationCreate(UserOrganizationBase): ...


class UserOrganizationUpdate(BaseModel):
    role: str | None = Field(None, max_length=50)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class UserOrganizationRead(UserOrganizationBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class OrganizationMemberRead(BaseModel):
    user_id: UUID
    organization_id: UUID
    role: str
    user_email: str
    user_name: str
    created_at: datetime


class AddMemberRequest(BaseModel):
    user_email: str = Field(..., description="Email of user to add")


class UpdateMemberRoleRequest(BaseModel):
    role: str = Field(..., description="Role: 'admin' or 'user'")


class ActiveOrganizationUpdate(BaseModel):
    organization_id: UUID
