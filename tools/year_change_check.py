import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools') if '__file__' in globals() else 'tools')
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright
import subprocess
state = subprocess.check_output(['node', 'tools/make_worst_state.mjs', 'split'], text=True).strip()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page()
    serve_local_sheets(pg)
    pg.goto('http://localhost:8000/'); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', state)
    pg.goto('about:blank'); pg.goto('http://localhost:8000/#start'); pg.wait_for_selector('#start-form')
    pg.check('input[name=year][value="2026"]'); pg.click('#start-form button[type=submit]'); pg.wait_for_timeout(300)
    dialog_open = pg.evaluate('document.getElementById("confirm").open')
    kept = pg.evaluate('JSON.parse(localStorage.getItem("subject-planner:v1")).programIds.length')
    print('PASS' if dialog_open and kept == 3 else 'FAIL', 'year change asks first', dialog_open, kept)
    if dialog_open:
        pg.click('#confirm button[value=keep]'); pg.wait_for_timeout(200)
        print('PASS' if pg.evaluate('JSON.parse(localStorage.getItem("subject-planner:v1")).year') == '2027' else 'FAIL', 'keep leaves year')
    b.close()
