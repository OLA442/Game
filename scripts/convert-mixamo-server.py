#!/usr/bin/env python3
"""Tiny static server plus a POST /save so the browser can write GLBs."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path("/workspace")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/save":
            self.send_error(404)
            return
        rel = parse_qs(parsed.query).get("path", ["/tmp/out.glb"])[0]
        dest = Path(rel)
        if not str(dest).startswith("/workspace/phoenix/"):
            self.send_error(403)
            return
        length = int(self.headers.get("Content-Length", "0"))
        data = self.rfile.read(length)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        self.send_response(200)
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(str(len(data)).encode())

    def log_message(self, fmt, *args):
        print(fmt % args)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8099), Handler).serve_forever()
