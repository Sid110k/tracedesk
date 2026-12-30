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


def render_demo():
    data = [snapshot(name) for name in ("import.csv", "corrected.csv")]
    web = ROOT / "web"
    template = (web / "template.html").read_text(encoding="utf-8")
    styles = (web / "dashboard.css").read_text(encoding="utf-8")
    analytics = (web / "analytics.js").read_text(encoding="utf-8")
    renderer = (web / "dashboard.js").read_text(encoding="utf-8")
    offline = (web / "offline.js").read_text(encoding="utf-8")
    safe_json = json.dumps(data, ensure_ascii=True).replace("<", "\\u003c")
    html = template.replace('<link rel="stylesheet" href="/assets/dashboard.css">',
                            f"<style>\n{styles}</style>")
    html = html.replace('<script src="/assets/analytics.js"></script>',
                        f"<script>\n{analytics}</script>")
    html = html.replace('<script src="/assets/dashboard.js"></script>',
                        f"<script>\n{renderer}</script>")
    html = html.replace('<script src="/assets/live.js"></script>',
                        "<script>\n" + offline.replace("/*REPORTS*/", safe_json) + "</script>")
    return html


if __name__ == "__main__":
    (ROOT / "demo.html").write_text(render_demo(), encoding="utf-8")
