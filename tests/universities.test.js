import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../app/js/csv.js';
import { parseUniversities } from '../app/js/universities.js';
import { fx } from './helpers.js';

const p = parseUniversities(parseCSV(fx('universities.csv')));

test('fill-down and count', () => {
  assert.equal(p.length, 1358);
  assert.equal(new Set(p.map((x) => x.university)).size, 47);
  assert.ok(p.some((x) => x.university === '강원대 (춘천)'));
});
test('merged row flagged', () => {
  const x = p.find((x) => x.university === '가톨릭대' && x.program === '국어국문학과');
  assert.equal(x.merged, true);
});
test('department column wins over college column', () => {
  const x = p.find((x) => x.university === '경희대' && x.program === '컴퓨터공학과');
  assert.equal(x.college, '컴퓨터');
  assert.equal(x.core, '대수, 미적분Ⅰ, 확률과 통계, 미적분Ⅱ, 기하');
  assert.equal(x.recommended, '인공지능 수학');
  assert.equal(x.merged, false);
});
test('ids are unique', () => {
  assert.equal(new Set(p.map((x) => x.id)).size, p.length);
});
