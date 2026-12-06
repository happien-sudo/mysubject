"""Print checks for the A4 sheet. Needs: python3 -m http.server -d app 8000, Playwright, Chrome.
Usage: python3 tools/print_check.py  -> prints PASS/FAIL lines, exit 1 on any FAIL."""
import json, subprocess, sys
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools') if '__file__' in globals() else 'tools')
sys.path.insert(0, '/home/claude/subject-planner/tools')
from local_sheets import serve_local_sheets
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8000/'
MM = 96 / 25.4
fails = []

def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f' ({detail})' if detail else ''))
    if not ok: fails.append(name)

def measure(pg):
    return pg.evaluate('''() => {
      const s = document.querySelector('#sheet-root .sheet');
      if (!s) return null;
      const c = s.querySelector('.sheet__cover');
      const memo = s.querySelector('.sheet__memo');
      const heads = [...s.querySelectorAll('.sheet__plan thead th')].map((th) => th.firstChild.textContent.trim());
      const who = s.querySelector('.sheet__who').textContent.replace(/\s+/g, ' ');
      const total = s.querySelector('.sheet__credits .sum + *, .sheet__credits td.sum')?.textContent.trim();
      const badge = Boolean(s.querySelector('.sheet__badge'));
      const clipped = s.classList.contains('is-clipped');
      return { coverOverflow: c ? c.scrollHeight - c.clientHeight : 0, hasMemo: Boolean(memo), heads, who, total, badge, clipped,
               noteVisible: clipped ? getComputedStyle(s.querySelector('.sheet__clipnote')).display !== 'none' : false,
               sheetOverflow: s.scrollHeight - s.clientHeight };
    }''')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for mode in ['split', 'merged', 'science']:
        if mode == 'science':
            st = json.loads(subprocess.check_output(['node', 'tools/make_worst_state.mjs', 'split'], text=True))
            st['selection']['2-1-A'] = ['물리학', '화학', '생명과학', '지구과학']
            state = json.dumps(st)
        else:
            state = subprocess.check_output(['node', 'tools/make_worst_state.mjs', mode], text=True).strip()
        pg = b.new_page(viewport={'width': 1280, 'height': 900})
        serve_local_sheets(pg)
        pg.goto(BASE); pg.evaluate('s => localStorage.setItem("subject-planner:v1", s)', state)
        pg.goto('about:blank'); pg.goto(BASE + '#review'); pg.wait_for_selector('.sheet')
        # Ctrl+P path: the browser fires beforeprint without our button
        pg.evaluate('window.dispatchEvent(new Event("beforeprint"))')
        pg.emulate_media(media='print')
        m = measure(pg)
        check(f'{mode}: Ctrl+P renders the sheet', m is not None)
        if m:
            check(f'{mode}: nothing clipped silently', m['coverOverflow'] <= 1 or (m['clipped'] and m['noteVisible']), json.dumps(m))
            check(f'{mode}: no counseling memo box', not m['hasMemo'])
            check(f'{mode}: all six semesters shown', m['heads'] == ['1학년 1학기', '1학년 2학기', '2학년 1학기', '2학년 2학기', '3학년 1학기', '3학년 2학기'], ','.join(m['heads']))
            check(f'{mode}: sheet content fits the page', m['sheetOverflow'] <= 1, str(m['sheetOverflow']))
            check(f'{mode}: student id and name printed', '10305' in m['who'] and '홍길동' in m['who'], m['who'][:40])
            check(f'{mode}: total credits 174', m['total'] == '174', str(m['total']))
            check(f'{mode}: 과학중점과정 badge only when all four sciences', m['badge'] == (mode == 'science'))
        pdf = f'/tmp/sheet-{mode}.pdf'
        pg.pdf(path=pdf, format='A4', print_background=True)
        pages = subprocess.check_output(['pdfinfo', pdf], text=True)
        check(f'{mode}: PDF is one page', 'Pages:           1' in pages)
        pg.close()
    b.close()
sys.exit(1 if fails else 0)
