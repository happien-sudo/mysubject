"""Clicking 담기 must keep the search results on screen (same list, same scroll, query kept).
Needs: python3 -m http.server -d app 8000. Usage: python3 tools/add_program_check.py"""
import sys
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright

fails = []
def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''))
    if not ok: fails.append(name)

STATE = '{"year":"2027","programIds":[],"selection":{},"student":{"id":"","name":""}}'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w in (1280, 390):
        pg = b.new_page(viewport={'width': w, 'height': 800})
        serve_local_sheets(pg)
        pg.goto('http://localhost:8000/'); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', STATE)
        pg.goto('about:blank'); pg.goto('http://localhost:8000/#programs'); pg.wait_for_selector('#program-search')
        pg.fill('#program-search', '경영')
        n = pg.locator('.result').count()
        pg.evaluate('document.querySelector("#search-results").scrollTop = 300')
        btn = pg.locator('[data-action=add-program]').nth(8); btn.scroll_into_view_if_needed()
        before = pg.evaluate('[scrollY, document.querySelector("#search-results").scrollTop]')
        btn.click()
        after = pg.evaluate('[scrollY, document.querySelector("#search-results").scrollTop]')
        check(f'{w}: results still listed', pg.locator('.result').count() == n and n > 10, f'{n} -> {pg.locator(".result").count()}')
        check(f'{w}: results list scroll kept', abs(after[1] - before[1]) <= 1, f'{before} -> {after}')
        check(f'{w}: page scroll kept', abs(after[0] - before[0]) <= 1, f'{before} -> {after}')
        check(f'{w}: query kept', pg.input_value('#program-search') == '경영')
        check(f'{w}: button shows 담음', pg.locator('[data-action=add-program]').nth(8).inner_text().strip() == '담음')
        check(f'{w}: picked card added', pg.locator('#picked .program').count() == 1)
        pg.locator('[data-action=add-program]').nth(9).click()
        check(f'{w}: second add keeps list', pg.locator('.result').count() == n and pg.locator('#picked .program').count() == 2)
        pg.locator('#picked [data-action=remove-program]').first.click()
        check(f'{w}: remove keeps list', pg.locator('.result').count() == n and pg.locator('#picked .program').count() == 1)
        check(f'{w}: next button label follows picks', '과목 고르기' in pg.locator('.actions--end .btn--primary').inner_text())
    b.close()
sys.exit(1 if fails else 0)
