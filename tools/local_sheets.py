"""Playwright helper: answer the published Google Sheets URLs with the local CSV copies in app/data."""
import os, re
ROOT = os.path.join(os.path.dirname(__file__), '..', 'app')
GID = {}
with open(os.path.join(ROOT, 'js', 'config.js'), encoding='utf-8') as f:
    src = f.read()
for key, gid in re.findall(r"'?(universities|\d{4})'?:\s*'[^']*gid=(\d+)'", src):
    GID[gid] = 'universities.csv' if key == 'universities' else f'curriculum-{key}.csv'

def serve_local_sheets(page):
    def handle(route):
        gid = re.search(r'gid=(\d+)', route.request.url)
        name = GID.get(gid.group(1)) if gid else None
        if not name:
            return route.abort()
        with open(os.path.join(ROOT, 'data', name), encoding='utf-8') as f:
            route.fulfill(status=200, body=f.read(), content_type='text/csv; charset=utf-8')
    page.route(re.compile(r'https://docs\.google\.com/.*'), handle)
    page.route(re.compile(r'https://cdn\.jsdelivr\.net/.*'), lambda r: r.abort())
