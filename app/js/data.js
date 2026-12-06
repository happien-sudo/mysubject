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

/** Fetch one CSV, caching the text; on failure use the cached text. */
async function getCSV(key, url, { fetchFn, storage }) {
  try {
    const text = await fetchText(url, fetchFn);
    cacheData(key, text, storage);
    return { text, fromCache: false };
  } catch (err) {
    const text = readCache(key, storage);
    if (text == null) throw new DataUnavailableError(err);
    return { text, fromCache: true };
  }
}

/**
 * @param {string} year 입학년도
 * @param {{ fetchFn?: typeof fetch, storage?: Storage }} [opts]
 */
export async function loadData(year, { fetchFn = globalThis.fetch?.bind(globalThis), storage = globalThis.localStorage } = {}) {
  const uniUrl = SHEETS.universities || LOCAL_FALLBACK.universities;
  const curUrl = SHEETS.curricula[year] || LOCAL_FALLBACK.curricula[year];
  if (!curUrl) throw new DataUnavailableError(new Error(`no curriculum for ${year}`));
  const [uni, cur] = await Promise.all([
    getCSV('universities', uniUrl, { fetchFn, storage }),
    getCSV(`curriculum-${year}`, curUrl, { fetchFn, storage }),
  ]);
  return {
    programs: parseUniversities(parseCSV(uni.text)),
    curriculum: parseCurriculum(parseCSV(cur.text), year),
    fromCache: uni.fromCache || cur.fromCache,
  };
}
