from typing import List, Optional
from sqlalchemy.orm import Session
from db_models import Role
from schemas.role import RoleCreate, RoleUpdate


class RoleService:
    def __init__(self, db: Session):
        self.db = db

    def get_roles(self, organization_id: str) -> List[Role]:
        return self.db.query(Role).filter(Role.organization_id == organization_id).all()

    def get_role_by_id(self, role_id: str, organization_id: str) -> Optional[Role]:
        return (
            self.db.query(Role)
            .filter(Role.id == role_id, Role.organization_id == organization_id)
            .first()
        )

    def create_role(self, role_in: RoleCreate, organization_id: str) -> Role:
        data = role_in.model_dump()
        data["organization_id"] = organization_id
        db_role = Role(**data)
        self.db.add(db_role)
        self.db.commit()
        self.db.refresh(db_role)
        return db_role

    def update_role(self, role_id: str, role_in: RoleUpdate, organization_id: str) -> Optional[Role]:
        db_role = self.get_role_by_id(role_id, organization_id)
        if not db_role:
            return None

        update_data = role_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_role, field, value)

        self.db.commit()
        self.db.refresh(db_role)
        return db_role

    def delete_role(self, role_id: str, organization_id: str) -> bool:
        db_role = self.get_role_by_id(role_id, organization_id)
        if not db_role:
            return False
        self.db.delete(db_role)
        self.db.commit()
        return True
