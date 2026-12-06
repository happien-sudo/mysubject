import { SHEETS, LOCAL_FALLBACK } from './config.js';
import { parseCSV } from './csv.js';
import { parseCurriculum } from './curriculum.js';
import { parseUniversities } from './universities.js';
import { cacheData, readCache } from './store.js';

export class DataUnavailableError extends Error {
  constructor(cause) {
    super('자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    this.name = 'DataUnavailableError';
    this.cause = cause;
  }
}

async function fetchText(url, fetchFn) {
  const res = await fetchFn(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.text();
}

/**
 * Fetch one CSV and parse it. The text is cached only after it parsed into something usable,
 * so a wrong link (e.g. a sign-in page with status 200) never replaces good data.
 * On any failure the cached text is parsed instead.
 */
async function getParsed(key, url, parse, { fetchFn, storage }) {
  try {
    const text = await fetchText(url, fetchFn);
    const value = parse(text);
    cacheData(key, text, storage);
    return { value, fromCache: false };
  } catch (err) {
    const text = readCache(key, storage);
    if (text == null) throw new DataUnavailableError(err);
    try {
      return { value: parse(text), fromCache: true };
    } catch (err2) {
      throw new DataUnavailableError(err2);
    }
  }
}

function parsePrograms(text) {
  const programs = parseUniversities(parseCSV(text));
  if (!programs.length) throw new Error('대학 자료에 모집단위가 없어요.');
  return programs;
}

const curriculumParser = (year) => (text) => {
  const curriculum = parseCurriculum(parseCSV(text), year);
  if (!curriculum.semesters.some((s) => s.groups.length)) throw new Error('편제표에서 선택군을 찾지 못했어요.');
  return curriculum;
};

/**
 * @param {string} year 입학년도
 * @param {{ fetchFn?: typeof fetch, storage?: Storage }} [opts]
 */
export async function loadData(year, { fetchFn = globalThis.fetch?.bind(globalThis), storage = globalThis.localStorage } = {}) {
  const uniUrl = SHEETS.universities || LOCAL_FALLBACK.universities;
  const curUrl = SHEETS.curricula[year] || LOCAL_FALLBACK.curricula[year];
  if (!curUrl) throw new DataUnavailableError(new Error(`no curriculum for ${year}`));
  const [uni, cur] = await Promise.all([
    getParsed('universities', uniUrl, parsePrograms, { fetchFn, storage }),
    getParsed(`curriculum-${year}`, curUrl, curriculumParser(year), { fetchFn, storage }),
  ]);
  return { programs: uni.value, curriculum: cur.value, fromCache: uni.fromCache || cur.fromCache };
}
