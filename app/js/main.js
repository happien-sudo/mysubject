import { loadData, DataUnavailableError } from './data.js';
import { loadState, saveState, clearState } from './store.js';
import { checkPlan } from './rules.js';
import { toggleSubject, pruneSelection } from './selection.js';
import { SCHOOL_NAME } from './config.js';
import { GUIDE } from './guide.js';
import { html, $, $$ } from './ui/dom.js';
import { startView } from './ui/start.js';
import { programsView, resultsList, MAX_PROGRAMS } from './ui/programs.js';
import { chooserView, markFresh } from './ui/chooser.js';
import { reviewView } from './ui/review.js';
import { sheetView } from './ui/sheet.js';
import { fitSheet } from './ui/fit.js';

const EMPTY = { year: null, programIds: [], selection: {}, student: { id: '', name: '' }, scienceFocus: undefined };
const app = {
  state: { ...EMPTY, ...(loadState() ?? {}) },
  data: null,        // { programs, curriculum, fromCache }
  loading: false,
  error: null,
  tab: '2-1',
  query: '',
};
const main = $('#main');

const STEPS = [['programs', '희망 학과'], ['choose', '과목 고르기'], ['review', '확인·출력']];
const route = () => (location.hash.slice(1) || 'start');

function persist() { saveState(app.state); }

function pickedPrograms() {
  if (!app.data) return [];
  const byId = new Map(app.data.programs.map((p) => [p.id, p]));
  return app.state.programIds.map((id) => byId.get(id)).filter(Boolean);
}

function ctx() {
  return {
    curriculum: app.data.curriculum,
    selection: app.state.selection,
    programs: pickedPrograms(),
    student: app.state.student,
    year: app.state.year,
    check: checkPlan(app.state.selection, app.data.curriculum, { scienceFocus: app.state.scienceFocus }),
  };
}

async function ensureData() {
  if (app.data && app.data.curriculum.year === app.state.year) return true;
  app.loading = true; app.error = null; render();
  try {
    app.data = await loadData(app.state.year);
    app.state.selection = pruneSelection(app.state.selection, app.data.curriculum);
    const ids = new Set(app.data.programs.map((p) => p.id));
    app.state.programIds = app.state.programIds.filter((id) => ids.has(id));
    persist();
    return true;
  } catch (err) {
    app.error = err instanceof DataUnavailableError ? err.message : '자료를 읽는 중 문제가 생겼어요. 선생님께 알려 주세요.';
    console.error(err);
    return false;
  } finally {
    app.loading = false;
  }
}

function renderStepper(view) {
  const idx = STEPS.findIndex(([k]) => k === view);
  const unlocked = Boolean(app.state.year);
  $('#stepper').innerHTML = String(html`<ol>${STEPS.map(([k, label], i) => html`<li>
    <a class="step ${i < idx ? 'is-done' : ''}" href="#${k}" ${i === idx ? html`aria-current="step"` : ''} ${unlocked ? '' : html`aria-disabled="true" tabindex="-1"`}>
      <span class="step__num">${i < idx ? '✓' : i + 1}</span><span class="step__label">${label}</span>
    </a></li>`)}</ol>`);
}

async function render() {
  const view = route();
  renderStepper(view);
  if (view === 'start' || !app.state.year) {
    main.innerHTML = String(startView({ year: app.state.year, hasSaved: Object.keys(app.state.selection).length > 0 }));
    if (view !== 'start') history.replaceState(null, '', '#start');
    return;
  }
  if (app.loading) { main.innerHTML = String(html`<div class="state"><p>자료를 불러오는 중이에요…</p></div>`); return; }
  if (app.error) {
    main.innerHTML = String(html`<div class="state"><p>${app.error}</p><button class="btn btn--primary" data-action="retry">다시 시도</button></div>`);
    return;
  }
  if (!app.data || app.data.curriculum.year !== app.state.year) { if (await ensureData()) render(); else render(); return; }

  if (view === 'programs') {
    // ctx().programs는 '담은 학과'라서, 검색 대상은 전체 학과 목록으로 덮어쓴다 (담기 후 결과가 사라지던 문제)
    const keep = $('#search-results')?.scrollTop ?? 0;
    main.innerHTML = String(programsView({ ...ctx(), programs: app.data.programs, picked: pickedPrograms(), query: app.query, fromCache: app.data.fromCache }));
    const list = $('#search-results');
    if (list) list.scrollTop = keep;
  } else if (view === 'choose') {
    main.innerHTML = String(chooserView({ ...ctx(), tab: app.tab }));
  } else if (view === 'review') {
    main.innerHTML = String(reviewView(ctx()));
    fitPreview();
  } else {
    location.hash = '#programs';
  }
}

