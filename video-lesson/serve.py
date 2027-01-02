#!/usr/bin/env python3
"""Small static server with HTTP Range support so MP4 files stream and seek in a browser.
Usage: python3 serve.py [port]      (serves video-lesson/output)
"""
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")
TYPES = {".mp4": "video/mp4", ".srt": "text/plain; charset=utf-8",
         ".txt": "text/plain; charset=utf-8", ".jpg": "image/jpeg", ".png": "image/png"}
CHUNK = 1 << 20


def listing():
    rows = []
    for f in sorted(os.listdir(ROOT)):
        p = os.path.join(ROOT, f)
        if not os.path.isfile(p):
            continue
        mb = os.path.getsize(p) / 1e6
        kind = "▶ play" if f.endswith(".mp4") else "⬇ download"
        rows.append(f'<li><a href="/{f}">{f}</a> &nbsp;<span>{mb:.1f} MB · {kind}</span></li>')
    return ("<!doctype html><meta charset=utf-8><title>Environmental Studies — One Shot</title>"
            "<style>body{font:16px/1.6 system-ui;max-width:860px;margin:40px auto;padding:0 20px;color:#1c2b1c;"
            "background:#fbfaf4}h1{font-size:26px;margin-bottom:4px}p.sub{color:#667;margin-top:0}"
            "ul{list-style:none;padding:0}li{padding:12px 16px;margin:10px 0;background:#fff;border:1px solid #dfe6df;"
            "border-radius:10px}li span{color:#7a8a7a;font-size:14px}a{color:#1b5e20;text-decoration:none;font-weight:600}"
            "video{width:100%;border-radius:12px;margin:18px 0}</style>"
            "<h1>Environmental Studies — One Shot Series</h1>"
            "<p class='sub'>1920×1080 · 16:9 · burned-in subtitles · teacher narration</p>"
            "<ul>" + "".join(rows) + "</ul>")


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def do_HEAD(self):
        self.do_GET(head=True)

    def do_GET(self, head=False):
        path = unquote(urlparse(self.path).path)
        if path in ("/", "/index.html"):
            body = listing().encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head:
                self.wfile.write(body)
            return
        f = os.path.normpath(os.path.join(ROOT, path.lstrip("/")))
        if not f.startswith(ROOT) or not os.path.isfile(f):
            self.send_error(404)
            return
        size = os.path.getsize(f)
        ctype = TYPES.get(os.path.splitext(f)[1].lower(), "application/octet-stream")
        rng = self.headers.get("Range")
        start, end = 0, size - 1
        code = 200
        if rng:
            m = re.match(r"bytes=(\d*)-(\d*)", rng)
            if m:
                a, b = m.groups()
                start = int(a or 0)
                end = int(b) if b else size - 1
                end = min(end, size - 1)
                if start > end:
                    self.send_error(416)
                    return
                code = 206
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if code == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if head:
            return
        with open(f, "rb") as fh:
            fh.seek(start)
            left = end - start + 1
            while left > 0:
                buf = fh.read(min(CHUNK, left))
                if not buf:
                    break
                try:
                    self.wfile.write(buf)
                except (BrokenPipeError, ConnectionResetError):
                    return
                left -= len(buf)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"serving {ROOT} on 0.0.0.0:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), H).serve_forever()
