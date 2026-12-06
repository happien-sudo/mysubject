import sys, json
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools') if '__file__' in globals() else 'tools')
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8000/'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h, tag in [(1280, 900, 'desk'), (375, 800, 'mob')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        serve_local_sheets(pg)
        pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(BASE); pg.wait_for_timeout(800)
        pg.screenshot(path=f'/tmp/shots/{tag}-1-start.png', full_page=True)
        pg.check('input[name=year][value="2027"]'); pg.click('button:has-text("시작하기")')
        pg.wait_for_selector('#program-search')
        pg.fill('#program-search', '경희대 화학')
        pg.wait_for_timeout(200)
        pg.click('.result:has-text("화학과") >> nth=0 >> button')
        pg.fill('#program-search', '서울대 기계')
        pg.wait_for_timeout(200)
        btns = pg.locator('.result button')
        if btns.count(): btns.first.click()
        pg.wait_for_timeout(200)
        pg.screenshot(path=f'/tmp/shots/{tag}-2-programs.png', full_page=True)
        pg.click('a:has-text("과목 고르기")'); pg.wait_for_selector('.group')
        for name in ['물리학', '화학', '생명과학', '지구과학', '사회와 문화']:
            pg.click(f'.subject[data-group="2-1-A"][data-name="{name}"]', force=True)
        chosen = pg.eval_on_selector_all('.subject[data-group="2-1-A"][aria-pressed="true"]', 'els => els.length')
        disabled = pg.get_attribute('.subject[data-group="2-1-A"][data-name="사회와 문화"]', 'aria-disabled')
        print(tag, 'chosen', chosen, 'fifth disabled', disabled)
        pg.screenshot(path=f'/tmp/shots/{tag}-3-choose.png', full_page=True)
        pg.goto(BASE + '#review'); pg.wait_for_selector('.sheet')
        pg.screenshot(path=f'/tmp/shots/{tag}-4-review.png', full_page=True)
        pg.evaluate('localStorage.clear()')
        pg.close()
    b.close()
print('errors', errors)
