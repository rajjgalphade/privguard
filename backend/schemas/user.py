from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional

class UserBase(BaseModel):
    email: EmailStr
    is_active: bool = True
    role_id: Optional[str] = None

class UserCreate(UserBase):
    password: str
    organization_id: str

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None
    role_id: Optional[str] = None
    password: Optional[str] = None

class UserRead(UserBase):
    id: str
    organization_id: str
    created_by: Optional[str] = None
    updated_by: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
