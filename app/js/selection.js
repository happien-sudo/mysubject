import { findSubjectsAndAreas, normalizeName, areaOf, NATIONAL_SUBJECTS } from './match.js';

/** @typedef {import('./curriculum.js').Curriculum} Curriculum */
/** @typedef {import('./universities.js').Program} Program */
/** @typedef {Record<string, string[]>} Selection  groupId → chosen subject names */

const allGroups = (cur) => cur.semesters.flatMap((s) => s.groups);

/**
 * Add or remove one subject in one group, respecting the group's pick limit
 * and allowing a subject only once across all groups.
 * @returns {Selection} a new selection (or the same object when nothing changes)
 */
export function toggleSubject(state, curriculum, groupId, name) {
  const group = allGroups(curriculum).find((g) => g.id === groupId);
  if (!group || !group.subjects.some((s) => s.name === name)) return state;
  const current = state[groupId] ?? [];
  if (current.includes(name)) return { ...state, [groupId]: current.filter((n) => n !== name) };
  if (current.length >= group.pick) return state;
  const elsewhere = Object.entries(state).some(([gid, names]) => gid !== groupId && names.includes(name));
  if (elsewhere) return state;
  return { ...state, [groupId]: [...current, name] };
}

/** Drop groups and subjects that the (possibly edited) curriculum no longer has. */
export function pruneSelection(state, curriculum) {
  const out = {};
  for (const g of allGroups(curriculum)) {
    const names = (state[g.id] ?? []).filter((n) => g.subjects.some((s) => s.name === n)).slice(0, g.pick);
    if (state[g.id]) out[g.id] = names;
  }
  return out;
}

/** @returns {{ id: string, semester: string, pick: number, chosen: number, ok: boolean }[]} */
export function groupStatus(state, curriculum) {
  return allGroups(curriculum).map((g) => {
    const chosen = (state[g.id] ?? []).length;
    return { id: g.id, semester: g.semester, pick: g.pick, chosen, ok: chosen === g.pick };
  });
}

/** Names the school offers in all grades (alternation cells split into their parts). */
export function schoolSubjects(curriculum) {
  const names = [];
  for (const s of curriculum.firstYear ?? []) names.push(...s.name.split(' ↔ '));
  for (const sem of curriculum.semesters) {
    for (const s of sem.fixed) names.push(...s.name.split(' ↔ '));
    for (const g of sem.groups) for (const s of g.subjects) names.push(s.name);
  }
  return [...new Set(names)];
}

/** Subjects the student will take: school-assigned ones in any grade (not alternations) plus chosen electives. */
export function takenSubjects(state, curriculum) {
  const fixed = [...(curriculum.firstYear ?? []), ...curriculum.semesters.flatMap((s) => s.fixed)].filter((s) => !s.name.includes('↔')).map((s) => s.name);
  return [...new Set([...fixed, ...Object.values(state).flat()])];
}

/**
 * How a program's 핵심/권장(or 반영) text is covered by the student's plan.
 * @param {Program} program
 * @param {Curriculum} curriculum
 * @param {Selection} state
 */
export function coverage(program, curriculum, state) {
  const offered = schoolSubjects(curriculum);
  const offeredKeys = new Set(offered.map(normalizeName));
  const taken = takenSubjects(state, curriculum);
  const takenKeys = new Set(taken.map(normalizeName));
  const dictionary = [...offered, ...NATIONAL_SUBJECTS];
  // 교과 단위 충족은 2·3학년 과목만 센다(1학년 공통 과목은 모두가 듣는다)
  const firstYearKeys = new Set((curriculum.firstYear ?? []).map((s) => normalizeName(s.name)));
  const upper = taken.filter((n) => !firstYearKeys.has(normalizeName(n)));

  const parts = program.merged
    ? [['반영', program.core]]
    : [['핵심', program.core], ['권장', program.recommended]];

  return parts.map(([label, text]) => {
    const { subjects, areas } = findSubjectsAndAreas(text, dictionary);
    return {
      label,
      text,
      found: subjects,
      chosen: subjects.filter((n) => takenKeys.has(normalizeName(n))),
      notOffered: subjects.filter((n) => !offeredKeys.has(normalizeName(n))),
      areas: areas.map((area) => ({ area, chosen: upper.filter((n) => areaOf(n) === area) })),
    };
  });
}
