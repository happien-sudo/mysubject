"""선택 유의사항 점검 UI: 국·영·수 81학점 경고, 과학중점과정 체크, 토스트.
Needs: python3 -m http.server -d app 8000. Usage: python3 tools/checks_ui_check.py [shotdir]"""
import json, sys
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''))
    if not ok: fails.append(name)
shots = sys.argv[1] if len(sys.argv) > 1 else None

base = {"year": "2027", "programIds": [], "student": {"id": "", "name": ""}, "selection": {
  "2-1-A": ["물리학", "화학", "생명과학", "지구과학"], "2-1-B": ["정보"],
  "2-2-A": ["언어생활 탐구", "기하", "영미문학읽기", "역학과 에너지"], "2-2-B": ["인공지능 기초"],
  "3-1-A": ["미적분Ⅱ"], "3-1-B": ["문학과 영상", "인공지능 수학", "심화영어", "전자기와 양자"], "3-1-C": ["데이터 과학"],
  "3-2-A": ["주제 탐구 독서", "수학과 문화", "미디어 영어", "융합과학 탐구"], "3-2-B": ["소프트웨어와 생활"]}}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w in (1280, 390):
        pg = b.new_page(viewport={'width': w, 'height': 900})
        serve_local_sheets(pg)
        pg.goto('http://localhost:8000/'); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', json.dumps(base))
        pg.goto('about:blank'); pg.goto('http://localhost:8000/#choose'); pg.wait_for_selector('.checks')
        txt = pg.inner_text('.checks')
        check(f'{w}: 국·영·수 total shown', '90' in txt and '/ 81학점' in txt, txt[:80])
        check(f'{w}: room explained', '18학점(6과목)' in txt)
        check(f'{w}: over-limit alert names what to drop', '3과목(9학점)' in txt)
        check(f'{w}: science focus assumed from four sciences', pg.is_checked('[data-action=science-focus]'))
        check(f'{w}: unmet career requirement listed', pg.locator('.checks__list .is-bad').count() >= 1)
        if shots: pg.screenshot(path=f'{shots}/choose-{w}.png', full_page=False)
        # go fix: the link moves to the right semester tab
        pg.locator('.checks__alert [data-action=tab]').click()
        check(f'{w}: fix link opens a semester tab', pg.get_attribute('.tab[aria-selected=true]', 'data-tab') in ('3-2', '3-1', '2-2'))
        pg.locator('[data-action=science-focus]').click()
        check(f'{w}: turning science focus off hides its list', pg.locator('.checks__list').count() == 0 and not pg.is_checked('[data-action=science-focus]'))
        saved = pg.evaluate('JSON.parse(localStorage.getItem("subject-planner:v1")).scienceFocus')
        check(f'{w}: choice saved', saved is False)
        pg.goto('http://localhost:8000/#review'); pg.wait_for_selector('.sheet')
        check(f'{w}: review shows checks and summary alert', pg.locator('.review .checks').count() == 1 and pg.locator('.kem-warn').count() == 1)
        check(f'{w}: sheet has no science badge when turned off', pg.locator('.sheet__badge').count() == 0)
        if shots: pg.screenshot(path=f'{shots}/review-{w}.png')
    # toast when a click crosses 81
    st = json.loads(json.dumps(base)); st['selection']['3-2-A'] = ["주제 탐구 독서", "수학과 문화", "융합과학 탐구"]
    st['selection']['2-2-A'] = ["언어생활 탐구", "기하", "역학과 에너지", "영미문학읽기"]
    st['selection']['3-1-B'] = ["문학과 영상", "전자기와 양자", "물질과 에너지", "생물의 유전"]
    pg = b.new_page(viewport={'width': 1280, 'height': 900}); serve_local_sheets(pg)
    pg.goto('http://localhost:8000/'); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', json.dumps(st))
    pg.goto('about:blank'); pg.goto('http://localhost:8000/#choose'); pg.wait_for_selector('.checks')
    before = pg.inner_text('.checks .cover__row strong')
    pg.click('[data-action=tab][data-tab="3-2"]')
    pg.click('.subject[data-name="미디어 영어"]')
    pg.click('.subject[data-name="윤리문제 탐구"]') if False else None
    after = pg.inner_text('.checks .cover__row strong')
    toast = pg.inner_text('#toast') if pg.locator('#toast').count() else ''
    check('toast when crossing 81', before == '81' and after == '84' and '81학점을 넘었어요' in toast, f'{before}->{after} {toast!r}')
    b.close()
sys.exit(1 if fails else 0)
