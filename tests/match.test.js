import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSubjects, normalizeName, NATIONAL_SUBJECTS } from '../app/js/match.js';

test('longest first, no overlap', () => {
  assert.deepEqual(findSubjects('화학, 화학 반응의 세계', ['화학', '화학반응의 세계']), ['화학', '화학반응의 세계']);
  assert.deepEqual(findSubjects('화학 반응의 세계', ['화학', '화학반응의 세계']), ['화학반응의 세계']);
});
test('roman numeral and spacing variants', () => {
  assert.deepEqual(findSubjects('미적분I, 미적분 Ⅱ', ['미적분Ⅰ', '미적분Ⅱ']), ['미적분Ⅰ', '미적분Ⅱ']);
});
test('does not match inside department names', () => {
  assert.deepEqual(findSubjects('물리학과 진학 희망자', ['물리학']), []);
});
test('does not match the tail of a longer word', () => {
  assert.deepEqual(findSubjects('심화중국어', ['중국어']), []);
  assert.deepEqual(findSubjects('심화 중국어, 중국어', ['중국어', '심화 중국어']), ['심화 중국어', '중국어']);
});
test('Latin I after Latin letters is left alone', () => {
  assert.deepEqual(findSubjects('AI디자인, 영어II', ['영어Ⅱ', '영어Ⅰ']), ['영어Ⅱ']);
});
test('bracket group text still yields names', () => {
  assert.deepEqual(findSubjects('[역학과 에너지, 전자기와 양자 중 1과목]', ['역학과 에너지', '전자기와 양자']), ['역학과 에너지', '전자기와 양자']);
});
test('normalizeName', () => {
  assert.equal(normalizeName(' 미적분 II(진) '), '미적분Ⅱ');
});
test('national list covers 2022 science electives', () => {
  for (const n of ['역학과 에너지', '세포와 물질대사', '행성우주과학', '미적분Ⅱ', '인공지능 수학']) {
    assert.ok(NATIONAL_SUBJECTS.some((s) => normalizeName(s) === normalizeName(n)), n);
  }
});

import { findSubjectsAndAreas, areaOf } from '../app/js/match.js';
test('areas found when listed as 교과, subjects win over area words', () => {
  const r = findSubjectsAndAreas('수학, 과학, 사회와 문화, 사회(역사/도덕 포함)', NATIONAL_SUBJECTS);
  assert.deepEqual(r.subjects, ['사회와 문화']);
  assert.deepEqual(r.areas, ['수학', '과학', '사회']);
});
test('area word inside a subject name is not an area', () => {
  assert.deepEqual(findSubjectsAndAreas('생명과학, 일반사회', NATIONAL_SUBJECTS).areas, ['사회']);
});
test('areaOf', () => {
  assert.equal(areaOf('경제수학'), '수학');
  assert.equal(areaOf('음악 감상과 비평'), '예술');
  assert.equal(areaOf('없는 과목'), null);
});
