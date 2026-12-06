// Usage: node tools/make_worst_state.mjs [merged|split]
// Prints a saved-state JSON with the 3 programs whose requirement text is longest, all groups filled.
import { readFileSync } from 'node:fs';
const root = new URL('../app/', import.meta.url);
const { parseCSV } = await import(new URL('js/csv.js', root));
const { parseUniversities } = await import(new URL('js/universities.js', root));
const { parseCurriculum } = await import(new URL('js/curriculum.js', root));
const mode = process.argv[2] ?? 'split';
const read = (f) => readFileSync(new URL(`data/${f}`, root), 'utf8');
const programs = parseUniversities(parseCSV(read('universities.csv'))).filter((p) => (mode === 'merged' ? p.merged : !p.merged));
const longest = programs.sort((a, b) => (b.core + b.recommended).length - (a.core + a.recommended).length).slice(0, 3);
const cur = parseCurriculum(parseCSV(read('curriculum-2027.csv')), '2027');
const selection = {};
for (const s of cur.semesters) for (const g of s.groups) selection[g.id] = g.subjects.slice(0, g.pick).map((x) => x.name);
console.log(JSON.stringify({ year: '2027', programIds: longest.map((x) => x.id), selection, student: { id: '10305', name: '홍길동' } }));
