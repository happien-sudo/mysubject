import { html } from './dom.js';
import { coverage } from '../selection.js';
import { normalizeName } from '../match.js';

export const MARK = { core: '●', rec: '○', merged: '◆' };
export const MARK_LABEL = { core: '핵심과목', rec: '권장과목', merged: '반영과목' };
const LABEL_KIND = { 핵심: 'core', 권장: 'rec', 반영: 'merged' };
const RANK = { core: 3, merged: 2, rec: 1 };

export const kindOf = (label) => LABEL_KIND[label];
export const mark = (kind) => html`<span class="mark mark--${kind}" aria-hidden="true">${MARK[kind]}</span>`;

export function programTitle(p) {
  return `${p.university} ${p.program}`;
}

/** normalized subject name → strongest mark among the student's chosen programs */
export function subjectMarks(programs, curriculum, selection) {
  const out = new Map();
  for (const p of programs) {
    for (const part of coverage(p, curriculum, selection)) {
      const kind = kindOf(part.label);
      for (const name of part.found) {
        const key = normalizeName(name);
        if (!out.has(key) || RANK[kind] > RANK[out.get(key)]) out.set(key, kind);
      }
    }
  }
  return out;
}

export const legend = html`<p class="legend">
  <span>${mark('core')} 핵심과목</span><span>${mark('rec')} 권장과목</span><span>${mark('merged')} 반영과목(핵심·권장 구분 없음)</span>
</p>`;