function fitPreview() {
  const s = $('.sheet-preview .sheet');
  if (s) fitSheet(s);
}

/** Render the printable sheet into #sheet-root (used by the 출력하기 button and by Ctrl+P). */
function prepareSheet() {
  const root = $('#sheet-root');
  if (!app.data || !app.state.year || app.data.curriculum.year !== app.state.year) {
    root.innerHTML = '';
    document.body.classList.remove('has-sheet');
    return;
  }
  root.innerHTML = String(sheetView(ctx()));
  root.style.cssText = 'display:block;position:absolute;left:-10000px;top:0';
  fitSheet(root.querySelector('.sheet'));
  root.style.cssText = '';
  document.body.classList.add('has-sheet');
}
let printRequested = false;

/** In-app confirmation (never the browser's confirm()). The safe choice is the default button. */
function askConfirm({ title, body, yes, no, onYes, onNo }) {
  const dlg = $('#confirm');
  dlg.innerHTML = String(html`<form method="dialog">
    <div class="dialog__head"><h2 id="confirm-title">${title}</h2></div>
    <div class="dialog__body"><p>${body}</p></div>
    <div class="dialog__foot">
      <button class="btn" value="yes">${yes}</button>
      <button class="btn btn--primary" value="keep" autofocus>${no}</button>
    </div></form>`);
  dlg.onclose = () => (dlg.returnValue === 'yes' ? onYes?.() : onNo?.());
  dlg.returnValue = '';
  dlg.showModal();
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('is-on'), 2400);
}

/* ---------- 이벤트 ---------- */
main.addEventListener('submit', (e) => {
  if (e.target.id === 'start-form') {
    e.preventDefault();
    const year = String(new FormData(e.target).get('year') ?? '');
    if (!year) return;
    const go = () => {
      app.state.year = year;
      app.error = null;
      persist();
      location.hash = '#programs';
    };
    const hasWork = app.state.programIds.length || Object.values(app.state.selection).some((n) => n.length);
    if (app.state.year && app.state.year !== year && hasWork) {
      askConfirm({
        title: '입학년도를 바꿀까요?',
        body: `${app.state.year}년 입학으로 고른 학과와 과목이 지워져요. 편제표가 해마다 달라서 그대로 옮길 수 없어요.`,
        yes: '바꾸고 지우기', no: '그대로 두기',
        onYes: () => { app.state = { ...EMPTY, student: app.state.student }; go(); },
        onNo: () => { const r = $(`input[name=year][value="${app.state.year}"]`); if (r) r.checked = true; },
      });
      return;
    }
    go();
  }
  if (e.target.getAttribute('id') === 'student-form') e.preventDefault();
});

main.addEventListener('change', (e) => {
  if (e.target.name === 'year') {
    const btn = $('#start-form button[type=submit]');
    if (btn) btn.disabled = false;
  }
});

main.addEventListener('input', (e) => {
  if (e.target.id === 'program-search') {
    app.query = e.target.value;
    $('#search-results').innerHTML = String(resultsList(app.data.programs, app.query, app.state.programIds));
  }
  // 입력칸 이름을 'id'로 두면 form.id가 그 입력칸을 가리키게 되어 저장이 안 됐다 — 이름을 studentId/studentName으로 쓴다
  if (e.target.closest('#student-form')) {
    const key = { studentId: 'id', studentName: 'name' }[e.target.name];
    if (!key) return;
    app.state.student = { ...app.state.student, [key]: e.target.value.trim() };
    persist();
    const preview = $('.sheet-preview');
    if (preview) { preview.innerHTML = String(sheetView(ctx())); fitPreview(); }
  }
});

