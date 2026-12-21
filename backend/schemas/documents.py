from pydantic import BaseModel, ConfigDict
from typing import Optional, Any
from datetime import datetime

class TaskStatusRead(BaseModel):
    id: str
    celery_task_id: Optional[str] = None
    status: str
    source_type: str
    source_uri: str
    result_data: Optional[Any] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
