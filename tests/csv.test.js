import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../app/js/csv.js';
import { fx } from './helpers.js';

test('quoted multiline and escaped quotes', () => {
  assert.deepEqual(parseCSV('a,"3\n[택4]","x""y"\r\nb,,\n'), [['a', '3\n[택4]', 'x"y'], ['b', '', '']]);
});
test('BOM stripped, trailing newline ignored', () => {
  assert.deepEqual(parseCSV('﻿a,b\n'), [['a', 'b']]);
});
test('fixture loads with 44 rows', () => {
  assert.equal(parseCSV(fx('curriculum-2027.csv')).length, 44);
});
