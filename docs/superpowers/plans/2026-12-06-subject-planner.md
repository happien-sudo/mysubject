# 선택과목 설계 웹앱 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학생이 입학년도·희망 학과를 고르고, 학교 편제표의 선택군 규칙에 맞춰 2·3학년 선택과목을 고른 뒤, 담임 상담용 A4 한 장을 출력하는 정적 웹앱.

**Architecture:** 빌드 도구 없는 HTML + CSS + ES 모듈. 데이터는 구글 시트를 '웹에 게시'한 탭별 CSV를 브라우저에서 fetch 해서 파싱한다. 파싱·매칭·검증은 DOM과 무관한 순수 모듈로 두고 Node 내장 테스트(`node --test`)로 검증한다. 화면은 4단계(시작 → 희망 학과 → 과목 고르기 → 확인·출력) 단일 페이지.

**Tech Stack:** HTML, CSS(인쇄 전용 CSS 포함), JavaScript ES2022 modules, Node 22 `node:test`(테스트 전용), Pretendard 웹폰트(CDN), GitHub Pages 배포.

**Spec:** [고교학점제 선택과목 설계 웹앱 — 설계 문서](https://claude.ai/artifact/3DCFGuWJ3wr9gYn8BxXg88)
**Source data:** `source/2028-university-subjects-and-curricula.xlsx`, `source/gyeonggi-credit-system-guide.pdf` (이 프로젝트 폴더 안)

## Global Constraints

- 로그인·서버 저장·결과 수합 없음. 학생 데이터는 `localStorage` 키 `subject-planner:v1`에만 둔다.
- 비용 0원, 런타임 의존성 없음(웹폰트 CDN 제외). npm 패키지 설치 금지.
- 화면 문구는 한국어, 학생 말투의 짧은 동사형 버튼("과목 고르기", "출력하기").
- 출력은 A4 세로 한 장, 흑백에서도 구분되도록 ● 핵심 / ○ 권장 / ◆ 반영(구분 없음) 기호 사용.
- 대비 4.5:1 이상, 키보드로 모든 조작 가능, 터치 대상 44px 이상, 360px 폭 모바일에서 사용 가능.
- 디자인: 회백 바탕 + 짙은 남색 주 색 1개 + 핵심/권장 보조 색 2개, 작은 모서리, 그림자 대신 얇은 구분선, 이모지·그라디언트·일러스트 금지. UI 작업 전 `frontend-design:frontend-design` 스킬을 읽는다.
- 희망 학과 최대 3개, 건너뛰기 가능.
- 같은 과목은 한 번만 선택. 선수과목 규칙은 강제하지 않는다.
- 시트 수정 → 코드 수정 없이 앱 반영. 탭 CSV 주소는 `app/js/config.js` 한 곳에만 둔다.

## Review Focus

1. 시트를 불러오지 못할 때(오프라인, 게시 해제): 마지막 캐시로 동작하고, 캐시도 없으면 "자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요"와 다시 시도 버튼. → Task 5 테스트.
2. 과목명 표기 차이("화학반응의 세계" vs "화학 반응의 세계", "미적분Ⅰ" vs "미적분I"): 같은 과목으로 매칭. → Task 3 테스트.
3. 짧은 과목명이 긴 과목명 안에서 잘못 잡힘("화학"이 "화학 반응의 세계" 안에서, "물리학"이 "물리학과" 안에서): 긴 이름 우선·비중첩. → Task 3 테스트.
4. 시트를 고쳐 이전에 고른 과목이 사라짐: 저장된 선택 중 현재 편제에 없는 과목은 조용히 버리고 해당 선택군을 미완료로 표시. → Task 4 테스트.
5. 희망 학과 3개 + 긴 원문이 A4 한 장을 넘김: 원문은 출력지에서 최대 3줄로 자르고 "…(원문은 상담 시 확인)"을 붙인다. → Task 8 검증.

---

## File Structure

```
subject-planner/
  app/
    index.html              앱 셸, 단계 표시줄, 각 단계 <section>
    css/app.css             화면 스타일(디자인 토큰 포함)
    css/print.css           @media print, A4 출력지
    js/config.js            탭별 CSV URL, 입학년도 목록
    js/csv.js               CSV 텍스트 → string[][]
    js/curriculum.js        편제표 격자 → Curriculum
    js/universities.js      대학 탭 → Program[]
    js/match.js             과목명 정규화, 원문 속 과목 찾기, 2022 과목 사전
    js/selection.js         선택 검증, 학과별 충족 현황
    js/store.js             localStorage 저장/캐시
    js/data.js              fetch + 캐시 폴백
    js/guide.js             고교학점제 안내 카드 데이터(PDF 정리)
    js/ui/*.js              단계별 렌더링(start, programs, chooser, review)
    js/main.js              상태·라우팅
  tests/
    fixtures/               xlsx에서 뽑은 CSV(curriculum-2027.csv, universities.csv)
    *.test.js
  tools/xlsx_to_csv.py      fixtures 생성용(개발 전용)
  TEACHER-GUIDE.md          선생님용 시트 연결 안내
```

### 공용 타입 (모든 Task가 이 이름을 쓴다)

```js
/** @typedef {{ name: string, raw: string, kind: '일'|'진'|'융'|null, credits: number|null }} Subject */
/** @typedef {{ id: string, semester: string, pick: number, credits: number, subjects: Subject[] }} Group */
/** @typedef {{ key: string, label: string, fixed: Subject[], groups: Group[] }} Semester */   // key: '2-1','2-2','3-1','3-2'
/** @typedef {{ year: string, semesters: Semester[] }} Curriculum */
/** @typedef {{ id: string, region: string, area: string, university: string, program: string, core: string, recommended: string, merged: boolean, note: string }} Program */
```

- `Subject.name`: 접미사 `(일)/(진)/(융)` 제거, 줄바꿈 제거, 양끝 공백 제거. `raw`: 시트 원문.
- 고정 과목 중 `↔`가 있는 칸(예: `음악 감상과 비평(진)\n↔\n미술 감상과 비평(진)`)은 `name`을 `"음악 감상과 비평 ↔ 미술 감상과 비평"`으로 두고 선택 불가(학교 배정)로 표시한다.
- `Group.id`: `${semester}-${순번 A,B,C…}` (예: `'3-1-A'`). `Program.id`: 대학명+'|'+모집단위.

---

### Task 1: 프로젝트 뼈대와 CSV 파서

**Files:**
- Create: `app/js/csv.js`, `tests/csv.test.js`, `tools/xlsx_to_csv.py`, `tests/fixtures/curriculum-2027.csv`, `tests/fixtures/curriculum-2025.csv`, `tests/fixtures/universities.csv`, `package.json`(`{"type":"module","scripts":{"test":"node --test tests/"}}`만)

**Interfaces:**
- Produces: `parseCSV(text: string): string[][]`

- [ ] **Step 1:** `tools/xlsx_to_csv.py <xlsx> <outdir>` 작성: openpyxl로 각 시트를 값만(`values_only`) RFC 4180 CSV로 저장. 병합 칸은 왼쪽 위 칸만 값이 있고 나머지는 빈칸(구글 '웹에 게시' CSV와 같은 모양). 실행해 fixtures 3개 생성(시트 0 → universities.csv, 시트 1 → curriculum-2027.csv, 시트 3 → curriculum-2025.csv).
- [ ] **Step 2: 실패하는 테스트**

```js
test('quoted multiline and escaped quotes', () => {
  assert.deepEqual(parseCSV('a,"3\n[택4]","x""y"\r\nb,,\n'), [['a','3\n[택4]','x"y'],['b','','']]);
});
test('BOM stripped, trailing newline ignored', () => {
  assert.deepEqual(parseCSV('﻿a,b\n'), [['a','b']]);
});
test('fixture loads with 44 rows', () => {
  assert.equal(parseCSV(readFileSync('tests/fixtures/curriculum-2027.csv','utf8')).length, 44);
});
```
- [ ] **Step 3:** `npm test` → FAIL (모듈 없음)
- [ ] **Step 4:** 상태 기계 방식으로 `parseCSV` 구현.
- [ ] **Step 5:** `npm test` → PASS. 커밋 `feat: csv parser and fixtures`.

### Task 2: 편제표 파서

**Files:** Create `app/js/curriculum.js`, `tests/curriculum.test.js`

**Interfaces:**
- Consumes: `parseCSV`
- Produces: `parseCurriculum(rows: string[][], year: string): Curriculum`, `parseSubjectCell(raw: string, credits?: string): Subject`

규칙(fixtures로 확인한 실제 모양):
- 학기 머리행: `'2학년 1학기'` 등 라벨이 있는 행. 라벨 열 c가 과목명 열, c+1이 학점 열. 2·3학년 4개 학기만 쓴다.
- 고정 구간: 첫 `'과목명'` 행 다음부터 첫 열이 `'계'`인 행 전까지.
- 선택 구간: 첫 열이 `'개별 학생 선택'`인 행 → 다음 `'과목명'` 행 다음부터 `'계'` 행 전까지.
- 선택 구간에서 학점 칸이 `/(\d+(?:\.\d+)?)\s*\[택(\d+)\]/`에 맞으면 새 선택군 시작, 그 열의 이후 과목은 다음 시작 칸이 나올 때까지 같은 선택군.

- [ ] **Step 1: 실패하는 테스트** (fixture 2027 기준)

```js
const c = parseCurriculum(parseCSV(fx('curriculum-2027.csv')), '2027');
test('four semesters', () => assert.deepEqual(c.semesters.map(s=>s.key), ['2-1','2-2','3-1','3-2']));
test('2-1 group pick 4 of 8', () => {
  const g = c.semesters[0].groups[0];
  assert.equal(g.pick, 4); assert.equal(g.credits, 3); assert.equal(g.subjects.length, 8);
  assert.equal(g.subjects[0].name, '사회와 문화'); assert.equal(g.subjects[0].kind, '일');
});
test('2-2 has 택5 group of 13 and 택1 group of 4', () => {
  assert.deepEqual(c.semesters[1].groups.map(g=>[g.pick,g.subjects.length]), [[5,13],[1,4]]);
});
test('3-1 has three groups: 택1, 택4, 택1', () => {
  assert.deepEqual(c.semesters[2].groups.map(g=>g.pick), [1,4,1]);
});
test('fixed subjects of 2-1 include 문학', () => assert.ok(c.semesters[0].fixed.some(s=>s.name==='문학')));
test('alternation cell is fixed and joined', () => {
  assert.ok(c.semesters[2].fixed.some(s=>s.name==='음악 감상과 비평 ↔ 미술 감상과 비평'));
});
test('2025 fixture parses with same group shape', () => {
  const c25 = parseCurriculum(parseCSV(fx('curriculum-2025.csv')), '2025');
  assert.deepEqual(c25.semesters[1].groups.map(g=>g.pick), [5,1]);
});
```
- [ ] **Step 2:** FAIL 확인 → **Step 3:** 구현 → **Step 4:** PASS → **Step 5:** 커밋 `feat: curriculum grid parser`.

### Task 3: 대학 자료 파서와 과목 매칭

**Files:** Create `app/js/universities.js`, `app/js/match.js`, `tests/universities.test.js`, `tests/match.test.js`

**Interfaces:**
- Produces:
  - `parseUniversities(rows: string[][]): Program[]` — 5행(인덱스 4)부터. 권역(A)·지역(B)·대학명(C)은 빈칸이면 위 값으로 채움, 대학명의 줄바꿈은 공백으로. 모집단위 D, 핵심 F, 권장 G, 비고 H. 모집단위가 빈 행은 버림. `G`가 비어 있으면 `merged = true`(핵심·권장 구분 없는 '반영과목').
  - `normalizeName(s: string): string` — 공백 제거, `I/II` → `Ⅰ/Ⅱ`, `(일|진|융)` 접미사 제거.
  - `findSubjects(text: string, dictionary: string[]): string[]` — 사전 이름을 정규화해서 긴 이름부터 비중첩으로 찾고, 원래 사전 이름을 등장 순서대로 반환(중복 없음). 찾은 이름 바로 뒤에 `과`·`학과`·`학부`가 오면 매칭하지 않는다.
  - `NATIONAL_SUBJECTS: string[]` — 2022 개정 교육과정 일반·진로·융합 선택과목 이름 전체(교육부 고시 제2022-33호 별책 기준, 국어·수학·영어·사회·과학·체육·예술·기술가정·정보·제2외국어·한문·교양). 학교 미개설 과목을 알아내는 데 쓴다.

- [ ] **Step 1: 실패하는 테스트**

```js
test('fill-down and count', () => {
  const p = parseUniversities(parseCSV(fx('universities.csv')));
  assert.equal(p.length, 1358);
  assert.equal(new Set(p.map(x=>x.university)).size, 47);
  assert.ok(p.some(x=>x.university==='강원대 (춘천)'));
});
test('merged row flagged', () => {
  const p = parseUniversities(parseCSV(fx('universities.csv')));
  const x = p.find(x=>x.university==='가톨릭대' && x.program==='국어국문학과');
  assert.equal(x.merged, true);
});
test('longest first, no overlap', () => {
  assert.deepEqual(findSubjects('화학, 화학 반응의 세계', ['화학','화학반응의 세계']), ['화학','화학반응의 세계']);
  assert.deepEqual(findSubjects('화학 반응의 세계', ['화학','화학반응의 세계']), ['화학반응의 세계']);
});
test('roman numeral and spacing variants', () => {
  assert.deepEqual(findSubjects('미적분I, 미적분 Ⅱ', ['미적분Ⅰ','미적분Ⅱ']), ['미적분Ⅰ','미적분Ⅱ']);
});
test('does not match inside department names', () => {
  assert.deepEqual(findSubjects('물리학과 진학 희망자', ['물리학']), []);
});
test('bracket group text still yields names', () => {
  assert.deepEqual(findSubjects('[역학과 에너지, 전자기와 양자 중 1과목]', ['역학과 에너지','전자기와 양자']), ['역학과 에너지','전자기와 양자']);
});
```
- [ ] **Step 2:** FAIL → **Step 3:** 구현 → **Step 4:** PASS → **Step 5:** 커밋 `feat: university parser and subject matching`.

### Task 4: 선택 검증과 학과별 충족 현황

**Files:** Create `app/js/selection.js`, `tests/selection.test.js`

**Interfaces:**
- Consumes: `Curriculum`, `Program`, `findSubjects`, `NATIONAL_SUBJECTS`
- Produces:
  - `toggleSubject(state: Selection, curriculum: Curriculum, groupId: string, name: string): Selection` — `Selection = Record<groupId, string[]>`. 이미 다른 선택군에서 고른 과목이면 그대로 반환. 선택군 `pick`을 넘으면 그대로 반환.
  - `pruneSelection(state: Selection, curriculum: Curriculum): Selection` — 현재 편제에 없는 선택군·과목 제거.
  - `groupStatus(state, curriculum): { id: string, semester: string, pick: number, chosen: number, ok: boolean }[]`
  - `coverage(program: Program, curriculum: Curriculum, state: Selection): { label: '핵심'|'권장'|'반영', found: string[], chosen: string[], notOffered: string[], text: string }[]` — 사전 = 학교 전체 과목(고정+선택) ∪ `NATIONAL_SUBJECTS`. `chosen` = 고정 과목 또는 선택한 과목. `notOffered` = 찾았지만 학교 편제에 없는 과목. `merged`면 `'반영'` 하나만.

- [ ] **Step 1: 실패하는 테스트** — 2027 fixture로: `2-1-A`에 4개 선택 후 5번째 무시; 같은 과목을 다른 선택군에서 고르면 무시; `pruneSelection`이 없는 과목 `'없는과목'` 제거; `groupStatus`가 미완료 선택군을 `ok:false`로; 경희대 화학과 `coverage`의 핵심 `found`에 `'미적분Ⅱ'` 포함, 고정 과목 `'대수'`는 선택 없이도 `chosen`에 포함.
- [ ] **Step 2–5:** FAIL → 구현 → PASS → 커밋 `feat: selection rules and coverage`.

### Task 5: 데이터 로딩, 캐시, 저장

**Files:** Create `app/js/config.js`, `app/js/store.js`, `app/js/data.js`, `tests/data.test.js`

**Interfaces:**
- Produces:
  - `config.js`: `export const SHEETS = { universities: '<CSV URL>', curricula: { '2025': '<URL>', '2026': '<URL>', '2027': '<URL>' } }`, `export const SCHOOL_NAME = ''`, `export const JOINT_COURSE_NOTE = '우리 학교에 없는 과목은 공동교육과정이나 온라인학교로 들을 수 있어요. 담임 선생님과 상담하세요.'`. URL이 비어 있으면 `app/data/*.csv`(fixture 복사본)를 쓴다.
  - `store.js`: `loadState(storage = localStorage): AppState|null`, `saveState(s, storage)`, `clearState(storage)`, `cacheData(key, text, storage)`, `readCache(key, storage): string|null`. `AppState = { year: string|null, programIds: string[], selection: Selection, student: { id: string, name: string } }`.
  - `data.js`: `loadData(year: string, { fetchFn = fetch, storage = localStorage }): Promise<{ curriculum: Curriculum, programs: Program[], fromCache: boolean }>` — 성공 시 원문 캐시, 실패 시 캐시 사용, 둘 다 없으면 `DataUnavailableError` throw.

- [ ] **Step 1: 실패하는 테스트** — 가짜 `fetchFn`/메모리 storage로: 성공 시 `fromCache:false`이고 캐시 기록; fetch 실패 + 캐시 있음 → `fromCache:true`; 둘 다 없음 → `DataUnavailableError`; `saveState`→`loadState` 왕복.
- [ ] **Step 2–5:** FAIL → 구현 → PASS → 커밋 `feat: data loading with cache fallback`.

### Task 6: 앱 셸, 디자인 토큰, 시작·안내 화면

**Files:** Create `app/index.html`, `app/css/app.css`, `app/js/main.js`, `app/js/guide.js`, `app/js/ui/start.js`

**Interfaces:**
- Consumes: `loadData`, `loadState/saveState`, `GUIDE`
- Produces: `GUIDE: { title: string, body: string }[]` (5~7장), `render(state)` 라우팅(`#start`, `#programs`, `#choose`, `#review`), 단계 표시줄 컴포넌트 `renderStepper(current: 1|2|3)`.

- [ ] **Step 1:** `frontend-design:frontend-design` 스킬을 읽고 Global Constraints의 디자인 규칙으로 CSS 토큰(색, 글꼴 크기 단계, 간격, 선) 정의.
- [ ] **Step 2:** `guide.js` 작성 — `source/gyeonggi-credit-system-guide.pdf`에서: 고교학점제 정의, 졸업 요건 192학점(교과 174 + 창체 18), 이수 기준(공통과목 학업성취율 40% 이상 + 출석률 2/3 이상, 선택과목 출석률 2/3 이상), 최소성취수준 보장지도, 과목 유형(일반·진로·융합 선택), 성적 산출(A~E 또는 A~C), 수강신청 흐름. 문구는 PDF 내용을 학생 말투로 짧게 다듬고 수치는 PDF 그대로.
- [ ] **Step 3:** 시작 화면: 한 문장 소개 "내 진로에 맞는 2·3학년 선택과목을 짜 보고, 담임 상담에 가져갈 한 장을 만들어요.", 입학년도 선택(2025/2026/2027), 안내 카드, '시작하기'. 상단 어디서나 '안내' 패널 열기.
- [ ] **Step 4:** 검증: `python3 -m http.server -d app 8000` 후 Playwright 스크립트로 360px·1280px 스크린샷, 콘솔 에러 0. 커밋 `feat: app shell and start screen`.

### Task 7: 희망 학과·과목 고르기 화면

**Files:** Create `app/js/ui/programs.js`, `app/js/ui/chooser.js`; Modify `app/js/main.js`

**Interfaces:**
- Consumes: `Program[]`, `coverage`, `toggleSubject`, `groupStatus`

- [ ] **Step 1:** 희망 학과: 대학명·모집단위 통합 검색(초성 검색 없이 부분 일치, 결과 최대 50개), 최대 3개 담기, '아직 못 정했어요'로 건너뛰기. 담은 학과 카드에 원문(핵심/권장 또는 반영)과 찾은 과목 칩(학교에 있음/미개설) 표시.
- [ ] **Step 2:** 과목 고르기: 학기 탭 4개, 학기마다 고정 과목(흐리게, 체크됨) + 선택군 목록. 선택군 머리 "선택군 A · 4과목 중 3개 선택함", 다 차면 나머지 비활성. 과목에 희망 학과 기준 ●/○/◆ 배지. 옆(모바일은 하단 고정 바)에 학과별 "핵심 찾은 과목 4개 중 3개 선택" 현황.
- [ ] **Step 3:** 검증: Playwright로 2027년 → 경희대 화학과 → 2-1에서 4과목 선택 → 5번째 비활성 확인, 스크린샷 2종. 커밋 `feat: program picker and subject chooser`.

### Task 8: 확인·출력 화면과 A4 출력지

**Files:** Create `app/js/ui/review.js`, `app/css/print.css`; Modify `app/index.html`

- [ ] **Step 1:** 확인 화면: 학번·이름 입력, `groupStatus`에서 `ok:false`인 선택군 목록과 해당 학기로 가는 링크. 모두 ok일 때만 '출력하기' 활성(`window.print()`). 출력 후(`afterprint`) "이 기기에서 기록을 지울까요?" 확인 대화상자(앱 안 모달, 브라우저 confirm 금지).
- [ ] **Step 2:** 출력지 구성(설계 문서 'A4 출력지' 스케치 그대로): 학교명·제목·날짜, 학번·이름·희망 학과, 학기별 선택 과목 표(고정 과목은 회색), 학과별 충족 요약과 미개설 과목 + `JOINT_COURSE_NOTE`, 담임 상담 메모 칸(최소 40mm), 서명란. `@page { size: A4 portrait; margin: 12mm }`.
- [ ] **Step 3:** 검증: Playwright `page.pdf({format:'A4'})`로 희망 학과 3개(원문 가장 긴 3개 선택) 상태에서 PDF가 정확히 1쪽인지 확인(`pdfinfo` Pages: 1). 커밋 `feat: review and A4 printout`.

### Task 9: 선생님 안내서와 배포

**Files:** Create `TEACHER-GUIDE.md`, `app/data/*.csv`(fixture 복사본)

- [ ] **Step 1:** `TEACHER-GUIDE.md`: ① 드라이브의 .xlsx를 '파일 → Google Sheets로 저장' ② '파일 → 공유 → 웹에 게시'에서 탭마다 CSV로 게시 ③ 주소를 `config.js`에 붙여넣기 ④ 시트 수정 시 반영까지 최대 5분 ⑤ 편제표 칸 규칙("3 [택4]" 표기, '개별 학생 선택' 행, 학기 머리행 문구는 바꾸지 말 것) ⑥ 새 입학년도 탭 추가 방법.
- [ ] **Step 2:** 전체 테스트 `npm test` PASS, Playwright 전 흐름 스크립트 PASS.
- [ ] **Step 3:** GitHub 저장소와 Pages 배포는 사용자 확인 후 진행(새 비공개 저장소는 Pages 무료 공개가 안 될 수 있으므로 공개 여부를 사용자에게 묻는다). 커밋 `docs: teacher guide`.
