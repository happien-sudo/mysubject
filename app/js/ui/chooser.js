import { html } from './dom.js';
import { groupStatus, coverage, takenSubjects } from '../selection.js';
import { normalizeName } from '../match.js';
import { mark, subjectMarks, legend, kindOf, MARK_LABEL } from './common.js';

export const semesterLabel = (key) => `${key[0]}학년 ${key[2]}학기`;
const KIND_NAME = { 일: '일반', 진: '진로', 융: '융합' };

function subjectButton(s, group, chosen, full, marks, takenElsewhere) {
  const on = chosen.includes(s.name);
  const disabled = !on && (full || takenElsewhere);
  const kind = marks.get(normalizeName(s.name));
  const why = takenElsewhere && !on ? ' (다른 선택군에서 이미 고름)' : '';
  return html`<li><button type="button" class="subject" data-action="toggle" data-group="${group.id}" data-name="${s.name}"
      aria-pressed="${on}" ${disabled ? html`aria-disabled="true"` : ''}>
    <span class="subject__box" aria-hidden="true"></span>
    <span class="subject__name">${s.name}${kind ? html` ${mark(kind)}<span class="visually-hidden">${MARK_LABEL[kind]}</span>` : ''}<span class="visually-hidden">${why}</span></span>
    ${s.kind ? html`<span class="kind" title="${KIND_NAME[s.kind]} 선택">${KIND_NAME[s.kind]}</span>` : ''}
  </button></li>`;
}

function groupBlock(group, selection, marks) {
  const chosen = selection[group.id] ?? [];
  const full = chosen.length >= group.pick;
  const elsewhere = new Set(Object.entries(selection).filter(([g]) => g !== group.id).flatMap(([, n]) => n));
  const letter = group.id.split('-')[2];
  return html`<section class="panel group ${full ? 'is-full' : ''}" aria-labelledby="g-${group.id}">
    <div class="group__head">
      <h3 id="g-${group.id}">선택군 ${letter}</h3>
      <p class="group__count">
        <span class="pips" aria-hidden="true">${Array.from({ length: group.pick }, (_, i) => html`<i class="${i < chosen.length ? 'on' : ''}"></i>`)}</span>
        ${group.subjects.length}과목 중 <strong>${chosen.length}/${group.pick}</strong>개 선택, 과목당 ${group.credits}학점</p>
    </div>
    <ul class="subjects">${group.subjects.map((s) => subjectButton(s, group, chosen, full, marks, elsewhere.has(s.name)))}</ul>
  </section>`;
}

/* 방금 담은 과목은 과목표에서 잠깐 분필색으로 표시해 어디에 들어갔는지 보여 준다 */
let fresh = null;
export const markFresh = (name) => { fresh = name; };

export function timetable(curriculum, selection) {
  const justAdded = fresh;
  fresh = null;
  return html`<section class="timetable" aria-label="내 과목표">
    <h2>내 2·3학년 과목표</h2>
    <div class="timetable__grid">
      ${curriculum.semesters.map((sem) => {
        const picks = sem.groups.flatMap((g) => selection[g.id] ?? []);
        return html`<div class="timetable__col">
          <h3>${semesterLabel(sem.key)}</h3>
          <ul>
            ${sem.fixed.map((s) => html`<li class="is-fixed">${s.name}</li>`)}
            ${picks.map((n) => html`<li class="is-pick ${n === justAdded ? 'is-new' : ''}">${n}</li>`)}
            ${picks.length ? '' : html`<li class="timetable__empty">선택 과목 없음</li>`}
          </ul>
        </div>`;
      })}
    </div>
  </section>`;
}

export function coverageSummary(programs, curriculum, selection) {
  if (!programs.length) {
    return html`<section class="panel cover"><h2>학과별 충족 현황</h2><p class="muted" style="font-size:.875rem">담은 학과가 없어요. <a href="#programs">학과 담기</a></p></section>`;
  }
  return html`<section class="panel cover" aria-label="학과별 충족 현황">
    <h2>학과별 충족 현황</h2>
    ${programs.map((p) => html`<div class="cover__item">
      <h3>${p.university} ${p.program}</h3>
      ${coverage(p, curriculum, selection).map((part) => {
        const kind = kindOf(part.label);
        const lines = [];
        if (part.found.length) {
          const pct = Math.round((part.chosen.length / part.found.length) * 100);
          lines.push(html`<div class="cover__row"><span>${mark(kind)} ${MARK_LABEL[kind]}</span><span><strong>${part.chosen.length}</strong> / ${part.found.length}과목</span></div>
            <div class="meter" aria-hidden="true"><span style="width:${pct}%"></span></div>`);
        }
        for (const a of part.areas) {
          lines.push(html`<div class="cover__row"><span>${mark(kind)} ${a.area} 교과</span><span><strong>${a.chosen.length}</strong>과목 들음</span></div>`);
        }
        if (part.notOffered.length) lines.push(html`<div class="cover__row"><span>미개설: ${part.notOffered.join(', ')}</span></div>`);
        return lines;
      })}
    </div>`)}
  </section>`;
}

