const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape text for safe insertion into HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw {
  constructor(s) { this.__raw = String(s); }
  toString() { return this.__raw; }
}
/** Mark a string as already-safe HTML. */
export const raw = (s) => new Raw(s);

const part = (v) => {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.__raw;
  if (Array.isArray(v)) return v.map(part).join('');
  return esc(v);
};
/** Tagged template: interpolations are escaped unless they are html`` results or raw(). */
export function html(strings, ...values) {
  return new Raw(strings.reduce((out, s, i) => out + part(values[i - 1]) + s));
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
