/** @typedef {{ id: string, region: string, area: string, university: string, college: string, program: string, core: string, recommended: string, merged: boolean, note: string }} Program */

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const text = (s) => String(s ?? '').trim();

/**
 * Read the "대학별 권장과목" tab. Rows 1–4 are titles/headers; data starts at row 5.
 * Columns: A 권역, B 지역, C 대학명, D 계열·단과대(또는 모집단위), E 학과, F 핵심과목, G 권장과목, H 비고.
 * Merged cells arrive with only the top-left value, so A–C are filled down.
 * @param {string[][]} rows
 * @returns {Program[]}
 */
export function parseUniversities(rows) {
  const out = [];
  const seen = new Map();
  let region = '', area = '', university = '';
  for (const r of rows.slice(4)) {
    region = clean(r[0]) || region;
    area = clean(r[1]) || area;
    university = clean(r[2]) || university;
    const d = clean(r[3]);
    const e = clean(r[4]);
    const program = e || d;
    if (!program) continue;
    const base = `${university}|${program}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.push({
      id: n === 1 ? base : `${base}#${n}`,
      region, area, university,
      college: e ? d : '',
      program,
      core: text(r[5]),
      recommended: text(r[6]),
      merged: text(r[6]) === '',
      note: text(r[7]) === '-' ? '' : text(r[7]),
    });
  }
  return out;
}
