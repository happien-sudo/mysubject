/** @typedef {{ name: string, raw: string, kind: '일'|'진'|'융'|null, credits: number|null }} Subject */
/** @typedef {{ id: string, semester: string, pick: number, credits: number, subjects: Subject[] }} Group */
/** @typedef {{ key: string, label: string, fixed: Subject[], groups: Group[] }} Semester */
/** @typedef {{ year: string, semesters: Semester[], earlier: Semester[], firstYear: Subject[] }} Curriculum  earlier: 1학년 학기들(선택 없음), firstYear: 그 과목을 모은 것 */

const SEMESTERS = [
  ['2학년 1학기', '2-1'], ['2학년 2학기', '2-2'], ['3학년 1학기', '3-1'], ['3학년 2학기', '3-2'],
];
const GROUP_START = /(\d+(?:\.\d+)?)\s*\[\s*택\s*(\d+)\s*\]/;
const KIND = /\((일|진|융)\)/g;

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function toNumber(s) {
  const m = String(s ?? '').match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

/**
 * @param {string} raw  subject cell as written in the sheet, e.g. "미적분Ⅱ(진)" or "미술(일)↔음악(일)"
 * @param {string} [credits] credit cell, e.g. "3" or "3\n[택4]"
 * @returns {Subject}
 */
export function parseSubjectCell(raw, credits) {
  const kinds = [...String(raw).matchAll(KIND)].map((m) => m[1]);
  const parts = String(raw).split('↔').map((p) => clean(p.replace(KIND, '')));
  return {
    name: parts.join(' ↔ '),
    raw: String(raw),
    kind: /** @type {any} */ (kinds[0] ?? null),
    credits: toNumber(credits),
  };
}

const first = (r) => clean(r[0]);

/**
 * Read a school curriculum grid (편제표) exported as CSV.
 * @param {string[][]} rows
 * @param {string} year
 * @returns {Curriculum}
 */
export function parseCurriculum(rows, year) {
  const headerIdx = rows.findIndex((r) => r.some((v) => clean(v) === '2학년 1학기'));
  if (headerIdx < 0) throw new Error('편제표에서 학기 머리행(2학년 1학기)을 찾지 못했어요.');
  const header = rows[headerIdx].map(clean);
  const cols = SEMESTERS.map(([label, key]) => ({ label, key, col: header.indexOf(label) }))
    .filter((s) => s.col >= 0);

  const nextIdx = (from, pred) => {
    for (let i = from; i < rows.length; i++) if (pred(rows[i])) return i;
    return rows.length;
  };
  const fixedStart = nextIdx(headerIdx + 1, (r) => first(r) === '과목명') + 1;
  const fixedEnd = nextIdx(fixedStart, (r) => first(r) === '계');
  const electiveMark = nextIdx(fixedEnd, (r) => first(r) === '개별 학생 선택');
  const electiveStart = nextIdx(electiveMark, (r) => first(r) === '과목명') + 1;
  const electiveEnd = nextIdx(electiveStart, (r) => first(r) === '계');

  const semesters = cols.map(({ label, key, col }) => {
    const fixed = [];
    for (let i = fixedStart; i < fixedEnd; i++) {
      const name = clean(rows[i][col]);
      if (name) fixed.push(parseSubjectCell(rows[i][col], rows[i][col + 1]));
    }
    const groups = [];
    let current = null;
    for (let i = electiveStart; i < electiveEnd; i++) {
      const cell = rows[i][col];
      const creditCell = String(rows[i][col + 1] ?? '');
      const start = creditCell.match(GROUP_START);
      if (start) {
        current = {
          id: `${key}-${String.fromCharCode(65 + groups.length)}`,
          semester: key,
          pick: Number(start[2]),
          credits: Number(start[1]),
          subjects: [],
        };
        groups.push(current);
      }
      if (clean(cell) && current) {
        current.subjects.push({ ...parseSubjectCell(cell, creditCell), credits: current.credits });
      }
    }
    return { key, label, fixed, groups };
  });
  const earlier = [['1학년 1학기', '1-1'], ['1학년 2학기', '1-2']].map(([label, key]) => {
    const col = header.indexOf(label);
    const fixed = [];
    if (col >= 0) {
      for (let i = fixedStart; i < fixedEnd; i++) {
        if (clean(rows[i][col])) fixed.push(parseSubjectCell(rows[i][col], rows[i][col + 1]));
      }
    }
    return { key, label, fixed, groups: [] };
  }).filter((s) => s.fixed.length);
  const firstYear = earlier.flatMap((s) => s.fixed);
  return { year, semesters, earlier, firstYear };
}
