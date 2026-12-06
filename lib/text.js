const STOP = new Set(('a an the is are was were be been being do does did has have had of in on at to for from by with about as into over under between and or but if then than so that this these those it its what which who whom whose when where why how much many can could should would will may might not no yes there their our your my we you they he she i me us them really actually just very more most less least any some good bad better best effect effects affect affects cause causes improve improves make makes help helps work works people person').split(' '));

export function keywords(text) {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || [])
    .map((w) => w.replace(/'s$/, ''))
    .filter((w) => w.length > 2 && !STOP.has(w));
}

// Only the stop-words are dropped for search, so "does homework improve test scores"
// still searches for "homework improve test scores".
const SEARCH_STOP = new Set('a an the is are was were be do does did of in on at to for from by with about as and or what which who when where why how much many can could should would will it its there really actually just'.split(' '));
export function searchPhrase(text) {
  const words = (text.toLowerCase().match(/[a-z0-9][a-z0-9'-]*/g) || []).filter((w) => !SEARCH_STOP.has(w));
  return words.join(' ') || text.trim();
}

export function sentences(text) {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(\[])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function overlap(text, words) {
  const have = new Set(keywords(text));
  let n = 0;
  for (const w of new Set(words)) if (have.has(w)) n++;
  return n;
}

export function clip(text, max) {
  if (!text || text.length <= max) return text || '';
  const cut = text.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}
