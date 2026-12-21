from typing import List, Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session
from db_models import User, Role
from schemas.user import UserCreate, UserUpdate
from security import get_password_hash


class UserService:
    def __init__(self, db: Session):
        self.db = db

    def get_users(self, organization_id: str, skip: int = 0, limit: int = 50) -> tuple[List[User], int]:
        base = self.db.query(User).filter(User.organization_id == organization_id)
        return base.offset(skip).limit(limit).all(), base.count()

    def get_user_by_id(self, user_id: str, organization_id: str) -> Optional[User]:
        return (
            self.db.query(User)
            .filter(User.id == user_id, User.organization_id == organization_id)
            .first()
        )

    def _validate_role_in_org(self, role_id: Optional[str], organization_id: str) -> None:
        if not role_id:
            return
        role = (
            self.db.query(Role)
            .filter(Role.id == role_id, Role.organization_id == organization_id)
            .first()
        )
        if not role:
            raise HTTPException(status_code=400, detail="Invalid role_id for this organization.")

    def create_user(self, user_in: UserCreate, organization_id: str) -> User:
        self._validate_role_in_org(user_in.role_id, organization_id)
        user_data = user_in.model_dump()
        password = user_data.pop("password")
        user_data["hashed_password"] = get_password_hash(password)
        # Always enforce authenticated tenant's organization_id rather than trusting client body
        user_data["organization_id"] = organization_id
        db_user = User(**user_data)
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        return db_user

    def update_user(self, user_id: str, user_in: UserUpdate, organization_id: str) -> Optional[User]:
        db_user = self.get_user_by_id(user_id, organization_id)
        if not db_user:
            return None

        update_data = user_in.model_dump(exclude_unset=True)
        if "role_id" in update_data:
            self._validate_role_in_org(update_data["role_id"], organization_id)
        if "password" in update_data and update_data["password"]:
            password = update_data.pop("password")
            update_data["hashed_password"] = get_password_hash(password)
        else:
            update_data.pop("password", None)

        for field, value in update_data.items():
            setattr(db_user, field, value)

        self.db.commit()
        self.db.refresh(db_user)
        return db_user

    def delete_user(self, user_id: str, organization_id: str) -> bool:
        db_user = self.get_user_by_id(user_id, organization_id)
        if not db_user:
            return False
        self.db.delete(db_user)
        self.db.commit()
        return True
