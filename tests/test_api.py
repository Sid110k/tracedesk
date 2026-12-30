"""Exercise the HTTP interface without starting a server or writing uploaded files."""
import unittest
from pathlib import Path

import httpx

from tracedesk.api.main import app
from tracedesk.api.uploads import MAX_FILE_BYTES, MAX_REQUEST_BYTES
from tracedesk.check import analyse

EXAMPLES = Path(__file__).resolve().parents[1] / "examples"
VALIDATE = "/api/v1/validate"
HEADER = b"customer_id,email,owner\n"
VALID = HEADER + b"A,private@example.org,North\n"


class ApiTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        )
        self.addAsyncCleanup(self.client.aclose)

    async def upload(self, data, name="customers.csv"):
        return await self.client.post(VALIDATE, files={"file": (name, data, "text/csv")})

    def assert_error(self, response, status):
        self.assertEqual(response.status_code, status, response.text)
        self.assertEqual(set(response.json()), {"detail"})
        self.assertIsInstance(response.json()["detail"], str)
        self.assertTrue(response.json()["detail"])

    async def test_health(self):
        response = await self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    async def test_both_samples_match_checker(self):
        for name in ("import.csv", "corrected.csv"):
            with self.subTest(name=name):
                data = (EXAMPLES / name).read_bytes()
                response = await self.upload(data, name)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json(), analyse(data.decode("utf-8")))
                self.assertNotIn("@example.com", response.text)

    async def test_bom_blank_lines_and_normalisation(self):
        data = b"\xef\xbb\xbf" + HEADER + b"\n a ,one,west\r\nA,two,EAST\r\n"
        response = await self.upload(data, "CUSTOMERS.CSV")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["held"], 2)
        self.assertEqual(response.json()["cases"][0]["lines"], [3, 4])

    async def test_validation_timing_is_separate_from_report(self):
        for data in (VALID, HEADER + b",,West\n"):
            response = await self.upload(data)
            self.assertRegex(response.headers["server-timing"], r"^validate;dur=\d+\.\d{3}$")
            self.assertEqual(response.json(), analyse(data.decode()))
        self.assertNotIn("server-timing", (await self.upload(HEADER)).headers)

    async def test_malformed_csv(self):
        for data in (
            b"", HEADER, b"wrong,header\nA,B\n", HEADER + b"A,x",
            HEADER + b'A,"broken,East', HEADER + b'A,"two\nlines",East',
            HEADER + b"A,\xff,East", HEADER + b"A,x\x00,North",
        ):
            with self.subTest(data=data):
                self.assert_error(await self.upload(data), 400)

    async def test_invalid_upload_field_does_not_echo_input(self):
        for kwargs in (
            {}, {"data": {"file": "private@example.org"}},
            {"files": {"other": ("data.csv", VALID)}},
            {"json": {"file": "private@example.org"}},
        ):
            with self.subTest(kwargs=kwargs):
                response = await self.client.post(VALIDATE, **kwargs)
                self.assert_error(response, 422)
                self.assertNotIn("private@example.org", response.text)

    async def test_multiple_uploads(self):
        files = [("file", ("one.csv", VALID)), ("file", ("two.csv", VALID))]
        self.assert_error(await self.client.post(VALIDATE, files=files), 422)

    async def test_wrong_extension(self):
        self.assert_error(await self.upload(VALID, "batch.txt"), 415)

    async def test_file_size_boundary(self):
        # Pad with complete, valid rows below Python's individual CSV field limit.
        row = b"B," + b"x" * 65000 + b",East\n"
        data = VALID + row * 16
        data += b"\n" * (MAX_FILE_BYTES - len(data))
        self.assertEqual((await self.upload(data)).status_code, 200)
        self.assert_error(await self.upload(data + b"\n"), 413)

    async def test_streaming_limit_stops_before_reading_entire_request(self):
        async def chunks():
            yield (b'--batch\r\nContent-Disposition: form-data; name="file"; '
                   b'filename="data.csv"\r\n\r\n')
            yield b"x" * (MAX_REQUEST_BYTES // 2)
            yield b"x" * (MAX_REQUEST_BYTES // 2)
            self.fail("Server read beyond the request limit")

        response = await self.client.post(
            VALIDATE, content=chunks(),
            headers={"Content-Type": "multipart/form-data; boundary=batch"},
        )
        self.assert_error(response, 413)
