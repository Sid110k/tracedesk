"""Bound the incoming request before multipart parsing can spool a large file."""
from fastapi import HTTPException
from starlette.types import ASGIApp, Message, Receive, Scope, Send

MAX_FILE_BYTES = 1024 * 1024
# Allow space for multipart headers and boundaries in addition to the file.
MAX_REQUEST_BYTES = MAX_FILE_BYTES + 16 * 1024


class LimitRequestSize:
    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        remaining = MAX_REQUEST_BYTES

        async def limited_receive() -> Message:
            # Count actual bytes so chunked uploads have the same limit.
            nonlocal remaining
            message = await receive()
            remaining -= len(message.get("body", b""))
            if remaining < 0:
                raise HTTPException(413, "Request too large. Upload one CSV of at most 1 MiB.")
            return message

        await self.app(scope, limited_receive, send)
