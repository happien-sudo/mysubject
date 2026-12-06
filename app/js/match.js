const HANGUL = /[가-힣]/;

/**
 * Remove whitespace and turn Latin "I"/"II" written after Hangul into Ⅰ/Ⅱ.
 * Returns the normalized string and, for each of its characters, the index in the source.
 */
function normalizeWithMap(src) {
  let norm = '';
  const map = [];
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (/\s/.test(ch)) continue;
    if (ch === 'I' && HANGUL.test(norm.slice(-1))) {
      if (src[i + 1] === 'I') { norm += 'Ⅱ'; map.push(i); i++; continue; }
      norm += 'Ⅰ'; map.push(i); continue;
    }
    norm += ch;
    map.push(i);
  }
  return { norm, map };
}

/** Canonical form used for comparing subject names. */
export function normalizeName(s) {
  return normalizeWithMap(String(s ?? '').replace(/\((일|진|융)\)/g, '')).norm;
}

/**
 * Find dictionary subject names inside free text (e.g. a university's 핵심과목 cell).
 * Longest names first, no overlaps, word boundaries checked on the original text.
 * @param {string} text
 * @param {string[]} dictionary
 * @returns {string[]} dictionary names in order of appearance, no duplicates
 */
export function findSubjects(text, dictionary) {
  const src = String(text ?? '');
  const { norm, map } = normalizeWithMap(src);
  const entries = [...new Set(dictionary)]
    .map((name) => ({ name, key: normalizeName(name) }))
    .filter((e) => e.key)
    .sort((a, b) => b.key.length - a.key.length);
  const taken = new Array(norm.length).fill(false);
  const hits = [];
  for (const { name, key } of entries) {
    let from = 0;
    for (;;) {
      const at = norm.indexOf(key, from);
      if (at < 0) break;
      from = at + 1;
      const end = at + key.length;
      if (taken.slice(at, end).some(Boolean)) continue;
      const before = src[map[at] - 1];
      const after = src.slice(map[end - 1] + 1);
      if (before && HANGUL.test(before)) continue;
      if (/^(학과|학부|과)/.test(after) && !/^과목/.test(after)) continue;
      for (let i = at; i < end; i++) taken[i] = true;
      hits.push({ name, at });
    }
  }
  const seen = new Set();
  return hits.sort((a, b) => a.at - b.at).map((h) => h.name).filter((n) => !seen.has(n) && seen.add(n));
}

/**
 * 2022 개정 교육과정 고등학교 과목을 교과별로 묶은 목록 (교육부 고시 제2022-33호 별책 기준).
 * @type {Record<string, string[]>}
 */
