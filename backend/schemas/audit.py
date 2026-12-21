from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime

class AuditLogRead(BaseModel):
    id: str
    table_name: str
    record_id: str
    action: str
    old_data: Optional[Dict[str, Any]] = None
    new_data: Optional[Dict[str, Any]] = None
    user_id: Optional[str] = None
    timestamp: datetime
    organization_id: str

    model_config = ConfigDict(from_attributes=True)
