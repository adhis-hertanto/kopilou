#!/usr/bin/env python3
"""Dev only. Serves the site at http://localhost:8000/kopilou/, the same path as GitHub Pages.

Usage: python3 scripts/serve.py [port]
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "/kopilou/"


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webp": "image/webp", ".woff2": "font/woff2"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        if self.path in ("/", BASE[:-1]):
            self.send_response(302)
            self.send_header("Location", BASE)
            self.end_headers()
            return None
        if not self.path.startswith(BASE):
            self.send_error(404)
            return None
        self.path = self.path[len(BASE) - 1:]
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"http://localhost:{port}{BASE}")
    try:
        ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
