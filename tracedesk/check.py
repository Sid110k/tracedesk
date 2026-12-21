"""Inspect a CSV without editing it. Run with python3 -m tracedesk.check examples/import.csv."""
import argparse
import csv
import json
import sqlite3
from collections import defaultdict
from contextlib import closing
from io import StringIO
from pathlib import Path

FIELDS = ["customer_id", "email", "owner"]
TEAMS = ("North", "South", "East", "West")
SQL = Path(__file__).with_name("checks.sql").read_text(encoding="utf-8")
GUIDE = {
    "duplicate": (
        "Duplicate customer ID",
        "Two or more records share a key after trimming spaces and ignoring case.",
        "Check each record against the source system. Confirm the right ID before merging or reassigning anything.",
    ),
    "missing_id": (
        "Missing customer ID",
        "The import needs a stable key to match this record to a customer.",
        "Recover the ID from the source system. Keep the record on hold if the ID is unknown.",
    ),
    "missing_email": (
        "Missing email",
        "The contact has no email address. This import requires one for each customer.",
        "Ask the record owner to check the source. Never invent an address to pass validation.",
    ),
    "owner": (
        "Unknown team",
        "The assigned team is missing or does not appear in the team directory.",
        "Confirm the assignment with the account owner. Valid teams are North, South, East and West.",
    ),
}


def parse_csv(text):
    reader = csv.reader(StringIO(text.lstrip("\ufeff"), newline=""), strict=True)
    if next(reader, None) != FIELDS:
        raise ValueError("Expected header: " + ",".join(FIELDS))
    rows = []
    for row in reader:
        if not row:
            continue
        if len(row) != 3 or any("\n" in v or "\r" in v for v in row):
            raise ValueError(f"Line {reader.line_num} needs three single-line fields.")
        key, email, owner = (v.strip() for v in row)
        rows.append((reader.line_num, key.upper(), email, owner.title()))
    if not rows:
        raise ValueError("The file contains no records.")
    return rows


def analyse(text):
    rows = parse_csv(text)
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("CREATE TABLE records(line INTEGER PRIMARY KEY, customer_id TEXT, email TEXT, owner TEXT)")
        db.execute("CREATE TABLE teams(name TEXT PRIMARY KEY)")
        db.executemany("INSERT INTO teams VALUES (?)", [(team,) for team in TEAMS])
        db.executemany("INSERT INTO records VALUES (?,?,?,?)", rows)
        issues = list(db.execute(SQL))

    groups = defaultdict(list)
    for line, issue, evidence in issues:
        groups[issue, evidence].append(line)
    cases = []
    for (issue, evidence), lines in groups.items():
        title, reason, action = GUIDE[issue]
        cases.append(dict(code=issue, title=title, lines=lines, evidence=evidence,
                          reason=reason, action=action))
    # A row with two defects must only count once in the hold total.
    held = len({line for line, _, _ in issues})
    return dict(total=len(rows), held=held, ready=len(rows) - held, cases=cases)


def main():
    parser = argparse.ArgumentParser(description="Check customer records before importing them.")
    parser.add_argument("csv_file", type=Path)
    args = parser.parse_args()
    try:
        report = analyse(args.csv_file.read_text(encoding="utf-8"))
    except (OSError, ValueError, csv.Error) as err:
        parser.error(str(err))
    print(json.dumps(report, indent=2))
    return 1 if report["held"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
