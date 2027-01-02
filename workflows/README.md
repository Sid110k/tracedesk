# TraceDesk CRM validation in n8n

Run [the workflow](tracedesk-crm-validation.json) manually to check a fictional CSV before a CRM import. The workflow sends a file to the local TraceDesk API, reports the lines that need attention and assigns one status to the whole batch. It never writes to a CRM.

| Result | Route | Meaning |
| --- | --- | --- |
| `READY FOR IMPORT` | If → false | All rows passed the configured checks. |
| `REVIEW REQUIRED` | If → true | At least one row needs review. The summary lists the affected lines. |
| Validation request fails | HTTP Request1 → Stop and Error | The run stops without assigning a readiness status. |

## Run the demo

1. Use a TraceDesk checkout with the FastAPI backend. Follow the [project setup](../README.md) to create the Python environment. From the repository root on macOS, start the API.

   ```sh
   .venv/bin/python3 -m uvicorn tracedesk.api.main:app --host 127.0.0.1 --port 8000
   ```

2. Start n8n in Docker Desktop. Import `tracedesk-crm-validation.json` into a new workflow. The two HTTP nodes use `http://host.docker.internal:8000` to reach the Mac. For n8n running directly on the same host, change the host to `127.0.0.1` in both nodes and keep the port and paths.
3. Select **Execute workflow**. Open **Ready for Import** to see the totals, summary and status. The sample is embedded in **Edit Fields** and matches [corrected.csv](../examples/corrected.csv). The upload filename is always `import.csv` even when the data is clean.

Use fictional data only. The sample lives in the workflow export and execution history can contain the CSV. The file has no pinned results or credential references.

## Try the review path

In the first **Edit Fields** node, replace the JSON with the following [review sample](../examples/import.csv) and execute the whole workflow again.

```json
{
  "csv": "customer_id,email,owner\nC101,ada@example.com,West\nC102,eli@example.com,North\nC103,uma@example.com,East\nC104,leo@example.com,South\nC105,mina@example.com,North\nC106,kai@example.com,West\nc102,eli.new@example.com,North\nC108,,East\nC109,noa@example.com,West\nC110,ivo@example.com,Central\nC111,luz@example.com,South\nC112,ben@example.com,East"
}
```

Open **Review Required**. The report should show 8 ready and 4 on hold. Lines 3 and 8 share a customer ID after case normalization. Line 9 lacks an email and line 11 has an unknown team. Three issues affect four rows.

## Check edge cases

Replace the same JSON for each run. Each row on hold counts once, even when it fails several checks.

| Test | JSON for Edit Fields | Expected result |
| --- | --- | --- |
| One row with three defects | `{"csv":"customer_id,email,owner\n,,Central"}` | 0 ready, 1 held, 3 issues. Review required. |
| Wrong header | `{"csv":"customer_id,email,team\nC101,ada@example.com,West"}` | HTTP 400. Stop and Error ends the run. |

To restore the clean demo, paste the following into **Edit Fields** and rerun. Expect 12 ready and 0 held.

```json
{
  "csv": "customer_id,email,owner\nC101,ada@example.com,West\nC102,eli@example.com,North\nC103,uma@example.com,East\nC104,leo@example.com,South\nC105,mina@example.com,North\nC106,kai@example.com,West\nC107,eli.new@example.com,North\nC108,zoe@example.com,East\nC109,noa@example.com,West\nC110,ivo@example.com,South\nC111,luz@example.com,South\nC112,ben@example.com,East"
}
```

## How to interpret failures

**HTTP Request** calls `GET /health` before building the CSV. If the API is offline, the workflow can stop at that first node. Only the error output of **HTTP Request1**, which posts the binary field `data` as multipart field `file` to `/api/v1/validate`, connects to **Stop and Error**.

A valid CSV with held rows returns HTTP 200. The JavaScript step formats the report and **If** tests whether `held > 0`. The two final nodes preserve the report and add `status`. Readiness covers missing IDs, duplicate IDs within this CSV, missing emails and unknown teams. It does not verify email deliverability or check existing CRM records.
