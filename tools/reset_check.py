"""상단 '초기화': 확인 창을 거쳐 모든 기록을 지우고 첫 화면으로. 취소하면 그대로.
Needs: python3 -m http.server -d app 8000. Usage: python3 tools/reset_check.py [shotdir]"""
import json, sys
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright
fails = []
def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''))
    if not ok: fails.append(name)
shots = sys.argv[1] if len(sys.argv) > 1 else None
ST = {"year": "2027", "programIds": [], "student": {"id": "10305", "name": "홍길동"}, "scienceFocus": True,
      "selection": {"2-1-A": ["물리학", "화학"]}}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w in (1280, 390, 320):
        pg = b.new_page(viewport={'width': w, 'height': 800}, device_scale_factor=2 if shots else 1)
        serve_local_sheets(pg)
        pg.goto('http://localhost:8000/'); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', json.dumps(ST, ensure_ascii=False))
        pg.goto('about:blank'); pg.goto('http://localhost:8000/#choose'); pg.wait_for_selector('.checks')
        bar = pg.evaluate('(() => { const r = document.querySelector(".topbar__inner"); return [r.scrollWidth, r.clientWidth, document.querySelector(".topbar").offsetHeight]; })()')
        check(f'{w}: top bar fits without overflow', bar[0] <= bar[1], str(bar))
        check(f'{w}: reset visible', pg.is_visible('#reset-all'))
        if shots: pg.screenshot(path=f'{shots}/top-{w}.png', clip={'x': 0, 'y': 0, 'width': w, 'height': 140})
        pg.click('#reset-all')
        check(f'{w}: asks before wiping', pg.is_visible('#confirm'))
        pg.click('#confirm button[value=keep]')
        kept = pg.evaluate('JSON.parse(localStorage.getItem("subject-planner:v1"))')
        check(f'{w}: cancel keeps everything', kept['selection'].get('2-1-A') == ['물리학', '화학'] and kept['student']['name'] == '홍길동')
        pg.click('#reset-all'); pg.click('#confirm button[value=yes]')
        pg.wait_for_selector('#start-form, .start')
        st = pg.evaluate('JSON.parse(localStorage.getItem("subject-planner:v1") || "null")')
        check(f'{w}: everything wiped', st is None or (not st.get('year') and not st.get('selection') and not st.get('student', {}).get('name')), str(st))
        check(f'{w}: back to first screen', pg.evaluate('location.hash') == '#start')
        pg.click('#reset-all')
        check(f'{w}: nothing to wipe says so', '지울 내용이 없어요' in pg.inner_text('#toast') and not pg.is_visible('#confirm'))
    b.close()
sys.exit(1 if fails else 0)