export const SUBJECT_AREAS = {
  '국어': ['공통국어1', '공통국어2', '화법과 언어', '독서와 작문', '문학', '주제 탐구 독서', '문학과 영상', '직무 의사소통', '독서 토론과 글쓰기', '매체 의사소통', '언어생활 탐구'],
  '수학': ['공통수학1', '공통수학2', '기본수학1', '기본수학2', '대수', '미적분Ⅰ', '확률과 통계', '기하', '미적분Ⅱ', '경제 수학', '인공지능 수학', '직무 수학', '수학과 문화', '실용 통계', '수학과제 탐구'],
  '영어': ['공통영어1', '공통영어2', '기본영어1', '기본영어2', '영어Ⅰ', '영어Ⅱ', '영어 독해와 작문', '영미 문학 읽기', '영어 발표와 토론', '심화 영어', '심화 영어 독해와 작문', '직무 영어', '실생활 영어 회화', '미디어 영어', '세계 문화와 영어'],
  '사회': ['한국사1', '한국사2', '통합사회1', '통합사회2', '세계시민과 지리', '세계사', '사회와 문화', '현대사회와 윤리', '한국지리 탐구', '도시의 미래 탐구', '동아시아 역사 기행', '정치', '법과 사회', '경제', '윤리와 사상', '인문학과 윤리', '국제 관계의 이해', '여행지리', '역사로 탐구하는 현대 세계', '사회문제 탐구', '금융과 경제생활', '윤리문제 탐구', '기후변화와 지속가능한 세계'],
  '과학': ['통합과학1', '통합과학2', '과학탐구실험1', '과학탐구실험2', '물리학', '화학', '생명과학', '지구과학', '역학과 에너지', '전자기와 양자', '물질과 에너지', '화학 반응의 세계', '세포와 물질대사', '생물의 유전', '지구시스템과학', '행성우주과학', '과학의 역사와 문화', '기후변화와 환경생태', '융합과학 탐구'],
  '체육': ['체육1', '체육2', '운동과 건강', '스포츠 문화', '스포츠 과학', '스포츠 생활1', '스포츠 생활2'],
  '예술': ['음악', '미술', '연극', '음악 연주와 창작', '음악 감상과 비평', '미술 창작', '미술 감상과 비평', '음악과 미디어', '미술과 매체'],
  '기술·가정': ['기술·가정', '로봇과 공학세계', '생활과학 탐구', '창의 공학 설계', '지식 재산 일반', '생애 설계와 자립', '아동발달과 부모'],
  '정보': ['정보', '인공지능 기초', '데이터 과학', '소프트웨어와 생활'],
  '제2외국어': ['독일어', '프랑스어', '스페인어', '중국어', '일본어', '러시아어', '아랍어', '베트남어', '독일어 회화', '프랑스어 회화', '스페인어 회화', '중국어 회화', '일본어 회화', '러시아어 회화', '아랍어 회화', '베트남어 회화', '심화 독일어', '심화 프랑스어', '심화 스페인어', '심화 중국어', '심화 일본어', '심화 러시아어', '심화 아랍어', '심화 베트남어', '독일 문화', '프랑스 문화', '스페인어권 문화', '중국 문화', '일본 문화', '러시아 문화', '아랍 문화', '베트남 문화'],
  '한문': ['한문', '한문 고전 읽기', '언어생활과 한자'],
  '교양': ['진로와 직업', '생태와 환경', '인간과 철학', '논리와 사고', '인간과 심리', '교육의 이해', '삶과 종교', '보건', '인간과 경제활동', '논술'],
};

/** 모든 과목 이름. 학교에 없는 과목(미개설)을 알아내는 사전으로 쓴다. */
export const NATIONAL_SUBJECTS = Object.values(SUBJECT_AREAS).flat();

/** 대학 자료에 교과 단위로 적힌 이름 → 교과. */
export const AREA_ALIASES = {
  국어: '국어', 수학: '수학', 영어: '영어', 사회: '사회', 과학: '과학', 정보: '정보', 제2외국어: '제2외국어', 한문: '한문',
  체육: '체육', 예술: '예술', 교양: '교양', '기술·가정': '기술·가정', 기술가정: '기술·가정',
  역사: '사회', 윤리: '사회', 지리: '사회', 일반사회: '사회', 도덕: '사회', 물리: '과학',
};

const AREA_BY_KEY = new Map(
  Object.entries(SUBJECT_AREAS).flatMap(([area, names]) => names.map((n) => [normalizeName(n), area])),
);

/** @returns {string|null} 과목이 속한 교과 */
export function areaOf(name) {
  return AREA_BY_KEY.get(normalizeName(name)) ?? null;
}

/**
 * Split free text into subject names and 교과 names, with subjects taking precedence
 * over the shorter 교과 words they contain ("사회와 문화" is a subject, not 교과 "사회").
 * @param {string} text
 * @param {string[]} subjects
 * @returns {{ subjects: string[], areas: string[] }}
 */
export function findSubjectsAndAreas(text, subjects) {
  const aliases = Object.keys(AREA_ALIASES);
  const hits = findSubjects(text, [...subjects, ...aliases]);
  const subjectSet = new Set(subjects);
  const areas = [...new Set(hits.filter((h) => !subjectSet.has(h)).map((h) => AREA_ALIASES[h]))];
  return { subjects: hits.filter((h) => subjectSet.has(h)), areas };
}
