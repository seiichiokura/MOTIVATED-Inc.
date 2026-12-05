"""Serve only site content and apply the site's explicit redirect rules."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import sys

ROOT = Path(__file__).resolve().parents[1]
RULES = {}
for line in (ROOT / "_redirects").read_text().splitlines():
    if line.strip() and not line.startswith("#"):
        source, target, status = line.split()
        RULES[source] = (target, int(status))

class Site(SimpleHTTPRequestHandler):
    def send_head(self):
        url = urlsplit(self.path)
        if url.path in RULES:
            target, code = RULES[url.path]
            self.send_response(code)
            self.send_header("Location", target + ("?" + url.query if url.query else ""))
            self.end_headers()
            return None
        path = Path(self.translate_path(self.path)).resolve()
        if path.is_dir():
            path = path / "index.html"
        public = {".html", ".png", ".jpg", ".webp", ".svg", ".ico", ".css", ".js", ".mp4", ".woff2"}
        rel = path.relative_to(ROOT) if path.is_relative_to(ROOT) else None
        if not rel or any(p.startswith(".") for p in rel.parts) or rel.parts[0] in {"node_modules","scripts","tests","test-results","playwright-report"} or path.suffix not in public:
            self.send_error(404)
            return None
        return super().send_head()

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    ThreadingHTTPServer(("127.0.0.1", port), partial(Site, directory=str(ROOT))).serve_forever()
