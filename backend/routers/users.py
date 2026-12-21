from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from database import get_db
from dependencies import require_permission, get_current_user
from schemas.user import UserCreate, UserUpdate, UserRead
from schemas.pagination import PaginatedResponse
from services.user_service import UserService
from db_models import User

router = APIRouter()


def get_user_service(db: Session = Depends(get_db)) -> UserService:
    return UserService(db)


@router.get("/", response_model=PaginatedResponse[UserRead])
def get_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    service: UserService = Depends(get_user_service),
    current_user: User = Depends(require_permission("users:read"))
):
    items, total = service.get_users(organization_id=current_user.organization_id, skip=skip, limit=limit)
    page = (skip // limit) + 1 if limit > 0 else 1
    return PaginatedResponse(items=items, total=total, page=page, size=limit)


@router.get("/me", response_model=UserRead)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/{user_id}", response_model=UserRead)
def get_user(
    user_id: str,
    service: UserService = Depends(get_user_service),
    current_user: User = Depends(require_permission("users:read"))
):
    user = service.get_user_by_id(user_id, organization_id=current_user.organization_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    user_in: UserCreate,
    service: UserService = Depends(get_user_service),
    current_user: User = Depends(require_permission("users:write"))
):
    return service.create_user(user_in, organization_id=current_user.organization_id)


@router.patch("/{user_id}", response_model=UserRead)
def update_user(
    user_id: str,
    user_in: UserUpdate,
    service: UserService = Depends(get_user_service),
    current_user: User = Depends(require_permission("users:write"))
):
    user = service.update_user(user_id, user_in, organization_id=current_user.organization_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    service: UserService = Depends(get_user_service),
    current_user: User = Depends(require_permission("users:write"))
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account.")
    if not service.delete_user(user_id, organization_id=current_user.organization_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None
