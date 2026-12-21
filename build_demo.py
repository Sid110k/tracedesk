"""Rebuild the offline demo using only the two bundled fictional batches."""
import json
from pathlib import Path

from tracedesk.check import analyse, parse_csv

ROOT = Path(__file__).resolve().parent


def snapshot(name):
    text = (ROOT / "examples" / name).read_text(encoding="utf-8")
    rows = parse_csv(text)
    # Display only IDs, row numbers and the field needed to explain each issue.
    return dict(name=name, rows=[dict(line=r[0], key=r[1]) for r in rows], **analyse(text))


if __name__ == "__main__":
    data = [snapshot(name) for name in ("import.csv", "corrected.csv")]
    template = (ROOT / "web" / "template.html").read_text(encoding="utf-8")
    safe_json = json.dumps(data, ensure_ascii=True).replace("<", "\\u003c")
    (ROOT / "demo.html").write_text(template.replace("/*REPORTS*/", safe_json), encoding="utf-8")
