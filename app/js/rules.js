import { normalizeName, areaOf } from './match.js';
import { creditSummary, subjectGroupOf, isScienceFocus, KEM_LIMIT } from './credits.js';

/**
 * 정명고 과목 선택 유의사항 점검.
 * 국·영·수 81학점 상한(필수)과 과학중점과정 요건(희망 학생만)을 본다.
 */

const KEM = new Set(['국어', '영어', '수학']);
const norm = (n) => normalizeName(n);

export const SCIENCE_GENERAL = ['물리학', '화학', '생명과학', '지구과학'];
export const SCIENCE_CAREER = ['역학과 에너지', '전자기와 양자', '물질과 에너지', '화학 반응의 세계',
  '세포와 물질대사', '생물의 유전', '지구시스템과학', '행성우주과학'];
export const SCIENCE_FUSION = ['과학의 역사와 문화', '기후변화와 환경생태', '융합과학 탐구', '과학과제 연구'];
export const SCIENCE_FOCUS_CREDITS = 79;

const CAREER = new Set(SCIENCE_CAREER.map(norm));
const FUSION = new Set(SCIENCE_FUSION.map(norm));
const isInfo = (n) => areaOf(n) === '정보' || /정보|인공지능 기초|데이터 과학|소프트웨어/.test(n);
const isKemSubject = (n) => KEM.has(subjectGroupOf(n));

/** 학생이 듣는 모든 과목: [{ name, credits, semester, picked }] */
function allSubjects(selection, curriculum) {
  const out = [];
  for (const sem of [...(curriculum.earlier ?? []), ...curriculum.semesters]) {
    for (const s of sem.fixed) out.push({ name: s.name, credits: s.credits, semester: sem.key, picked: false });
    for (const g of sem.groups) for (const n of selection[g.id] ?? []) out.push({ name: n, credits: g.credits, semester: sem.key, picked: true, group: g.id });
  }
  return out;
}

function kemCheck(selection, curriculum) {
  const fixed = allSubjects({}, curriculum).filter((s) => !s.name.includes('↔') && isKemSubject(s.name))
    .reduce((n, s) => n + s.credits, 0);
  // 고르는 과목이 모두 국·영·수인 선택군(예: 미적분Ⅱ·경제수학 중 택1)은 누구나 들어야 하는 학점이다
  const forced = curriculum.semesters.flatMap((sem) => sem.groups)
    .filter((g) => g.subjects.length && g.subjects.every((s) => isKemSubject(s.name)))
    .map((g) => ({ id: g.id, label: `${g.subjects.map((s) => s.name).join('·')} 중 택${g.pick}`, credits: g.pick * g.credits }));
  const used = creditSummary(selection, curriculum).kem;
  const room = KEM_LIMIT - fixed - forced.reduce((n, f) => n + f.credits, 0);
  const forcedIds = new Set(forced.map((f) => f.id));
  const picks = allSubjects(selection, curriculum).filter((s) => s.picked && !forcedIds.has(s.group) && isKemSubject(s.name));
  return { limit: KEM_LIMIT, used, fixed, forced, room, chosen: picks.reduce((n, s) => n + s.credits, 0), picks, over: used > KEM_LIMIT };
}

function scienceCheck(selection, curriculum, wanted) {
  const subjects = allSubjects(selection, curriculum);
  const picked = subjects.filter((s) => s.picked);
  const pickedIn = (key) => new Set(picked.filter((s) => s.semester === key).map((s) => norm(s.name)));
  const in21 = pickedIn('2-1');
  const general = SCIENCE_GENERAL.filter((n) => in21.has(norm(n))).length;
  const career = subjects.filter((s) => CAREER.has(norm(s.name))).length;
  const careerTab = curriculum.semesters.find((sem) => sem.groups.some((g) => g.subjects.some((s) => CAREER.has(norm(s.name)))))?.key ?? '2-2';
  const msiCredits = subjects.reduce((n, s) => {
    const first = s.name.split('↔')[0].trim();
    const g = subjectGroupOf(first);
    return n + (g === '과학' || g === '수학' || isInfo(first) ? s.credits : 0);
  }, 0);
  const fusionInfo = subjects.filter((s) => FUSION.has(norm(s.name)) || isInfo(s.name)).length;
  const fusionTab = curriculum.semesters.slice().reverse().find((sem) => sem.groups.some((g) => g.subjects.some((s) => FUSION.has(norm(s.name)))))?.key ?? '3-2';
  const mathElectives = subjects.filter((s) => subjectGroupOf(s.name) === '수학' && !/^공통수학/.test(s.name)).length;
  const items = [
    { key: 'sci-general', level: 'error', tab: '2-1', have: general, need: 4,
      label: '2학년 1학기 과학 일반선택 4과목(물리학, 화학, 생명과학, 지구과학) 모두 선택' },
    { key: 'sci-career', level: 'error', tab: careerTab, have: career, need: 6,
      label: '과학 진로선택 8과목(2학년 2학기, 3학년 1학기) 중 6과목 이상' },
    { key: 'sci-credits', level: 'error', tab: careerTab, have: msiCredits, need: SCIENCE_FOCUS_CREDITS, unit: '학점',
      label: `과학·수학·정보 교과 합계 ${SCIENCE_FOCUS_CREDITS}학점(교과 이수학점의 45%) 이상` },
    { key: 'sci-fusion', level: 'error', tab: fusionTab, have: fusionInfo, need: 2,
      label: '과학 융합선택 또는 정보 관련 과목 2과목 이상' },
    { key: 'sci-math', level: 'warn', tab: '3-1', have: mathElectives, need: 4,
      label: '수학 선택과목 4과목 이상(권장)' },
  ].map((i) => ({ ...i, ok: i.have >= i.need }));
  return { wanted, ok: items.every((i) => i.ok || i.level === 'warn'), items };
}

/**
 * @param {Record<string,string[]>} selection
 * @param {import('./curriculum.js').Curriculum} curriculum
 * @param {{ scienceFocus?: boolean }} [opts] 학생이 정한 과학중점과정 희망 여부. 정하지 않았으면 2학년 1학기 과학 4과목을 모두 골랐는지로 본다.
 */
export function checkPlan(selection, curriculum, opts = {}) {
  const kem = kemCheck(selection, curriculum);
  const wanted = opts.scienceFocus ?? isScienceFocus(selection, curriculum);
  const science = scienceCheck(selection, curriculum, wanted);
  const issues = [];
  if (kem.over) {
    const extra = kem.used - KEM_LIMIT;
    const credits = kem.picks[0]?.credits ?? 3;
    const n = Math.ceil(extra / credits);
    issues.push({ id: 'kem', level: 'error', tab: kem.picks[kem.picks.length - 1]?.semester,
      text: `국어·영어·수학이 ${kem.used}학점이에요. 81학점을 넘을 수 없으니 국어·영어·수학 선택과목을 ${n}과목(${n * credits}학점) 빼 주세요.` });
  }
  if (wanted) {
    for (const i of science.items) {
      if (i.ok) continue;
      issues.push({ id: i.key, level: i.level, tab: i.tab,
        text: `과학중점과정: ${i.label}. 지금 ${i.have}${i.unit ?? '과목'}이에요.` });
    }
  }
  return { kem, science, issues };
}
