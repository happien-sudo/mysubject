import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../app/js/csv.js';
import { parseCurriculum } from '../app/js/curriculum.js';
import { creditSummary, isScienceFocus, subjectGroupOf, CREDIT_GROUPS } from '../app/js/credits.js';
import { fx } from './helpers.js';

const cur = parseCurriculum(parseCSV(fx('curriculum-2027.csv')), '2027');
const fullSelection = (pick2_1) => {
  const s = {};
  for (const sem of cur.semesters) for (const g of sem.groups) s[g.id] = g.subjects.slice(0, g.pick).map((x) => x.name);
  if (pick2_1) s['2-1-A'] = pick2_1;
  return s;
};

test('a complete plan adds up to the 174 교과 credits of the 편제표', () => {
  const r = creditSummary(fullSelection(), cur);
  assert.equal(r.total, 174);
  assert.equal(r.groups.reduce((n, g) => n + g.credits, 0), 174);
  assert.deepEqual(r.unknown, []);
});
test('국어·수학·영어 sum equals the three group totals', () => {
  const r = creditSummary(fullSelection(), cur);
  const get = (k) => r.groups.find((g) => g.key === k).credits;
  assert.equal(r.kem, get('국어') + get('수학') + get('영어'));
  assert.ok(get('국어') >= 8 + 9); // 공통국어1·2 + 문학·독서와 작문·화법과 언어
});
test('subjects not in the national list fall back by keyword', () => {
  assert.equal(subjectGroupOf('융합사고 수학'), '수학');
  assert.equal(subjectGroupOf('미술 ↔ 음악'), '예술');
  assert.equal(subjectGroupOf('중국 언어와 역사의 이해1'), '생활·교양');
  assert.equal(subjectGroupOf('한국사1'), '사회');
});
test('group order is the 교과(군) order', () => {
  assert.deepEqual(CREDIT_GROUPS.map((g) => g.key), ['국어', '수학', '영어', '사회', '과학', '체육', '예술', '생활·교양']);
});
test('과학중점과정 when 2학년 1학기 has all four science subjects', () => {
  assert.equal(isScienceFocus(fullSelection(['물리학', '화학', '생명과학', '지구과학']), cur), true);
  assert.equal(isScienceFocus(fullSelection(['물리학', '화학', '생명과학', '세계사']), cur), false);
  assert.equal(isScienceFocus({}, cur), false);
});

import { KEM_LIMIT } from '../app/js/credits.js';
test('국·영·수 limit is 81 and flagged only when exceeded', () => {
  assert.equal(KEM_LIMIT, 81);
  const r = creditSummary(fullSelection(), cur);
  assert.equal(r.overKemLimit, r.kem > 81);
  const fixedOnly = creditSummary({}, cur);
  assert.equal(fixedOnly.overKemLimit, fixedOnly.kem > 81);
});