/** 선택 유의사항: 국·영·수 81학점과 과학중점과정 요건을 고르는 동안 바로 보여 준다 */
export function checksPanel(check, { link = 'tab' } = {}) {
  const { kem, science } = check;
  const pct = Math.min(100, Math.round((kem.used / kem.limit) * 100));
  const go = (tab, text) => link === 'tab'
    ? html`<button type="button" class="linkish" data-action="tab" data-tab="${tab}">${text}</button>`
    : html`<a href="#choose" data-action="goto-tab" data-tab="${tab}">${text}</a>`;
  const forced = kem.forced.map((f) => html` + ${f.label} ${f.credits}학점`);
  const kemIssue = check.issues.find((i) => i.id === 'kem');
  return html`<section class="panel checks" id="checks" tabindex="-1" aria-label="선택 유의사항 점검">
    <h2>선택 유의사항 점검</h2>
    <div class="cover__row"><span>국어·영어·수학 합계</span><span><strong class="${kem.over ? 'is-over' : ''}">${kem.used}</strong> / ${kem.limit}학점</span></div>
    <div class="meter ${kem.over ? 'meter--over' : ''}" aria-hidden="true"><span style="width:${pct}%"></span></div>
    <p class="checks__note">학교 지정 ${kem.fixed}학점${forced}을 빼면, 직접 고르는 국·영·수 과목은 <strong>${kem.room}학점(${Math.floor(kem.room / 3)}과목)</strong>까지예요. 지금 ${kem.chosen}학점 골랐어요.</p>
    ${kemIssue ? html`<p class="checks__alert" role="alert">${kemIssue.text} ${kemIssue.tab ? go(kemIssue.tab, '고치러 가기') : ''}</p>` : ''}
    <label class="checks__toggle"><input type="checkbox" data-action="science-focus" ${science.wanted ? html`checked` : ''}> 과학중점과정을 희망해요</label>
    ${science.wanted ? html`<ul class="checks__list">
      ${science.items.map((i) => html`<li class="${i.ok ? 'is-ok' : i.level === 'warn' ? 'is-warn' : 'is-bad'}">
        <span class="checks__icon" aria-hidden="true">${i.ok ? '✓' : '!'}</span>
        <span>${i.label} <span class="checks__have">(${i.have}/${i.need}${i.unit ?? '과목'})</span>
        ${i.ok ? '' : go(i.tab, `${semesterLabel(i.tab)} 보기`)}</span>
      </li>`)}
    </ul>
    ${science.ok ? html`<p class="checks__ok">과학중점과정 요건을 모두 채웠어요.</p>` : ''}` : ''}
  </section>`;
}

export function chooserView({ curriculum, selection, programs, tab, check }) {
  const marks = subjectMarks(programs, curriculum, selection);
  const status = groupStatus(selection, curriculum);
  const current = curriculum.semesters.find((s) => s.key === tab) ?? curriculum.semesters[0];
  const allOk = status.every((g) => g.ok);
  return html`<div class="wrap">
    <div class="page-head">
      <div>
        <h1>학기별로 선택과목을 골라 주세요</h1>
        <p>선택군마다 정해진 개수만큼 골라요. 다 고르면 그 선택군의 나머지 과목은 잠겨요. 바꾸려면 고른 과목을 다시 눌러 빼면 돼요.</p>
      </div>
      ${legend}
    </div>
    <div class="choose">
      <div>
        <div class="tabs" role="tablist" aria-label="학기">
          ${curriculum.semesters.map((sem) => {
            const st = status.filter((g) => g.semester === sem.key);
            const done = st.every((g) => g.ok);
            const picked = st.reduce((n, g) => n + g.chosen, 0);
            const need = st.reduce((n, g) => n + g.pick, 0);
            return html`<button type="button" role="tab" class="tab" id="tab-${sem.key}" data-action="tab" data-tab="${sem.key}"
              aria-selected="${sem.key === current.key}" aria-controls="panel-sem">
              ${semesterLabel(sem.key)}
              ${need ? html`<span class="tab__state ${done ? 'tab__state--ok' : ''}">${done ? '완료' : `${picked}/${need}`}</span>` : ''}
            </button>`;
          })}
        </div>
        ${check.issues.some((i) => i.level === 'error') ? html`<p class="checks-jump" role="status">과목 선택 유의사항에 맞지 않는 곳이 ${check.issues.filter((i) => i.level === 'error').length}군데 있어요. <button type="button" class="linkish" data-action="jump-checks">점검 내용 보기</button></p>` : ''}
        <div id="panel-sem" role="tabpanel" aria-labelledby="tab-${current.key}">
          ${current.fixed.length ? html`<section class="panel fixed">
            <h3>학교가 정한 과목 (모두 들어요)</h3>
            <ul>${current.fixed.map((s) => {
              const k = marks.get(normalizeName(s.name));
              return html`<li>${s.name}${k ? html` ${mark(k)}` : ''}</li>`;
            })}</ul>
          </section>` : ''}
          ${current.groups.length ? current.groups.map((g) => groupBlock(g, selection, marks))
            : html`<p class="muted">이 학기에는 고를 선택과목이 없어요.</p>`}
        </div>
        <div class="actions actions--end">
          <a class="btn btn--quiet" href="#programs">이전</a>
          ${nextSemester(curriculum, current.key)
            ? html`<button type="button" class="btn" data-action="tab" data-tab="${nextSemester(curriculum, current.key)}">다음 학기</button>` : ''}
          <a class="btn ${allOk ? 'btn--primary' : ''}" href="#review">확인하고 출력하기</a>
        </div>
      </div>
      <aside class="plan">
        ${checksPanel(check)}
        ${timetable(curriculum, selection)}
        ${coverageSummary(programs, curriculum, selection)}
      </aside>
    </div>
  </div>`;
}

function nextSemester(curriculum, key) {
  const i = curriculum.semesters.findIndex((s) => s.key === key);
  return curriculum.semesters[i + 1]?.key ?? null;
}

export { takenSubjects };
