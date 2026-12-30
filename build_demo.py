"""Rebuild the offline demo using only bundled fictional fixtures."""
import json
from pathlib import Path

from tracedesk.check import analyse, parse_csv
from tracedesk.evaluation import evaluation_suite

ROOT = Path(__file__).resolve().parent


def snapshot(name):
    text = (ROOT / "examples" / name).read_text(encoding="utf-8")
    rows = parse_csv(text)
    # Display only IDs, row numbers and the field needed to explain each issue.
    return dict(name=name, rows=[dict(line=r[0], key=r[1]) for r in rows], **analyse(text))


def render_demo():
    data = [snapshot(name) for name in ("import.csv", "corrected.csv")]
    web = ROOT / "web"
    template = (web / "template.html").read_text(encoding="utf-8")
    styles = (web / "dashboard.css").read_text(encoding="utf-8")
    offline = (web / "offline.js").read_text(encoding="utf-8")
    for tag, payload in (("/*REPORTS*/", data), ("/*SUITE*/", evaluation_suite())):
        safe_json = json.dumps(payload, ensure_ascii=True).replace("<", "\\u003c")
        offline = offline.replace(tag, safe_json)
    html = template.replace('<link rel="stylesheet" href="/assets/dashboard.css">',
                            f"<style>\n{styles}</style>")
    for name in ("analytics.js", "assistant.js", "evaluation.js", "dashboard.js"):
        script = (web / name).read_text(encoding="utf-8")
        html = html.replace(f'<script src="/assets/{name}"></script>',
                            f"<script>\n{script}</script>")
    html = html.replace('<script src="/assets/live.js"></script>',
                        "<script>\n" + offline + "</script>")
    return html


if __name__ == "__main__":
    (ROOT / "demo.html").write_text(render_demo(), encoding="utf-8")
