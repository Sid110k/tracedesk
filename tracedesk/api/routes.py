"""Translate HTTP uploads into calls to the existing checker."""
import csv
from time import perf_counter_ns

from fastapi import APIRouter, HTTPException, Request, Response, UploadFile
from fastapi.concurrency import run_in_threadpool

from tracedesk.check import analyse

from .schemas import Error, Health, Report
from .uploads import MAX_FILE_BYTES

router = APIRouter()


@router.get("/health")
def health() -> Health:
    return Health(status="ok")


def timed_analysis(text: str) -> tuple[dict, float]:
    """Measure just the checker, excluding HTTP and thread-pool queue time."""
    start = perf_counter_ns()
    report = analyse(text)
    return report, (perf_counter_ns() - start) / 1_000_000


@router.post(
    "/api/v1/validate",
    responses={
        200: {"headers": {"Server-Timing": {
            "description": "Checker duration in milliseconds, e.g. validate;dur=1.234",
            "schema": {"type": "string"},
        }}},
        400: {"model": Error, "description": "Malformed CSV or multipart request"},
        413: {"model": Error, "description": "Upload too large"},
        415: {"model": Error, "description": "Expected a .csv filename"},
        422: {"model": Error, "description": "Expected one file upload"},
    },
)
async def validate(request: Request, response: Response, file: UploadFile) -> Report:
    """Check one UTF-8 CSV (up to 1 MiB). Held records are part of a successful report."""
    # FastAPI has already parsed the form. Reject extra parts instead of silently
    # reporting on just the last file when multiple batches are submitted.
    form = await request.form()
    if len(form.multi_items()) != 1:
        raise HTTPException(422, "Upload exactly one file in the 'file' field.")
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(415, "The filename must end in .csv.")

    data = await file.read(MAX_FILE_BYTES + 1)
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(413, "The CSV exceeds 1 MiB.")
    if not data:
        raise HTTPException(400, "The CSV is empty.")
    if b"\x00" in data:
        raise HTTPException(400, "The CSV contains a null byte.")

    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(400, "The CSV must be encoded as UTF-8.") from exc

    try:
        report, elapsed_ms = await run_in_threadpool(timed_analysis, text)
    except (ValueError, csv.Error) as exc:
        raise HTTPException(400, str(exc)) from exc
    response.headers["Server-Timing"] = f"validate;dur={elapsed_ms:.3f}"
    return Report(**report)
