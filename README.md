# TraceDesk

**Find problem records before a CRM import.** TraceDesk checks a customer CSV, groups related errors, and shows which lines need a human decision. It leaves the original file untouched.

[Open the sample data](examples/import.csv) · [Read the SQL checks](tracedesk/checks.sql) · [See the tests](tests) · [Run the dashboard](#run-the-dashboard-and-api-on-macos)

## Try a CSV

Start the [local dashboard](#run-the-dashboard-and-api-on-macos) and open [TraceDesk](http://127.0.0.1:8000/). The original sample runs automatically. Select **Duplicate customer ID** to inspect lines 3 and 8. Select **Save review notes** to download a text file for the selected issue. Switch to **Corrected sample** to run the checks again.

Select **Upload CSV** to check your own fictional file. The dashboard sends it immediately to the local server. If the file is rejected, the previous results disappear and an error explains what to check. Fix the source copy and upload it again, even if its name is unchanged.

## Ask TraceDesk

Try **Ask TraceDesk** in the local dashboard or the standalone demo. Choose an example or type one short English question and press Enter. On the original sample, try these questions.

| Question | What to look for |
|---|---|
| Why are records on hold? | Four records on lines 3, 8, 9 and 11 fail three checks across the file. |
| What should I fix first? | Resolving duplicate IDs could raise readiness from 8/12 to 10/12. Verify both IDs against the source. |
| Explain line 9 | The email is missing. Ask the record owner to check the source. |
| Are the emails invalid? | The assistant cannot verify email validity. The checker only flags empty values. |

Switch to **Corrected sample**. The question and answer clear. Asking about duplicates now returns zero affected records. The assistant uses the current validation result even if you have selected hypothetical fixes.

### How the assistant works

[The classifier](web/assistant.js) runs in the browser. At startup it builds a nearest-neighbour model from labelled English examples. It represents a question with binary term frequencies and inverse document frequency (TF-IDF), then compares it to examples using cosine similarity. The highest scoring intent selects a response template. The model also includes examples of unsupported questions. An explicit CSV line request uses a direct lookup.

The checker supplies the counts, reported line numbers, reasons and next steps. [The same projection logic](web/analytics.js) powers both **Compare fixes** and the recommendation. An issue that affects many rows may release none if the same rows also fail another check. Each recommendation assumes you correct the selected issue everywhere without introducing new errors.

- Questions stay in the browser. TraceDesk makes no model API call, saves no question history and has no write access to your CRM. The live dashboard still sends the CSV to your local validation server.
- This is a small text classifier with fixed response templates. It handles one question at a time and has no conversational memory. It cannot retrieve customer details, validate email addresses or answer questions about historical uploads.
- Unknown terms, conflicting fields, weak matches and close scores can trigger a refusal. A match needs at least 0.62 cosine similarity and a gap of at least 0.08 over the next intent. These prototype thresholds still need independent evaluation. Unfamiliar wording can produce a refusal or a wrong match.
- A missing line in the issue list does not prove that a row passed. CSV files can contain blank lines. Ask about a line shown in **Issues to review**.

## Evaluate AI reliability

Under **Ask TraceDesk**, open **AI reliability**, choose a **Question set** and select **Run evaluation**. Expand a case to compare the expected and actual responses. **Download JSON** saves the entire selected set. Evaluation uses five fictional CSV fixtures and leaves your upload and question unchanged.

The assistant now recognises “good to go” as a readiness question and “Which fix would unblock the most rows?” as a request to prioritise corrections. It matches all 36 original checks, up from 33. Those questions helped guide development.

Choose **Fresh questions (20)** to see how the revised assistant handled unfamiliar wording. It matched 16 of 20 cases, up from 8. It answered 10 questions correctly, correctly declined six unsupported requests and missed four answerable questions. These small sets use the same fictional reports and have no independent review.

[Inspect the original questions](evaluation/cases.json) · [Read the scoring method and failure analysis](evaluation/README.md)

Run any set from the repository root without a server. Add `--json` to print the full report.

```sh
node evaluate.js --set original
node evaluate.js --set wording
node evaluate.js --set holdout
```

## Compare fixes before editing a file

On the original sample, **8 of 12 records are ready**. The error rate is 33.33% and the duplicate rate is 16.67%. Both rows with the same ID count as duplicates. They are already included in the four held rows.

In **Compare fixes**, select **Duplicate customer ID**. Projected readiness rises to **10/12 (83.33%)**. Also select **Missing email** to reach **11/12 (91.67%)**. The actual result stays at 8/12 until you validate a different file.

- Each checkbox assumes you resolve that issue everywhere without introducing new errors. TraceDesk lists the largest standalone gain first. The number beside each remaining choice shows its extra impact given your current selection.
- A record missing both its ID and email stays on hold until both issues are resolved. **Reset** clears your selections. Each new validation starts a fresh comparison.
- **Save KPI summary** downloads actual metrics and any selected projection as separate sections. It omits record values and the file name. **Save review notes** still includes evidence for the selected issue.

## Try the offline demo

Download [demo.html](demo.html) and open it in a browser. Select **Duplicate customer ID** to see why lines 3 and 8 are both on hold. Click **Save review notes** to download a handover note, then select **Corrected sample** to compare the results.

The offline demo provides two sample reports and a separate evaluation suite built from fictional records. It works without a server and has no upload control.

| Sample | Records | Ready | On hold | Issues |
| --- | ---: | ---: | ---: | ---: |
| [Original](examples/import.csv) | 12 | 8 | 4 | 3 |
| [Corrected](examples/corrected.csv) | 12 | 12 | 0 | 0 |

## Why three issues hold four records

1. Lines 3 and 8 contain `C102` and `c102`. With case-insensitive keys, either record could overwrite the other. The checker holds both. The corrected sample assigns line 8 a different, fictional key.
2. Line 9 has a blank email. The corrected sample supplies one.
3. Line 11 names a team outside the directory. The corrected sample assigns South.

A reviewer needs to verify all corrections against the source. The tool never merges, deletes or imports records.

## Run the command-line checker

Use Python 3.10 or later with SQLite support. The command-line checker needs only the Python standard library. Run these commands from the folder containing this README.

```sh
python3 -m tracedesk.check examples/import.csv
python3 -m tracedesk.check examples/corrected.csv
python3 -m unittest discover -s tests -p 'test_checks.py' -v
```

The first command deliberately exits with status 1 because the input contains held rows. The second exits with 0. Unreadable or malformed inputs exit with 2. Use `python3 build_demo.py` to regenerate the two-sample HTML report.

To test another file, place a fictional CSV in a local folder and pass its path to the command. Use UTF-8 and exactly this header.

```csv
customer_id,email,owner
A10,example@example.org,North
```

## Run the dashboard and API on macOS

Install [Python 3.10 or newer](https://www.python.org/downloads/macos/) if needed. Open Terminal in the repository folder. These commands create an isolated Python environment, install the API packages and start a local server.

```sh
python3 -m venv .venv
.venv/bin/python3 -m pip install -r requirements.txt
.venv/bin/python3 -m uvicorn tracedesk.api.main:app --host 127.0.0.1 --port 8000
```

Open [the dashboard](http://127.0.0.1:8000/) for the review screen or [the interactive API docs](http://127.0.0.1:8000/docs) to try an upload. Or open a second Terminal window in the repository folder and run the following commands.

```sh
curl http://127.0.0.1:8000/health
curl -F 'file=@examples/import.csv' http://127.0.0.1:8000/api/v1/validate
curl -F 'file=@examples/corrected.csv' http://127.0.0.1:8000/api/v1/validate
```

Press Control-C in the server window to stop it. To restart later, repeat the Uvicorn command from the project folder.

### API responses

- `GET /health` returns `{"status":"ok"}` when the service is running.
- `POST /api/v1/validate` accepts one multipart field named `file`. Upload a UTF-8 `.csv` with the header shown above and at least one record. The file limit is 1 MiB (1,048,576 bytes). The whole request can include another 16 KiB for multipart headers and boundaries.
- A successful check returns HTTP 200 even when rows are on hold. The JSON matches the CLI report. The original sample returns 12 total, 4 held, 8 ready and three cases. Each case lists the source lines, evidence, reason and suggested action. The corrected sample returns `{"total":12,"held":0,"ready":12,"cases":[]}`.

Successful responses also include a `Server-Timing` header. The dashboard reads the `validate` duration in milliseconds, covering CSV parsing, SQLite checks and report construction. This excludes upload, queueing, response encoding and browser rendering. Offline samples show **Offline sample** because they use saved reports.

For rejected requests, read the `detail` field in the JSON response.

| HTTP status | What to check |
| --- | --- |
| 400 | Check the CSV header, encoding, quotes and field count. Empty files, header-only files, null bytes and multiline records are rejected. |
| 413 | Reduce the upload size. |
| 415 | Use a filename ending in `.csv`. |
| 422 | Send exactly one file using the `file` form field. |

This local API has no authentication. Keep it on the loopback address and use fictional records. It runs the same [Python checker](tracedesk/check.py) and SQLite rules for each request. It does not import records, edit the source CSV or save reports.

### Run the Python tests

From the project directory, install the API dependencies and HTTPX test client. Tests run without a separate server.

```sh
.venv/bin/python3 -m pip install -r requirements-dev.txt
.venv/bin/python3 -m unittest discover -s tests -v
```

### Verify metrics and performance

Run the analytics, assistant and evaluation tests with Node.js 20 or later. The assistant tests call the Python checker using `python3` or the interpreter named by the `PYTHON` environment variable. No npm dependencies are required. The dashboard itself works without Node.js.

```sh
node --test tests/*.test.js
python benchmark.py
```

The [benchmark](benchmark.py) builds 1,000 fictional records, including rows that fail multiple checks. It verifies 600 ready and 400 held on each run. After one warm-up, 20 runs on Linux x86_64 (AMD EPYC 9V45, Python 3.12.16) measured a median of 1.94 ms and a maximum of 2.96 ms for the checker. The project target is 3 seconds. Hardware, load and data distribution affect results.

### Optional browser test

With the server running, open a second Terminal in the repository folder. This test exercises the sample switch, issue selection, question submission, answer reset, reliability reporting, KPI recalculation, overlapping fixes, downloads, upload errors, rechecks, pagination, a narrow viewport and the offline demo.

```sh
.venv/bin/python3 -m pip install playwright
.venv/bin/python3 -m playwright install chromium
.venv/bin/python3 tests/browser_smoke.py
```

## How the dashboard works

1. [FastAPI](tracedesk/api/dashboard.py) serves the page, its assets and two sample CSVs from the same local server.
2. [The upload handler](web/live.js) puts a selected file or sample in a form field named `file` and sends it to `POST /api/v1/validate`.
3. [The API](tracedesk/api/routes.py) checks the upload and calls the same Python and SQLite validation code as the CLI.
4. [The renderer](web/dashboard.js) displays the returned totals and issues. It uses the line numbers from the report so blank lines in the input do not shift the evidence.
5. [Analytics](web/analytics.js) groups each held line by the checks it failed. A projection counts a line once when all its checks are selected. Rates use all records as the denominator.

The live dashboard shows the percentage of ready records. The offline demo also has the complete list of sample line numbers, so it can highlight each record. After changing shared HTML, CSS or JavaScript, run `python3 build_demo.py` to refresh the standalone demo.

## How the checks work

[Python](tracedesk/check.py) reads single-line records, preserves physical line numbers and strips extra spaces. It normalises customer IDs to uppercase and team names to title case, then inserts records into an in-memory SQLite database using bound parameters.

[SQL](tracedesk/checks.sql) finds repeated non-empty keys, missing IDs, blank emails and unknown teams. A separate set of line numbers counts each held record once, even when it fails several checks. Issue notes include the relevant lines and a suggested next step.

## Product Management & Planning

TraceDesk follows a structured product development approach
covering business requirements, competitive research,
feature prioritisation and release planning.

| Document | Description |
|---|---|
| [Problem Statement](docs/product/problem-statement.md) | Business challenges and target users |
| [Product Requirements](docs/product/product-requirements.md) | Functional requirements, constraints and KPIs |
| [Competitor Analysis](docs/product/competitor-analysis.md) | Market research and competitive positioning |
| [User Stories](docs/product/user-stories.md) | 13 user stories with acceptance criteria |
| [Feature Prioritisation](docs/product/feature-prioritization.md) | MoSCoW prioritisation framework |
| [Product Roadmap](docs/product/product-roadmap.md) | Development milestones and future releases |

## Scope

- The team directory contains North, South, East and West. Customer IDs are case-insensitive for this example.
- The email check only tests for a non-empty field. Duplicate detection covers the current file only.
- Rows and reports are held in memory. This prototype suits small files.
- Reports can contain customer IDs and team names. Use synthetic data for demonstrations. Only the two sample files should be used to build the public demo.
