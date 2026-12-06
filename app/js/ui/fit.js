const LEVELS = ['fit-1', 'fit-2', 'fit-3'];

const overflowing = (sheet) => {
  const cover = sheet.querySelector('.sheet__cover');
  return Boolean(cover) && cover.scrollHeight - cover.clientHeight > 1;
};

/**
 * Make the A4 sheet fit on one page. Steps up through denser levels (cumulative classes)
 * until the requirement area no longer overflows; if it still does, shows a visible note
 * instead of cutting text silently. The element must be laid out (not display:none).
 * @param {HTMLElement} sheet
 */
export function fitSheet(sheet) {
  sheet.classList.remove(...LEVELS, 'is-clipped');
  for (const level of LEVELS) {
    if (!overflowing(sheet)) return;
    sheet.classList.add(level);
  }
  if (overflowing(sheet)) sheet.classList.add('is-clipped');
}
