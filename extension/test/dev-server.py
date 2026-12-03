#!/usr/bin/env python3
"""Tiny dev server for the extension.

* Serves the extension folder (so `test/preview.html` works in any browser).
* Accepts `POST /report` from `test/suite.html` and writes the JSON result to
  `test/last-report.json`, which lets automated checks read what the browser
  actually rendered.

Usage:
    python3 test/dev-server.py [port]
Then open:
    http://127.0.0.1:8765/test/preview.html      # interactive popup preview
    http://127.0.0.1:8765/test/suite.html        # automated UI test suite
"""

from __future__ import annotations

import json
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPORT_PATH = os.path.join(ROOT, "test", "last-report.json")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_POST(self):  # noqa: N802 (stdlib naming)
        if self.path.split("?")[0] not in ("/report", "/test/report"):
            self.send_error(404, "not found")
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            payload = {"raw": raw.decode("utf-8", "replace")}
        with open(REPORT_PATH, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
        body = b'{"ok":true}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
        summary = payload.get("summary") if isinstance(payload, dict) else None
        print("[report]", summary or "saved", flush=True)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):  # keep the console quiet
        pass


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"serving {ROOT} on http://127.0.0.1:{port}")
    server.serve_forever()


if __name__ == "__main__":
    main()
