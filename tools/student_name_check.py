import subprocess
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools') if '__file__' in globals() else 'tools')
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright
state = subprocess.check_output(['node', '/home/claude/subject-planner/tools/make_worst_state.mjs', 'split'], text=True).strip()
import json; st = json.loads(state); st['student'] = {'id': '', 'name': ''}; st['programIds'] = st['programIds'][:1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page()
    serve_local_sheets(pg)
    pg.goto('http://localhost:8000/'); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', json.dumps(st))
    pg.goto('about:blank'); pg.goto('http://localhost:8000/#review'); pg.wait_for_selector('.sheet')
    pg.click('#sid'); pg.keyboard.type('10305')
    pg.click('#sname'); pg.keyboard.type('홍길동')
    pg.evaluate('window.print = () => {}'); pg.click('button[data-action=print]')
    print('preview:', pg.inner_text('.sheet-preview .sheet__who'))
    print('print  :', pg.evaluate('document.querySelector("#sheet-root .sheet__who")?.textContent.replace(/\s+/g," ")'))
    print('state  :', pg.evaluate('localStorage.getItem("subject-planner:v1")')[-60:])
    b.close()
