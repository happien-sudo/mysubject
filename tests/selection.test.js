import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../app/js/csv.js';
import { parseCurriculum } from '../app/js/curriculum.js';
import { parseUniversities } from '../app/js/universities.js';
import { toggleSubject, pruneSelection, groupStatus, coverage } from '../app/js/selection.js';
import { fx } from './helpers.js';

const cur = parseCurriculum(parseCSV(fx('curriculum-2027.csv')), '2027');
const programs = parseUniversities(parseCSV(fx('universities.csv')));
const prog = (u, p) => programs.find((x) => x.university === u && x.program === p);
const pickAll = (names, gid = '2-1-A') => names.reduce((s, n) => toggleSubject(s, cur, gid, n), {});

test('group limit: fifth pick in 택4 is ignored', () => {
  const s = pickAll(['사회와 문화', '세계사', '물리학', '화학', '생명과학']);
  assert.deepEqual(s['2-1-A'], ['사회와 문화', '세계사', '물리학', '화학']);
});
test('toggle removes an already chosen subject', () => {
  const s = toggleSubject(pickAll(['물리학']), cur, '2-1-A', '물리학');
  assert.deepEqual(s['2-1-A'], []);
});
test('same subject cannot be chosen in two groups', () => {
  const fake = structuredClone(cur);
  fake.semesters[1].groups[1].subjects.push({ name: '물리학', raw: '물리학(일)', kind: '일', credits: 3 });
  let s = toggleSubject({}, fake, '2-1-A', '물리학');
  s = toggleSubject(s, fake, '2-2-B', '물리학');
  assert.equal(s['2-2-B'], undefined);
});
test('unknown subject or group is ignored', () => {
  assert.deepEqual(toggleSubject({}, cur, '2-1-A', '없는과목'), {});
  assert.deepEqual(toggleSubject({}, cur, '9-9-Z', '물리학'), {});
});
test('pruneSelection drops subjects and groups no longer in the curriculum', () => {
  const s = pruneSelection({ '2-1-A': ['물리학', '없는과목'], '9-9-Z': ['x'] }, cur);
  assert.deepEqual(s, { '2-1-A': ['물리학'] });
});
test('groupStatus marks incomplete groups', () => {
  const st = groupStatus(pickAll(['물리학', '화학', '생명과학', '지구과학']), cur);
  assert.equal(st.find((g) => g.id === '2-1-A').ok, true);
  assert.equal(st.find((g) => g.id === '2-2-A').ok, false);
  assert.equal(st.find((g) => g.id === '2-2-A').chosen, 0);
  assert.equal(st.length, 9);
});
test('coverage for 경희대 화학과: fixed subjects count as chosen, selected ones too', () => {
  const s = toggleSubject({}, cur, '3-1-A', '미적분Ⅱ');
  const [core, rec] = coverage(prog('경희대', '화학과'), cur, s);
  assert.equal(core.label, '핵심'); assert.equal(rec.label, '권장');
  assert.ok(core.found.includes('미적분Ⅱ'));
  assert.ok(core.chosen.includes('대수'));
  assert.ok(core.chosen.includes('미적분Ⅱ'));
  assert.ok(!core.chosen.includes('물질과 에너지'));
  assert.deepEqual(core.notOffered, []);
});
test('coverage marks subjects the school does not offer', () => {
  const p = { ...prog('경희대', '화학과'), core: '정치, 물리학', recommended: '', merged: true };
  const [only] = coverage(p, cur, {});
  assert.equal(only.label, '반영');
  assert.deepEqual(only.notOffered, ['정치']);
});
test('coverage reports 교과-level entries with chosen electives of that 교과', () => {
  const p = { ...prog('경희대', '화학과'), core: '수학, 과학', recommended: '', merged: true };
  const s = pickAll(['물리학', '화학']);
  const [only] = coverage(p, cur, s);
  const sci = only.areas.find((a) => a.area === '과학');
  assert.deepEqual(sci.chosen, ['물리학', '화학']);
  assert.ok(only.areas.find((a) => a.area === '수학').chosen.includes('대수'));
});

test('final-review #4: 1학년 subjects count as offered and taken', () => {
  const p = { ...prog('경희대', '화학과'), core: '체육1, 통합사회1', recommended: '', merged: true };
  const [only] = coverage(p, cur, {});
  assert.deepEqual(only.notOffered, []);
  assert.deepEqual(only.chosen, ['체육1', '통합사회1']);
});
