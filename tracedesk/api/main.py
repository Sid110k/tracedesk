"""Run locally with python -m uvicorn tracedesk.api.main:app."""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .dashboard import router as dashboard_router
from .routes import router
from .schemas import Error
from .uploads import LimitRequestSize

app = FastAPI(title="TraceDesk", version="1.0.0")
app.add_middleware(LimitRequestSize)
app.include_router(router)
app.include_router(dashboard_router)


@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, exc: RequestValidationError) -> JSONResponse:
    # FastAPI's default validation response can include the submitted field value.
    error = Error(detail="Upload exactly one file in the 'file' field.")
    return JSONResponse(status_code=422, content=error.model_dump())
