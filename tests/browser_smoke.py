"""Optional Chromium smoke test. Start the server on localhost:8000 first."""
import json
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HEADER = b"customer_id,email,owner\n"


def upload(page, data, name="batch.csv"):
    with page.expect_file_chooser() as picker:
        page.locator("#choose").click()
    picker.value.set_files({"name": name, "mimeType": "text/csv", "buffer": data})
    expect(page.locator("#choose")).to_be_enabled()


def check_planner(page):
    expect(page.locator("#readiness")).to_have_text("66.67%")
    expect(page.locator("#error-rate")).to_have_text("33.33%")
    expect(page.locator("#duplicate-rate")).to_have_text("16.67%")
    expect(page.locator("#options input").first).to_have_value("duplicate")
    page.locator('input[value="duplicate"]').check()
    expect(page.locator("#actual")).to_have_text("8/12 ready (66.67%)")
    expect(page.locator("#projected")).to_have_text("10/12 ready (83.33%)")
    expect(page.locator("#ready")).to_have_text("8")
    page.locator('input[value="owner"]').check()
    expect(page.locator("#gain")).to_have_text("+3 ready")
    with page.expect_download() as download:
        page.locator("#export").click()
    summary = download.value.path().read_text(encoding="utf-8")
    assert "Ready: 8 (66.67%)" in summary and "Projected: 11/12" in summary
    assert "C102" not in summary
    page.locator("#reset").click()
    expect(page.locator("#gain")).to_have_text("+0 ready")


def check_assistant(page):
    page.locator("#examples button").first.click()
    expect(page.locator("#answer-title")).to_contain_text("8 of 12 ready")
    question = page.locator("#question")
    question.fill("What should I fix first?")
    question.press("Enter")
    expect(page.locator("#answer-body")).to_contain_text("8/12 to 10/12")
    expect(page.locator("#ready")).to_have_text("8")
    expect(page.locator("#options input:checked")).to_have_count(0)
    question.fill("Delete the records")
    page.locator("#ask-form button").click()
    expect(page.locator("#answer-title")).to_contain_text("can’t verify")


def check_evaluation(page):
    page.locator("#reliability > summary").click()
    page.locator("#run-suite").click()
    expect(page.locator("#suite-status")).to_contain_text("36 checks")
    expect(page.locator("#ready")).to_have_text("8")
    page.locator("#suite-filter").select_option("all")
    expect(page.locator("#suite-cases details")).to_have_count(36)
    page.locator("#suite-cases summary").first.click()
    expect(page.locator("#suite-cases details").first).to_contain_text("Expected")
    with page.expect_download() as download:
        page.locator("#save-suite").click()
    export = json.loads(download.value.path().read_text(encoding="utf-8"))
    assert export["metrics"]["total"] == len(export["results"]) == 36
    expect(page.locator("#suite-status")).to_contain_text("0 to review")
    page.locator("#suite-set").select_option("holdout")
    expect(page.locator("#suite-results")).to_be_hidden()
    expect(page.locator("#save-suite")).to_be_hidden()
    page.locator("#run-suite").click()
    expect(page.locator("#suite-status")).to_contain_text("20 checks")
    expect(page.locator("#ready")).to_have_text("8")
    page.locator("#suite-filter").select_option("all")
    expect(page.locator("#suite-cases details")).to_have_count(20)
    page.locator("#suite-set").select_option("original")
    page.locator("#reliability > summary").click()


