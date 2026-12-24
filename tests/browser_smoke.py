"""Optional Chromium smoke test. Start the server on localhost:8000 first."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HEADER = b"customer_id,email,owner\n"


def upload(page, data, name="batch.csv"):
    with page.expect_file_chooser() as picker:
        page.locator("#choose").click()
    picker.value.set_files({"name": name, "mimeType": "text/csv", "buffer": data})
    expect(page.locator("#choose")).to_be_enabled()


def run(page):
    page.goto("http://127.0.0.1:8000/")
    expect(page.locator("#held")).to_have_text("4")
    expect(page.locator("#evidence")).to_contain_text("Lines 3, 8")
    page.get_by_role("button", name="Missing email").click()
    expect(page.locator("#title")).to_have_text("Missing email")
    with page.expect_download() as download:
        page.locator("#save").click()
    note = download.value.path().read_text(encoding="utf-8")
    assert "Line 9" in note and "Missing email" in note and "C102" not in note

    page.locator("#after").click()
    expect(page.locator("#ready")).to_have_text("12")
    expect(page.locator("#count")).to_have_text("0")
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

    upload(page, HEADER + b"\nX,,East\nx,test@example.com,West\n")
    expect(page.locator("#held")).to_have_text("2")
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
    page.locator("#after").click()
    expect(page.locator("#ready")).to_have_text("12")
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
