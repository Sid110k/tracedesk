# TraceDesk

**Find problem records before a CRM import.** TraceDesk checks a customer CSV, groups related errors, and shows which lines need a human decision. It leaves the original file untouched.

[Open the sample data](examples/import.csv) · [Read the SQL checks](tracedesk/checks.sql) · [See the tests](tests/test_checks.py)

## Try the demo

Download [demo.html](demo.html) and open it in a browser. Select **Duplicate customer ID** to see why lines 3 and 8 are both on hold. Click **Save review notes** to download a handover note, then select **Corrected file** to compare the results.

The demo contains two precomputed reports from fictional records. The Python tool below checks other files.

| Sample | Records | Ready | On hold | Issues |
| --- | ---: | ---: | ---: | ---: |
| [Original](examples/import.csv) | 12 | 8 | 4 | 3 |
| [Corrected](examples/corrected.csv) | 12 | 12 | 0 | 0 |

## Why three issues hold four records

1. Lines 3 and 8 contain `C102` and `c102`. With case-insensitive keys, either record could overwrite the other. The checker holds both. The corrected sample assigns line 8 a different, fictional key.
2. Line 9 has a blank email. The corrected sample supplies one.
3. Line 11 names a team outside the directory. The corrected sample assigns South.

A reviewer needs to verify all corrections against the source. The tool never merges, deletes or imports records.

## Run locally

Use Python 3.10 or later with SQLite support. No package installation, database server or account is required. Run these commands from the folder containing this README.

```sh
python3 -m tracedesk.check examples/import.csv
python3 -m tracedesk.check examples/corrected.csv
python3 -m unittest discover -s tests -v
```

The first command deliberately exits with status 1 because the input contains held rows. The second exits with 0. Unreadable or malformed inputs exit with 2. Use `python3 build_demo.py` to regenerate the two-sample HTML report.

To test another file, place a fictional CSV in a local folder and pass its path to the command. Use UTF-8 and exactly this header.

```csv
customer_id,email,owner
A10,example@example.org,North
```

## How the checks work

[Python](tracedesk/check.py) reads single-line records, preserves physical line numbers and strips extra spaces. It normalises customer IDs to uppercase and team names to title case, then inserts records into an in-memory SQLite database using bound parameters.

[SQL](tracedesk/checks.sql) finds repeated non-empty keys, missing IDs, blank emails and unknown teams. A separate set of line numbers counts each held record once, even when it fails several checks. Issue notes include the relevant lines and a suggested next step.

## Scope

- The team directory contains North, South, East and West. Customer IDs are case-insensitive for this example.
- The email check only tests for a non-empty field. Duplicate detection covers the current file only.
- Rows and reports are held in memory. This prototype suits small files.
- Reports can contain customer IDs and team names. Use synthetic data for demonstrations. Only the two sample files should be used to build the public demo.