def run(page):
    page.goto("http://127.0.0.1:8000/")
    expect(page.locator("#held")).to_have_text("4")
    expect(page.locator("#duration")).to_have_text(re.compile(r"^\d+\.\d{3} ms$"))
    check_evaluation(page)
    check_assistant(page)
    check_planner(page)
    expect(page.locator("#evidence")).to_contain_text("Lines 3, 8")
    page.get_by_role("button", name="Missing email").click()
    expect(page.locator("#title")).to_have_text("Missing email")
    with page.expect_download() as download:
        page.locator("#save").click()
    note = download.value.path().read_text(encoding="utf-8")
    assert "Line 9" in note and "Missing email" in note and "C102" not in note

    page.locator("#after").click()
    expect(page.locator("#ready")).to_have_text("12")
    expect(page.locator("#answer")).to_be_hidden()
    expect(page.locator("#question")).to_have_value("")
    page.locator("#examples button").first.click()
    expect(page.locator("#answer-title")).to_contain_text("12 of 12 ready")
    expect(page.locator("#count")).to_have_text("0")
    expect(page.locator("#readiness")).to_have_text("100%")
    expect(page.locator("#error-rate")).to_have_text("0%")
    expect(page.locator("#duplicate-rate")).to_have_text("0%")
    expect(page.locator("#planner")).to_be_hidden()
    expect(page.locator("#cases button")).to_have_count(0)

    for data, name, message in (
        (b"wrong,header\n", "batch.csv", "Expected header"),
        (HEADER, "batch.csv", "no records"),
        (HEADER, "batch.txt", ".csv"),
        (b"x" * (1024 * 1024 + 1), "batch.csv", "1 MiB"),
    ):
        upload(page, data, name)
        expect(page.locator("#error")).to_contain_text(message)
        expect(page.locator("#report")).to_be_hidden()

    upload(page, HEADER + b",,West\n")
    for code in ("missing_id", "missing_email"):
        fix = page.locator(f'input[value="{code}"]')
        fix.check()
        expect(page.locator("#gain")).to_have_text("+0 ready")
        fix.uncheck()
    page.locator('input[value="missing_id"]').check()
    page.locator('input[value="missing_email"]').check()
    expect(page.locator("#gain")).to_have_text("+1 ready")
    expect(page.locator("#ready")).to_have_text("0")

    upload(page, HEADER + b"\nX,,East\nx,test@example.com,West\n")
    expect(page.locator("#held")).to_have_text("2")
    expect(page.locator("#options input:checked")).to_have_count(0)
    expect(page.locator("#duplicate-rate")).to_have_text("100%")
    expect(page.locator("#evidence")).to_contain_text("Lines 3, 4")
    expect(page.locator("#error")).to_be_hidden()
    upload(page, HEADER + b"X,test@example.com,East\n")
    expect(page.locator("#ready")).to_have_text("1")
    expect(page.locator("#held")).to_have_text("0")

    page.set_viewport_size({"width": 375, "height": 800})
    rows = [f"{i},test@example.com,<b>Team{i}</b>\n" for i in range(7)]
    upload(page, HEADER + "".join(rows).encode())
    expect(page.locator("#cases button")).to_have_count(5)
    expect(page.locator("#evidence b")).to_have_count(0)
    page.locator("#more").click()
    expect(page.locator("#cases button")).to_have_count(2)
    expect(page.locator("#label")).to_have_text("Issue 6 of 7")
    page.locator("#prev").click()
    expect(page.locator("#label")).to_have_text("Issue 1 of 7")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    page.context.set_offline(True)
    page.locator("#before").click()
    expect(page.locator("#error")).to_contain_text("local server")
    expect(page.locator("#report")).to_be_hidden()
    page.goto((ROOT / "demo.html").as_uri())
    expect(page.locator("#choose")).to_be_hidden()
    expect(page.locator("#strip .hold")).to_have_count(4)
    expect(page.locator("#duration")).to_have_text("Offline sample")
    check_evaluation(page)
    check_assistant(page)
    check_planner(page)
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.locator("#after").click()
    expect(page.locator("#ready")).to_have_text("12")
    expect(page.locator("#answer")).to_be_hidden()
    expect(page.locator("#question")).to_have_value("")
    page.locator("#examples button").first.click()
    expect(page.locator("#answer-title")).to_contain_text("12 of 12 ready")
    expect(page.locator("#strip .hold")).to_have_count(0)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        run(page)
        assert not errors, errors
        browser.close()
        print("Live and offline dashboard checks passed.")
