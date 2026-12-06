import { html } from './dom.js';
import { coverage } from '../selection.js';
import { normalizeName } from '../match.js';
import { MARK, MARK_LABEL, kindOf, subjectMarks } from './common.js';
import { semesterLabel } from './chooser.js';
import { SCHOOL_NAME, JOINT_COURSE_NOTE } from '../config.js';
import { creditSummary, KEM_WARNING } from '../credits.js';
import { checkPlan } from '../rules.js';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
};

const withMark = (name, marks, credits) => {
  const k = marks.get(normalizeName(name));
  return html`${k ? html`<span class="sm sm--${k}">${MARK[k]}</span>` : ''}<span class="nm">${name}</span>${credits ? html`<span class="cr">${credits}</span>` : ''}`;
};

const semCredits = (sem, selection) =>
  sem.fixed.reduce((n, f) => n + (f.credits ?? 0), 0)
  + sem.groups.reduce((n, g) => n + (selection[g.id] ?? []).length * g.credits, 0);

const LIST_MAX = 8;
/** One line listing subjects; long lists collapse to a count so the page stays one sheet. */
const listLine = (label, names) => {
  if (!names.length) return '';
  if (names.length > LIST_MAX) return html`<p class="sheet__miss">${label} ${names.length}개: ${names.slice(0, LIST_MAX).join(', ')} 외 ${names.length - LIST_MAX}개</p>`;
  return html`<p class="sheet__miss">${label}: ${names.join(', ')}</p>`;
};

/** The one-page A4 handout. Used both for the on-screen preview and for printing. */
export function sheetView({ curriculum, selection, programs, student, year, check }) {
  const marks = subjectMarks(programs, curriculum, selection);
  const allSems = [...(curriculum.earlier ?? []), ...curriculum.semesters];
  const credits = creditSummary(selection, curriculum);
  const { science } = check ?? checkPlan(selection, curriculum);
  const sciMissing = science.wanted ? science.items.filter((i) => !i.ok && i.level === 'error') : [];
  const anyNotOffered = programs.some((p) => coverage(p, curriculum, selection).some((c) => c.notOffered.length));
  return html`<article class="sheet" aria-label="출력지 미리보기">
    <header class="sheet__head">
      <div>
        <p class="sheet__school">${SCHOOL_NAME || ''} ${year}학년도 입학생</p>
        <h1 class="sheet__title">2·3학년 선택과목 설계서</h1>
      </div>
      <p class="sheet__date">${today()}</p>
    </header>
    <table class="sheet__who">
      <tr><th>학번</th><td>${student.id || ''}</td><th>이름</th><td>${student.name || ''}</td></tr>
      <tr><th>희망 학과</th><td colspan="3">${programs.length
        ? programs.map((p, i) => html`<span class="sheet__prog">${i + 1}) ${p.university} ${p.program}</span>`)
        : '아직 정하지 않음'}</td></tr>
    </table>

    <h2 class="sheet__h">학기별 과목${science.wanted ? html` <span class="sheet__badge ${sciMissing.length ? 'sheet__badge--todo' : ''}">${sciMissing.length ? '과학중점과정 희망 (요건 미충족)' : '과학중점과정'}</span>` : ''}</h2>
    <table class="sheet__plan">
      <thead><tr>${allSems.map((s) => html`<th>${semesterLabel(s.key)}<span class="th-cr">${semCredits(s, selection)}학점</span></th>`)}</tr></thead>
      <tbody><tr>${allSems.map((s) => html`<td>
        <ul>
          ${s.fixed.map((f) => html`<li class="is-fixed">${withMark(f.name, marks, f.credits)}</li>`)}
          ${s.groups.flatMap((g) => (selection[g.id] ?? []).map((n) => html`<li class="is-pick">${withMark(n, marks, g.credits)}</li>`))}
        </ul>
      </td>`)}</tr></tbody>
    </table>
    <table class="sheet__credits">
      <thead><tr>${credits.groups.map((g) => html`<th>${g.key}</th>`)}<th class="kem">국·영·수 합계</th><th class="sum">총 학점</th></tr></thead>
      <tbody><tr>${credits.groups.map((g) => html`<td>${g.credits}</td>`)}<td class="kem">${credits.kem}</td><td class="sum">${credits.total}</td></tr></tbody>
    </table>
    ${credits.overKemLimit ? html`<p class="sheet__kemwarn">${KEM_WARNING}</p>` : ''}
    ${sciMissing.length ? html`<p class="sheet__kemwarn">과학중점과정 요건 미충족: ${sciMissing.map((i) => `${i.label} (현재 ${i.have}${i.unit ?? '과목'})`).join(' / ')}</p>` : ''}
    <p class="sheet__legend"><span class="lg-pick">내가 고른 과목</span> &nbsp; <span class="lg-fixed">학교가 정한 과목</span> &nbsp; 숫자: 학점 &nbsp; 생활·교양: 기술·가정, 정보, 제2외국어, 한문, 교양 &nbsp; ${MARK.core} 핵심 &nbsp; ${MARK.rec} 권장 &nbsp; ${MARK.merged} 반영(구분 없음)</p>

    ${programs.length ? html`<h2 class="sheet__h">희망 학과별 요구 과목</h2>
    <div class="sheet__cover">
      ${programs.map((p, i) => html`<section>
        <h3>${i + 1}) ${p.university} ${p.program}</h3>
        ${coverage(p, curriculum, selection).map((part) => {
          const kind = kindOf(part.label);
          const missing = part.found.filter((n) => !part.chosen.includes(n) && !part.notOffered.includes(n));
          return html`<div class="sheet__req req--${kind}">
            <p><strong>${MARK[kind]} ${MARK_LABEL[kind]}</strong>
              ${part.found.length ? html` 찾은 과목 ${part.found.length}개 중 ${part.chosen.length}개 들음` : ''}
              ${part.areas.map((a) => html` / ${a.area} 교과 ${a.chosen.length}과목 들음`)}</p>
            <p class="sheet__orig">${part.text && part.text !== '-' ? part.text : '따로 정하지 않음'}</p>
            ${listLine('안 고른 과목', missing)}
            ${listLine('우리 학교 미개설', part.notOffered)}
          </div>`;
        })}
      </section>`)}
    </div>
    <p class="sheet__clipnote">내용이 길어 일부를 줄였어요. 원문은 화면의 희망 학과 단계에서 확인하세요.</p>
    ${anyNotOffered ? html`<p class="sheet__note">${JOINT_COURSE_NOTE}</p>` : ''}` : ''}

    <footer class="sheet__sign">
      <span>학생 확인 ____________</span><span>담임 확인 ____________</span>
    </footer>
  </article>`;
}
