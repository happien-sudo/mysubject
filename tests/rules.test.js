import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../app/js/csv.js';
import { parseCurriculum } from '../app/js/curriculum.js';
import { checkPlan } from '../app/js/rules.js';
import { fx } from './helpers.js';

const cur = parseCurriculum(parseCSV(fx('curriculum-2027.csv')), '2027');
const firstPicks = () => {
  const s = {};
  for (const sem of cur.semesters) for (const g of sem.groups) s[g.id] = g.subjects.slice(0, g.pick).map((x) => x.name);
  return s;
};
const SCIENCE_PLAN = {
  '2-1-A': ['물리학', '화학', '생명과학', '지구과학'],
  '2-1-B': ['정보'],
  '2-2-A': ['역학과 에너지', '화학반응의 세계', '세포와 물질대사', '지구시스템과학', '기하'],
  '2-2-B': ['인공지능 기초'],
  '3-1-A': ['미적분Ⅱ'],
  '3-1-B': ['전자기와 양자', '물질과 에너지', '생물의 유전', '행성우주과학'],
  '3-1-C': ['데이터 과학'],
  '3-2-A': ['과학의 역사와 문화', '기후변화와 환경생태', '융합과학 탐구', '수학과 문화'],
  '3-2-B': ['소프트웨어와 생활'],
};

test('국·영·수 room: school-assigned 60 (융합사고 수학 included), 미적분Ⅱ/경제수학 택1 3, so 18 left', () => {
  const r = checkPlan({}, cur);
  assert.equal(r.kem.limit, 81);
  assert.equal(r.kem.fixed, 60);
  assert.deepEqual(r.kem.forced.map((f) => [f.label, f.credits]), [['미적분Ⅱ·경제수학 중 택1', 3]]);
  assert.equal(r.kem.room, 18);
});

test('choosing all nine 국·영·수 electives is over 81 and says how much to drop', () => {
  const sel = { ...firstPicks(), '2-2-A': ['언어생활 탐구', '기하', '영미문학읽기', '법과 사회', '윤리와 사상'],
    '3-1-B': ['문학과 영상', '인공지능 수학', '심화영어', '국제 관계의 이해'],
    '3-2-A': ['주제 탐구 독서', '수학과 문화', '미디어 영어', '여행지리'] };
  const r = checkPlan(sel, cur);
  assert.equal(r.kem.used, 60 + 3 + 27);
  assert.equal(r.kem.over, true);
  const issue = r.issues.find((i) => i.id === 'kem');
  assert.equal(issue.level, 'error');
  assert.match(issue.text, /90학점/);
  assert.match(issue.text, /3과목\(9학점\)/);
});

test('a plan within 81 has no 국·영·수 issue', () => {
  const r = checkPlan(firstPicks(), cur);
  assert.equal(r.kem.over, r.kem.used > 81);
  assert.equal(r.issues.some((i) => i.id === 'kem'), r.kem.over);
});

test('science focus is assumed when the four 2-1 sciences are picked, and can be turned off', () => {
  const sel = { ...firstPicks(), '2-1-A': ['물리학', '화학', '생명과학', '지구과학'] };
  assert.equal(checkPlan(sel, cur).science.wanted, true);
  assert.equal(checkPlan(sel, cur, { scienceFocus: false }).science.wanted, false);
  assert.equal(checkPlan(firstPicks(), cur).science.wanted, false);
  assert.equal(checkPlan(firstPicks(), cur, { scienceFocus: true }).science.wanted, true);
});

test('a full science-focus plan meets every requirement', () => {
  const r = checkPlan(SCIENCE_PLAN, cur);
  assert.equal(r.science.wanted, true);
  assert.deepEqual(r.science.items.filter((i) => !i.ok).map((i) => i.key), []);
  assert.equal(r.science.ok, true);
  assert.equal(r.issues.filter((i) => i.id.startsWith('sci-')).length, 0);
  const credits = r.science.items.find((i) => i.key === 'sci-credits');
  assert.ok(credits.have >= 79);
});

test('science focus without 진로선택 science subjects is flagged with counts', () => {
  const sel = { ...firstPicks(), '2-1-A': ['물리학', '화학', '생명과학', '지구과학'] };
  const r = checkPlan(sel, cur);
  const career = r.science.items.find((i) => i.key === 'sci-career');
  assert.equal(career.need, 6);
  assert.ok(career.have < 6);
  assert.equal(career.ok, false);
  assert.equal(r.science.ok, false);
  assert.ok(r.issues.some((i) => i.id === 'sci-career' && i.level === 'error'));
});

test('wanting science focus without the four 2-1 sciences is flagged', () => {
  const r = checkPlan(firstPicks(), cur, { scienceFocus: true });
  const gen = r.science.items.find((i) => i.key === 'sci-general');
  assert.equal(gen.ok, false);
  assert.equal(gen.tab, '2-1');
});

test('no science issues when the student does not want science focus', () => {
  const r = checkPlan(firstPicks(), cur);
  assert.equal(r.issues.filter((i) => i.id.startsWith('sci-')).length, 0);
});
