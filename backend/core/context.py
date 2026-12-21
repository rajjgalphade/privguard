from contextvars import ContextVar
from typing import Optional

# Tracks the current tenant ID for the lifetime of a request
current_tenant_id: ContextVar[Optional[str]] = ContextVar("current_tenant_id", default=None)

# Tracks the current user ID for the lifetime of a request
current_user_id: ContextVar[Optional[str]] = ContextVar("current_user_id", default=None)
