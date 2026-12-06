# 이어서 할 때 읽기 (2026-12-06 밤 갱신)

## 배포 완료
- 학생용 주소: https://happien-sudo.github.io/mysubject/ (저장소 happien-sudo/mysubject, main에 올리면 테스트 후 자동 배포)
- 학교 이름 정명고등학교, 구글 시트 CSV 4개 연결(app/js/config.js)
- QR: share/mysubject-qr.png
- 남은 확인: 선생님 브라우저에서 실제 시트 자료가 읽히는지(작업 환경에서는 구글·github.io 접속이 막혀 직접 확인 못 함)


## 지금 상태
- 웹앱 완성, 테스트 45개 통과, 별도 검토 후 중요 문제 5개 수정 완료.
- 미리보기(Claude 아티팩트, 비공개): https://claude.ai/artifact/PyanMRSpHP6qnnZgaBRYgU (아티팩트 안에서는 인쇄가 막혀 '출력하기'만 안 됨)
- 설계 문서: https://claude.ai/artifact/3DCFGuWJ3wr9gYn8BxXg88
- 구현 계획: docs/superpowers/plans/2026-12-06-subject-planner.md
- 코드: app/ (정적 HTML·CSS·JS, 빌드 없음), 테스트: tests/ (`npm test`), 점검 스크립트: tools/
- git 기록 전체: subject-planner.git.bundle (`git clone subject-planner.git.bundle subject-planner`)
- 원본 자료: source/ (대교협 엑셀, 경기 고교학점제 PDF)

## 남은 일 (선생님 몫)
1. 드라이브 엑셀을 'Google Sheets로 저장' → 탭마다 '웹에 게시(CSV)' → 주소 4개 전달 (TEACHER-GUIDE.md)
2. 학교 이름 전달
3. GitHub Pages 배포 승인 (무료 사용 시 저장소 공개가 필요할 수 있음)

## 남은 일 (Claude 몫)
- 위 주소·학교명을 app/js/config.js에 넣고 배포
- 미리보기 아티팩트 갱신(slug ba0f853f-30c9-4063-8bbd-ffca8a72cb0d)

## 남겨 둔 작은 문제 (검토에서 Minor)
- 다른 선택군 때문에 잠긴 과목에도 '다 골랐어요' 안내가 뜸
- 오류 상태가 일부 경로에서 남음
- 담기/빼기 버튼 36px (44px 기준 미달)
- 학기 탭이 ARIA tabs 키보드 패턴을 완전히 따르지 않음
- '물리학과 화학'처럼 '과'를 '그리고'로 쓰면 앞 과목을 못 찾음
- 닫히지 않은 따옴표가 있는 CSV는 나머지를 한 칸으로 읽음
- 같은 이름 모집단위의 id가 행 순서에 의존

## 제가 정한 것 (선생님 확인 대기)
- 교과명만 적힌 540개 학과는 교과 단위로 표시(역사·윤리·지리→사회, 물리→과학)
- 학교가 배정하는 '음악↔미술' 과목은 들은 과목으로 세지 않음
- 출력지가 넘치면 원문을 줄이거나 숨기고 그 사실을 종이에 표시
- 2022 개정 과목 목록(app/js/match.js)은 Claude가 정리한 것

## 2026-12-06 저녁 작업 (최신 커밋 a06e48a, main에 배포됨)
- 출력물: 학기별 칸에 학교 지정과목을 위, 선택과목을 아래로. 국·영·수 81학점 초과 시 빨간 경고 문구.
- 희망 학과 페이지: '담기' 후 검색 결과가 사라지던 버그 수정(검색 대상이 담은 학과로 바뀌던 문제).
- 선택 유의사항 점검(app/js/rules.js checkPlan): 국·영·수 81학점(융합사고 수학 포함, 지정 60 + 미적분Ⅱ/경제수학 3, 직접 선택 18학점), 과학중점과정 요건 5가지(희망 체크, 2-1 과학 4과목 고르면 자동 체크). 과목 고르기/확인·출력 화면/출력물에 표시. 출력은 막지 않음.
- 안내 창 첫 카드: 우리 학교 과목 선택 유의사항.
- 상단 제목 강조, '초기화' 버튼(확인 후 입학년도 포함 전부 삭제, 첫 화면으로).
- 점검 도구: tools/add_program_check.py, checks_ui_check.py, reset_check.py (서버: app/에서 python3 -m http.server 8000).
- GitHub Pages 배포 단계가 가끔 "Deployment failed, try again later"로 실패함 → workflow_dispatch로 다시 실행하면 됨.
