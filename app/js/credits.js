import { areaOf } from './match.js';

/** 교과(군) 순서와 묶음. 기술·가정/정보/제2외국어/한문/교양은 한 교과군으로 센다. */
export const CREDIT_GROUPS = [
  { key: '국어', areas: ['국어'] },
  { key: '수학', areas: ['수학'] },
  { key: '영어', areas: ['영어'] },
  { key: '사회', label: '사회(역사·도덕 포함)', areas: ['사회'] },
  { key: '과학', areas: ['과학'] },
  { key: '체육', areas: ['체육'] },
  { key: '예술', areas: ['예술'] },
  { key: '생활·교양', label: '기술·가정/정보/제2외국어/한문/교양', areas: ['기술·가정', '정보', '제2외국어', '한문', '교양'] },
];
const GROUP_OF_AREA = new Map(CREDIT_GROUPS.flatMap((g) => g.areas.map((a) => [a, g.key])));

// 국가 과목 목록에 없는 학교 과목(예: 융합사고 수학)은 이름 속 낱말로 교과(군)을 정한다
const KEYWORDS = [
  [/수학|통계|미적분|기하|대수/, '수학'],
  [/영어|영미/, '영어'],
  [/국어|독서|문학|작문|화법|언어생활/, '국어'],
  [/과학|물리|화학|생명|지구|생물|에너지|우주/, '과학'],
  [/한국사|역사|사회|지리|윤리|경제|정치|법|세계시민/, '사회'],
  [/체육|스포츠|운동/, '체육'],
  [/음악|미술|연극|예술/, '예술'],
];

/** @returns {string|null} 교과(군) key */
export function subjectGroupOf(name) {
  const first = String(name).split('↔')[0].trim();
  const area = areaOf(first);
  if (area) return GROUP_OF_AREA.get(area);
  if (/중국|일본|독일|프랑스|스페인|러시아|아랍|베트남|한문|한자|정보|인공지능|데이터|소프트웨어|진로|철학|심리|논리|논술|보건|종교|생태|환경/.test(first)) {
    // '생태와 환경'처럼 교양 과목이 과학 낱말보다 먼저 걸리도록 위에서 먼저 본다
    return '생활·교양';
  }
  for (const [re, key] of KEYWORDS) if (re.test(first)) return key;
  return null;
}

/**
 * All subjects the student takes over 3 years with their credits, grouped by 교과(군).
 * @param {Record<string,string[]>} selection
 * @param {import('./curriculum.js').Curriculum} curriculum
 */
export function creditSummary(selection, curriculum) {
  const totals = new Map(CREDIT_GROUPS.map((g) => [g.key, 0]));
  const unknown = [];
  const add = (name, credits) => {
    if (!credits) return;
    const key = subjectGroupOf(name);
    if (key) totals.set(key, totals.get(key) + credits);
    else unknown.push(name);
  };
  for (const sem of [...(curriculum.earlier ?? []), ...curriculum.semesters]) {
    for (const s of sem.fixed) add(s.name, s.credits);
    for (const g of sem.groups) for (const n of selection[g.id] ?? []) add(n, g.credits);
  }
  const groups = CREDIT_GROUPS.map((g) => ({ key: g.key, label: g.label ?? g.key, credits: totals.get(g.key) }));
  const credit = (k) => totals.get(k);
  const kem = credit('국어') + credit('영어') + credit('수학');
  return {
    groups,
    kem,
    overKemLimit: kem > KEM_LIMIT,
    total: groups.reduce((n, g) => n + g.credits, 0),
    unknown,
  };
}

/** 고교학점제 수강신청 제한: 국어·영어·수학 합계 상한 */
export const KEM_LIMIT = 81;
export const KEM_WARNING = '고교학점제 수강신청 제한에 따라 국어, 영어, 수학 과목의 합계 학점수가 81학점을 넘을 수 없습니다.';

const SCIENCE_FOUR = ['물리학', '화학', '생명과학', '지구과학'];

/** 2학년 1학기에 물리학·화학·생명과학·지구과학을 모두 골랐는가 */
export function isScienceFocus(selection, curriculum) {
  const sem = curriculum.semesters.find((s) => s.key === '2-1');
  if (!sem) return false;
  const picked = new Set(sem.groups.flatMap((g) => selection[g.id] ?? []));
  return SCIENCE_FOUR.every((n) => picked.has(n));
}
