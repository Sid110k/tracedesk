"""Supply fixed fictional reports and separately authored reference answers."""
import json
from pathlib import Path

from .check import analyse

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = {
    "import": ROOT / "examples/import.csv",
    "corrected": ROOT / "examples/corrected.csv",
    "overlap": ROOT / "evaluation/overlap.csv",
    "tie": ROOT / "evaluation/tie.csv",
    "combined": ROOT / "evaluation/combined.csv",
}


def evaluation_suite():
    suite = json.loads((ROOT / "evaluation/cases.json").read_text(encoding="utf-8"))
    reports = {}
    for name, path in FIXTURES.items():
        report = analyse(path.read_text(encoding="utf-8"))
        # Answers need check descriptions and line numbers, never field values.
        for issue in report["cases"]:
            issue.pop("evidence")
        reports[name] = report
    variants = {
        group: json.loads((ROOT / "evaluation" / f"{group}.json").read_text(encoding="utf-8"))
        for group in ("wording", "holdout")
    }
    return {**suite, "reports": reports, "variants": variants}


if __name__ == "__main__":
    print(json.dumps(evaluation_suite()))
