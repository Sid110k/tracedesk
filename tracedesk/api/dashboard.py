"""Serve the review screen and its two fictional inputs from the API origin."""
from pathlib import Path

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from tracedesk.evaluation import evaluation_suite

ROOT = Path(__file__).resolve().parents[2]
router = APIRouter(include_in_schema=False)


@router.get("/")
def dashboard() -> FileResponse:
    return FileResponse(ROOT / "web" / "template.html")


@router.get("/assets/{name}")
def asset(name: str) -> FileResponse:
    if name not in {"analytics.js", "assistant.js", "evaluation.js", "dashboard.css", "dashboard.js", "live.js"}:
        raise HTTPException(404, "Unknown asset.")
    return FileResponse(ROOT / "web" / name)


@router.get("/examples/{name}")
def sample(name: str) -> FileResponse:
    if name not in {"import.csv", "corrected.csv"}:
        raise HTTPException(404, "Unknown sample.")
    return FileResponse(ROOT / "examples" / name, media_type="text/csv")


@router.get("/evaluation.json")
def evaluation_data() -> dict:
    """Only bundled fictional cases. No query or upload data is needed."""
    return evaluation_suite()
