import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData, DataUnavailableError } from '../app/js/data.js';
import { loadState, saveState, clearState, readCache } from '../app/js/store.js';
import { fx } from './helpers.js';
import { SHEETS, LOCAL_FALLBACK } from '../app/js/config.js';

const UNI_URLS = [SHEETS.universities, LOCAL_FALLBACK.universities].filter(Boolean);

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const okFetch = async (url) => ({
  ok: true,
  text: async () => fx(UNI_URLS.includes(url) ? 'universities.csv' : 'curriculum-2027.csv'),
});
const badFetch = async () => { throw new TypeError('offline'); };

test('loads from network and writes cache', async () => {
  const storage = memory();
  const r = await loadData('2027', { fetchFn: okFetch, storage });
  assert.equal(r.fromCache, false);
  assert.equal(r.programs.length, 1358);
  assert.equal(r.curriculum.semesters.length, 4);
  assert.ok(readCache('universities', storage));
});
test('falls back to cache when network fails', async () => {
  const storage = memory();
  await loadData('2027', { fetchFn: okFetch, storage });
  const r = await loadData('2027', { fetchFn: badFetch, storage });
  assert.equal(r.fromCache, true);
  assert.equal(r.programs.length, 1358);
});
test('non-ok HTTP response also falls back', async () => {
  const storage = memory();
  await loadData('2027', { fetchFn: okFetch, storage });
  const r = await loadData('2027', { fetchFn: async () => ({ ok: false, status: 404, text: async () => '' }), storage });
  assert.equal(r.fromCache, true);
});
test('no network and no cache throws DataUnavailableError', async () => {
  await assert.rejects(loadData('2027', { fetchFn: badFetch, storage: memory() }), DataUnavailableError);
});
test('state round trip and clear', () => {
  const storage = memory();
  const s = { year: '2027', programIds: ['경희대|화학과'], selection: { '2-1-A': ['물리학'] }, student: { id: '10305', name: '홍길동' } };
  saveState(s, storage);
  assert.deepEqual(loadState(storage), s);
  clearState(storage);
  assert.equal(loadState(storage), null);
});
test('corrupt saved state is treated as empty', () => {
  const storage = memory();
  storage.setItem('subject-planner:v1', '{not json');
  assert.equal(loadState(storage), null);
});

test('final-review #3: a 200 response that is not the sheet keeps the good cache', async () => {
  const storage = memory();
  await loadData('2027', { fetchFn: okFetch, storage });
  const goodUni = readCache('universities', storage);
  const htmlFetch = async () => ({ ok: true, text: async () => '<!DOCTYPE html><html><body>Sign in</body></html>' });
  const r = await loadData('2027', { fetchFn: htmlFetch, storage });
  assert.equal(r.fromCache, true);
  assert.equal(r.programs.length, 1358);
  assert.ok(r.curriculum.semesters.some((s) => s.groups.length));
  assert.equal(readCache('universities', storage), goodUni);
});
test('final-review #3: a bad response with no cache throws DataUnavailableError', async () => {
  const htmlFetch = async () => ({ ok: true, text: async () => '<html></html>' });
  await assert.rejects(loadData('2027', { fetchFn: htmlFetch, storage: memory() }), DataUnavailableError);
});
