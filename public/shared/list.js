// A "list" is the set of sources one person vouches for. This file runs in the browser
// (to build the list) and on the server (to enforce it), so both always agree.

export const PACKS = [
  { id: 'research', name: 'Research papers', searchable: true,
    blurb: 'Peer-reviewed studies from over 250 million papers. Your AI can search these directly.',
    domains: ['doi.org', 'openalex.org'] },
  { id: 'stats', name: 'Official statistics', searchable: true,
    blurb: 'World Bank figures for every country: population, income, health, education. Searchable.',
    domains: ['worldbank.org'] },
  { id: 'gov', name: 'Governments and world bodies', searchable: false,
    blurb: 'Government sites and international organizations.',
    domains: ['.gov', 'gov.uk', 'canada.ca', 'europa.eu', 'un.org', 'who.int', 'oecd.org', 'imf.org'] },
  { id: 'edu', name: 'Universities', searchable: false,
    blurb: 'University and college websites.',
    domains: ['.edu', 'ac.uk'] },
  { id: 'journals', name: 'Science journals', searchable: false,
    blurb: 'Major journals and the public medical library.',
    domains: ['nature.com', 'science.org', 'pnas.org', 'thelancet.com', 'nejm.org', 'jamanetwork.com', 'bmj.com', 'cell.com', 'plos.org', 'ncbi.nlm.nih.gov'] },
  { id: 'wires', name: 'News wire services', searchable: false,
    blurb: 'The agencies other newsrooms buy their reporting from.',
    domains: ['apnews.com', 'reuters.com', 'afp.com'] },
];

export const MAX_CUSTOM = 150;

// "https://www.NYTimes.com/section/x" -> "nytimes.com". ".gov" stays ".gov" (any site ending in it).
export function normalizeDomain(input) {
  let d = String(input || '').trim().toLowerCase();
  if (!d) return null;
  const suffix = d.startsWith('.') || d.startsWith('*.');
  d = d.replace(/^\*?\./, '').replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#:\s]/)[0];
  if (d.length > 100 || d.endsWith('.') || d.includes('..')) return null;
  if (suffix) return /^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(d) ? `.${d}` : null;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : null;
}

export function cleanList(raw) {
  const packIds = new Set(PACKS.map((p) => p.id));
  const packs = [...new Set((Array.isArray(raw?.p) ? raw.p : []).filter((id) => packIds.has(id)))];
  const custom = [...new Set((Array.isArray(raw?.d) ? raw.d : []).map(normalizeDomain).filter(Boolean))].slice(0, MAX_CUSTOM);
  const name = typeof raw?.n === 'string' ? raw.n.replace(/[^\p{L}\p{N} '&-]/gu, '').trim().slice(0, 40) : '';
  return { p: packs, d: custom, n: name };
}

const toB64Url = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64Url = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

// The whole list travels inside the connector link, so there are no accounts and nothing is stored.
export function encodeList(list) {
  const c = cleanList(list);
  return toB64Url(JSON.stringify({ v: 1, p: c.p, d: c.d, ...(c.n ? { n: c.n } : {}) }));
}
export function decodeList(code) {
  try {
    if (!code || code.length > 6000) return null;
    return cleanList(JSON.parse(fromB64Url(code)));
  } catch {
    return null;
  }
}

export function allDomains(list) {
  const out = [];
  for (const p of PACKS) if (list.p.includes(p.id)) out.push(...p.domains);
  return [...new Set([...out, ...list.d])];
}

export function hasPack(list, id) { return list.p.includes(id); }

// Is this link on the list? Returns which rule matched, so the answer can be explained.
export function checkUrl(url, list) {
  let host;
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(url) ? url : `https://${url}`);
    if (!/^https?:$/.test(u.protocol)) return { allowed: false, host: '', reason: 'Only web links can be checked.' };
    host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  } catch {
    return { allowed: false, host: '', reason: 'That is not a web link.' };
  }
  for (const rule of allDomains(list)) {
    const bare = rule.replace(/^\./, '');
    if (host === bare || host.endsWith(`.${bare}`)) {
      return { allowed: true, host, rule, reason: rule.startsWith('.') ? `Sites ending in ${rule} are on the list.` : `${bare} is on the list.` };
    }
  }
  return { allowed: false, host, reason: `${host} is not on the list.` };
}
