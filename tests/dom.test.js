import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, raw } from '../app/js/ui/dom.js';

test('html escapes values and nests', () => {
  const inner = html`<b>${'<x>'}</b>`;
  assert.equal(String(html`<p>${inner}${['a&', raw('<i/>')]}${null}${false}</p>`), '<p><b>&lt;x&gt;</b>a&amp;<i/></p>');
});
