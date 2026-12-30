"""Integration checks for the dashboard's inputs and offline build."""
import unittest
from pathlib import Path

import httpx

from tracedesk.api.main import app

ROOT = Path(__file__).resolve().parents[1]


class DashboardTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        )
        self.addAsyncCleanup(self.client.aclose)

    async def test_dashboard_and_assets(self):
        page = await self.client.get("/")
        self.assertEqual(page.status_code, 200)
        self.assertIn("text/html", page.headers["content-type"])
        self.assertIn('type="file"', page.text)
        for name in ("dashboard.css", "analytics.js", "assistant.js", "dashboard.js", "live.js"):
            path = "/assets/" + name
            self.assertIn(path, page.text)
            asset = await self.client.get(path)
            self.assertEqual(asset.status_code, 200)
            self.assertEqual(asset.content, (ROOT / "web" / name).read_bytes())

    async def test_samples_go_through_validation(self):
        for name, held in (("import.csv", 4), ("corrected.csv", 0)):
            sample = await self.client.get("/examples/" + name)
            self.assertEqual(sample.status_code, 200)
            self.assertEqual(sample.content, (ROOT / "examples" / name).read_bytes())
            response = await self.client.post(
                "/api/v1/validate", files={"file": (name, sample.content, "text/csv")}
            )
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["held"], held)
            self.assertEqual(response.json()["ready"], 12 - held)

    async def test_only_dashboard_assets_and_samples_are_public(self):
        for path in ("/assets/template.html", "/assets/offline.js", "/examples/private.csv",
                     "/tracedesk/check.py", "/README.md"):
            self.assertEqual((await self.client.get(path)).status_code, 404, path)

    async def test_api_documentation_stays_focused(self):
        schema = (await self.client.get("/openapi.json")).json()
        self.assertIn("/api/v1/validate", schema["paths"])
        self.assertNotIn("/assets/{name}", schema["paths"])
        self.assertNotIn("/examples/{name}", schema["paths"])


class OfflineDemoTests(unittest.TestCase):
    def test_demo_matches_standalone_build(self):
        from build_demo import render_demo

        html = render_demo()
        self.assertEqual(html, (ROOT / "demo.html").read_text(encoding="utf-8"))
        self.assertNotIn("/assets/", html)
        self.assertNotIn("/*REPORTS*/", html)
        self.assertNotIn("fetch(", html)
        self.assertNotIn("@example.com", html)
