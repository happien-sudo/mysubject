import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../app/js/csv.js';
import { parseCurriculum, parseSubjectCell } from '../app/js/curriculum.js';
import { fx } from './helpers.js';

const c = parseCurriculum(parseCSV(fx('curriculum-2027.csv')), '2027');

test('four semesters', () => assert.deepEqual(c.semesters.map((s) => s.key), ['2-1', '2-2', '3-1', '3-2']));
test('2-1 group pick 4 of 8', () => {
  const g = c.semesters[0].groups[0];
  assert.equal(g.pick, 4); assert.equal(g.credits, 3); assert.equal(g.subjects.length, 8);
  assert.equal(g.subjects[0].name, '사회와 문화'); assert.equal(g.subjects[0].kind, '일');
  assert.equal(g.id, '2-1-A');
});
test('2-2 has 택5 group of 13 and 택1 group of 4', () => {
  assert.deepEqual(c.semesters[1].groups.map((g) => [g.pick, g.subjects.length]), [[5, 13], [1, 4]]);
});
test('3-1 has three groups: 택1, 택4, 택1', () => {
  assert.deepEqual(c.semesters[2].groups.map((g) => g.pick), [1, 4, 1]);
});
test('fixed subjects of 2-1 include 문학', () => assert.ok(c.semesters[0].fixed.some((s) => s.name === '문학')));
test('alternation cell is fixed and joined', () => {
  assert.ok(c.semesters[2].fixed.some((s) => s.name === '음악 감상과 비평 ↔ 미술 감상과 비평'));
});
test('2025 fixture parses with same group shape', () => {
  const c25 = parseCurriculum(parseCSV(fx('curriculum-2025.csv')), '2025');
  assert.deepEqual(c25.semesters[1].groups.map((g) => g.pick), [5, 1]);
});
test('parseSubjectCell strips kind suffix and keeps raw', () => {
  assert.deepEqual(parseSubjectCell('미적분Ⅱ(진)', '3\n[택1]'), { name: '미적분Ⅱ', raw: '미적분Ⅱ(진)', kind: '진', credits: 3 });
  assert.equal(parseSubjectCell('융합사고 수학', '3').kind, null);
});

test('1학년 semesters are kept with their own keys', () => {
  assert.deepEqual(c.earlier.map((s) => s.key), ['1-1', '1-2']);
  assert.ok(c.earlier[0].fixed.some((s) => s.name === '공통국어1'));
  assert.ok(c.earlier[1].fixed.some((s) => s.name === '공통국어2'));
  assert.equal(c.firstYear.length, c.earlier[0].fixed.length + c.earlier[1].fixed.length);
});
