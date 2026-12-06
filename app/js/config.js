/**
 * 선생님이 바꾸는 곳은 이 파일뿐이에요. TEACHER-GUIDE.md를 보세요.
 * 구글 시트 '웹에 게시'로 얻은 탭별 CSV 주소를 붙여 넣습니다.
 * 주소가 비어 있으면 app/data 폴더의 예시 CSV를 씁니다.
 */
export const SHEETS = {
  universities: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2JhM5RRRSPgzeNH_IpY49lP_cgH_FHHZhoP4UovnAK1f4_Spx7xeSAc8btwIi-ig_yx7fkYb3Cdcg/pub?single=true&output=csv&gid=1370874963',
  curricula: {
    '2027': 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2JhM5RRRSPgzeNH_IpY49lP_cgH_FHHZhoP4UovnAK1f4_Spx7xeSAc8btwIi-ig_yx7fkYb3Cdcg/pub?single=true&output=csv&gid=461216737',
    '2026': 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2JhM5RRRSPgzeNH_IpY49lP_cgH_FHHZhoP4UovnAK1f4_Spx7xeSAc8btwIi-ig_yx7fkYb3Cdcg/pub?single=true&output=csv&gid=1382008553',
    '2025': 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ2JhM5RRRSPgzeNH_IpY49lP_cgH_FHHZhoP4UovnAK1f4_Spx7xeSAc8btwIi-ig_yx7fkYb3Cdcg/pub?single=true&output=csv&gid=639101755',
  },
};

export const LOCAL_FALLBACK = {
  universities: 'data/universities.csv',
  curricula: { '2027': 'data/curriculum-2027.csv', '2026': 'data/curriculum-2026.csv', '2025': 'data/curriculum-2025.csv' },
};

/** 화면과 출력지 머리에 쓰는 학교 이름 */
export const SCHOOL_NAME = '정명고등학교';

export const JOINT_COURSE_NOTE = '우리 학교에 없는 과목은 공동교육과정이나 온라인학교로 들을 수 있어요. 담임 선생님과 상담하세요.';

/** 입학년도 선택지(최근 순) */
export const YEARS = ['2027', '2026', '2025'];
