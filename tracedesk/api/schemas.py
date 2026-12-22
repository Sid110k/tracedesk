"""Public JSON responses, also used to generate the interactive API docs."""
from typing import Literal

from pydantic import BaseModel


class Health(BaseModel):
    status: Literal["ok"]


class Issue(BaseModel):
    code: str
    title: str
    lines: list[int]
    evidence: str
    reason: str
    action: str


class Report(BaseModel):
    total: int
    held: int
    ready: int
    cases: list[Issue]


class Error(BaseModel):
    detail: str
