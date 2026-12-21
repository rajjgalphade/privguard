from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from sqlalchemy.orm import Session
from database import get_db
from dependencies import require_permission
from schemas.role import RoleCreate, RoleUpdate, RoleRead
from services.role_service import RoleService
from db_models import User

router = APIRouter()


def get_role_service(db: Session = Depends(get_db)) -> RoleService:
    return RoleService(db)


@router.get("/", response_model=List[RoleRead])
def get_roles(
    service: RoleService = Depends(get_role_service),
    current_user: User = Depends(require_permission("roles:read"))
):
    return service.get_roles(organization_id=current_user.organization_id)


@router.get("/{role_id}", response_model=RoleRead)
def get_role(
    role_id: str,
    service: RoleService = Depends(get_role_service),
    current_user: User = Depends(require_permission("roles:read"))
):
    role = service.get_role_by_id(role_id, organization_id=current_user.organization_id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role


@router.post("/", response_model=RoleRead, status_code=status.HTTP_201_CREATED)
def create_role(
    role_in: RoleCreate,
    service: RoleService = Depends(get_role_service),
    current_user: User = Depends(require_permission("roles:write"))
):
    return service.create_role(role_in, organization_id=current_user.organization_id)


@router.patch("/{role_id}", response_model=RoleRead)
def update_role(
    role_id: str,
    role_in: RoleUpdate,
    service: RoleService = Depends(get_role_service),
    current_user: User = Depends(require_permission("roles:write"))
):
    role = service.update_role(role_id, role_in, organization_id=current_user.organization_id)
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    return role


@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_role(
    role_id: str,
    service: RoleService = Depends(get_role_service),
    current_user: User = Depends(require_permission("roles:write"))
):
    if not service.delete_role(role_id, organization_id=current_user.organization_id):
        raise HTTPException(status_code=404, detail="Role not found")
    return None
