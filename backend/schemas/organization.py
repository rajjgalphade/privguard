from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any

class OrganizationBase(BaseModel):
    name: str
    is_active: bool = True
    retention_policy_json: Optional[Dict[str, Any]] = None
    monthly_quota: int = 100
    scans_used: int = 0

class OrganizationCreate(OrganizationBase):
    pass

class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    is_active: Optional[bool] = None
    retention_policy_json: Optional[Dict[str, Any]] = None
    monthly_quota: Optional[int] = None
    scans_used: Optional[int] = None

class OrganizationRead(OrganizationBase):
    id: str
    created_by: Optional[str] = None
    updated_by: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