main.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const { action } = el.dataset;
  if (el.getAttribute('aria-disabled') === 'true') {
    if (action === 'toggle') toast('이 선택군은 다 골랐어요. 바꾸려면 고른 과목을 먼저 빼세요.');
    return;
  }
  if (action === 'add-program') {
    if (app.state.programIds.length >= MAX_PROGRAMS) { toast(`희망 학과는 ${MAX_PROGRAMS}개까지 담을 수 있어요.`); return; }
    if (!app.state.programIds.includes(el.dataset.id)) app.state.programIds = [...app.state.programIds, el.dataset.id];
    persist(); render();
  } else if (action === 'jump-checks') {
    const box = $('#checks');
    box?.scrollIntoView({ behavior: 'smooth', block: 'start' }); box?.focus({ preventScroll: true });
  } else if (action === 'science-focus') {
    app.state.scienceFocus = el.checked;
    persist(); render();
  } else if (action === 'remove-program') {
    app.state.programIds = app.state.programIds.filter((id) => id !== el.dataset.id);
    persist(); render();
  } else if (action === 'toggle') {
    const before = app.state.selection;
    app.state.selection = toggleSubject(before, app.data.curriculum, el.dataset.group, el.dataset.name);
    const added = (app.state.selection[el.dataset.group] ?? []).includes(el.dataset.name);
    markFresh(added ? el.dataset.name : null);
    if (before === app.state.selection) toast('다른 선택군에서 이미 고른 과목이에요.');
    else {
      const was = checkPlan(before, app.data.curriculum).kem.over;
      if (!was && checkPlan(app.state.selection, app.data.curriculum).kem.over) toast('국어·영어·수학이 81학점을 넘었어요. 다른 과목으로 바꿔 주세요.');
    }
    persist();
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
    const again = $(`.subject[data-group="${CSS.escape(el.dataset.group)}"][data-name="${CSS.escape(el.dataset.name)}"]`);
    again?.focus({ preventScroll: true });
  } else if (action === 'tab' || action === 'goto-tab') {
    app.tab = el.dataset.tab;
    if (action === 'tab') { render(); $(`#tab-${app.tab}`)?.focus(); window.scrollTo(0, 0); }
  } else if (action === 'print') {
    printRequested = true;
    prepareSheet();
    window.print();
  } else if (action === 'retry') {
    app.error = null; render();
  }
});

// 학기 탭: 좌우 화살표로 이동
main.addEventListener('keydown', (e) => {
  if (!e.target.matches('.tab') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const tabs = $$('.tab');
  const i = tabs.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1);
  tabs[(i + tabs.length) % tabs.length].click();
});

window.addEventListener('beforeprint', prepareSheet);

window.addEventListener('afterprint', () => {
  if (!printRequested) return;
  printRequested = false;
  askConfirm({
    title: '이 기기에서 기록을 지울까요?',
    body: '학교 컴퓨터처럼 여러 사람이 쓰는 기기라면 지우는 게 좋아요. 내 기기라면 남겨 두고 나중에 고칠 수 있어요.',
    yes: '지우기', no: '남겨 두기',
    onYes: () => resetAll('기록을 지웠어요.'),
  });
});

/** 입학년도·희망 학과·고른 과목·학번과 이름을 모두 지우고 첫 화면으로 */
function resetAll(message) {
  clearState();
  app.state = { ...EMPTY, student: { id: '', name: '' } };
  app.tab = '2-1'; app.query = '';
  if (location.hash === '#start') render(); else location.hash = '#start';
  window.scrollTo(0, 0);
  toast(message);
}

$('#reset-all').addEventListener('click', () => {
  const s = app.state;
  const hasAnything = s.year || s.programIds.length || Object.values(s.selection).some((n) => n.length) || s.student.id || s.student.name;
  if (!hasAnything) { toast('지울 내용이 없어요.'); return; }
  askConfirm({
    title: '처음부터 다시 할까요?',
    body: '입학년도, 담은 희망 학과, 고른 과목, 과학중점과정 선택, 학번과 이름이 모두 지워져요. 지운 내용은 되돌릴 수 없어요.',
    yes: '모두 지우기', no: '취소',
    onYes: () => resetAll('모두 지웠어요. 처음부터 다시 골라 주세요.'),
  });
});

/* ---------- 안내 ---------- */
$('#open-guide').addEventListener('click', () => {
  const dlg = $('#guide');
  dlg.innerHTML = String(html`<div class="dialog__head"><h2 id="guide-title">고교학점제 안내</h2>
      <form method="dialog"><button class="btn btn--quiet btn--small">닫기</button></form></div>
    <div class="dialog__body">
      <ol class="guide">${GUIDE.map((g) => html`<li><h3>${g.title}</h3><ul>${g.body.map((b) => html`<li>${b}</li>`)}</ul></li>`)}</ol>
      <p class="guide__source">출처: 경기도교육청 「모두의 성장을 지원하는 경기 고교학점제」 안내 연수 자료</p>
    </div>`);
  dlg.showModal();
});

if (SCHOOL_NAME) $('#school-name').textContent = SCHOOL_NAME;
window.addEventListener('hashchange', () => { render(); main.focus({ preventScroll: true }); window.scrollTo(0, 0); });
render();
