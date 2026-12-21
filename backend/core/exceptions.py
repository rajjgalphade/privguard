class AppException(Exception):
    def __init__(self, message: str, code: str = "INTERNAL_ERROR", status_code: int = 500):
        self.message = message
        self.code = code
        self.status_code = status_code

class NotFoundError(AppException):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message=message, code="NOT_FOUND", status_code=404)

class DuplicateResourceError(AppException):
    def __init__(self, message: str = "Resource already exists"):
        super().__init__(message=message, code="DUPLICATE_RESOURCE", status_code=400)
