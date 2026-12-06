import { html } from './dom.js';
import { coverage } from '../selection.js';
import { mark, kindOf, legend } from './common.js';

export const MAX_PROGRAMS = 3;
const MAX_RESULTS = 50;

/** Search by university and program words; every word must appear. */
export function searchPrograms(programs, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return programs.filter((p) => {
    const hay = `${p.university} ${p.college} ${p.program} ${p.area} ${p.region}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

function requirementBlock(part) {
  const kind = kindOf(part.label);
  const label = { core: '핵심과목', rec: '권장과목', merged: '반영과목' }[kind];
  const empty = !part.text || part.text === '-';
  return html`<div class="req">
    <p class="req__label req__label--${kind}">${mark(kind)} ${label}</p>
    ${empty ? html`<p class="req__none">따로 정하지 않았어요.</p>` : html`
      <p class="req__text">${part.text}</p>
      ${part.found.length || part.areas.length ? html`<div class="chips" aria-label="우리 학교 개설 여부">
        ${part.found.map((n) => html`<span class="chip ${part.notOffered.includes(n) ? 'chip--off' : ''}">${n}</span>`)}
        ${part.areas.map((a) => html`<span class="chip chip--area">${a.area} 교과</span>`)}
      </div>` : ''}`}
  </div>`;
}

export function programCard(p, index, curriculum, selection) {
  const parts = coverage(p, curriculum, selection);
  return html`<article class="panel program">
    <div class="program__head">
      <span class="program__rank" aria-label="${index + 1}지망">${index + 1}</span>
      <div class="program__title">
        <h3>${p.university} ${p.program}</h3>
        <small>${[p.region, p.area, p.college].filter(Boolean).join(', ')}</small>
      </div>
      <button type="button" class="btn btn--quiet btn--small" data-action="remove-program" data-id="${p.id}">빼기</button>
    </div>
    ${parts.map(requirementBlock)}
    ${p.note ? html`<div class="req"><p class="req__label">비고</p><p class="req__text">${p.note}</p></div>` : ''}
  </article>`;
}

export function resultsList(programs, query, pickedIds) {
  if (!query.trim()) return html`<p class="search__empty">대학 이름이나 학과 이름을 입력해 보세요. 예: 경희대 화학, 컴퓨터, 간호</p>`;
  const found = searchPrograms(programs, query);
  if (!found.length) return html`<p class="search__empty">"${query}"에 맞는 학과가 없어요. 대학 이름만, 또는 학과 이름의 앞부분만 입력해 보세요.</p>`;
  const full = pickedIds.length >= MAX_PROGRAMS;
  return html`${found.slice(0, MAX_RESULTS).map((p) => {
    const picked = pickedIds.includes(p.id);
    return html`<div class="result">
      <div class="result__name"><strong>${p.university}</strong> ${p.program}<small>${[p.area, p.college].filter(Boolean).join(', ')}</small></div>
      <button type="button" class="btn btn--small" data-action="add-program" data-id="${p.id}" ${picked || full ? html`disabled` : ''}>${picked ? '담음' : '담기'}</button>
    </div>`;
  })}
  <p class="search__count" style="padding:.5rem .875rem">${found.length > MAX_RESULTS ? `${found.length}개 중 ${MAX_RESULTS}개를 보여 줘요. 더 자세히 입력해 보세요.` : `${found.length}개`}</p>`;
}

export function programsView({ programs, picked, curriculum, selection, query, fromCache }) {
  return html`<div class="wrap">
    ${fromCache ? html`<p class="notice">인터넷에 연결되지 않아 마지막으로 받은 자료를 보여 줘요.</p>` : ''}
    <div class="page-head">
      <div>
        <h1>희망 대학·학과를 담아 주세요</h1>
        <p>최대 ${MAX_PROGRAMS}개까지 담을 수 있어요. 담은 학과의 핵심과목과 권장과목이 다음 단계에서 과목 옆에 표시돼요.</p>
      </div>
      ${legend}
    </div>
    <div class="programs">
      <section class="search" aria-label="학과 찾기">
        <div class="field">
          <label for="program-search">대학·학과 찾기</label>
          <input class="input" id="program-search" type="search" autocomplete="off" placeholder="예: 경희대 화학" value="${query}">
        </div>
        <div class="search__results" id="search-results" aria-live="polite">${resultsList(programs, query, picked.map((p) => p.id))}</div>
      </section>
      <section aria-label="담은 학과">
        <div class="picked" id="picked">
          ${picked.length ? picked.map((p, i) => programCard(p, i, curriculum, selection))
            : html`<div class="picked__empty">아직 담은 학과가 없어요. 왼쪽에서 찾아 담아 보세요.<br>진로를 아직 못 정했다면 학과 없이 다음으로 넘어가도 돼요.</div>`}
        </div>
        <div class="actions actions--end">
          <a class="btn btn--quiet" href="#start">이전</a>
          <a class="btn btn--primary" href="#choose">${picked.length ? '과목 고르기' : '학과 없이 과목 고르기'}</a>
        </div>
      </section>
    </div>
  </div>`;
}
