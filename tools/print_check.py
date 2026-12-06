import json
from playwright.sync_api import sync_playwright
state = open('/tmp/state.json').read().strip()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.goto('http://localhost:8000/')
    pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', state)
    pg.goto('about:blank'); pg.goto('http://localhost:8000/#review'); pg.wait_for_selector('.sheet')
    pg.evaluate('window.print = () => {}')
    pg.click('button[data-action=print]')
    pg.pdf(path='/tmp/shots/sheet.pdf', format='A4', print_background=True)
    pg.emulate_media(media='print')
    pg.screenshot(path='/tmp/shots/print.png', full_page=True)
    b.close()
