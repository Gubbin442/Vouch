import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { checkUrl, hasPack } from '../public/shared/list.js';
import { clip } from './text.js';

const PRIVATE = [/^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^::1$/, /^f[cd]/i, /^fe80/i, /^::ffff:/i];

// Stops the server being tricked into fetching things on its own network.
async function safeHost(hostname) {
  if (isIP(hostname) || /^(localhost|.*\.(local|internal|lan))$/i.test(hostname)) return false;
  try {
    const found = await lookup(hostname, { all: true });
    return found.length > 0 && !found.some((a) => PRIVATE.some((re) => re.test(a.address)));
  } catch {
    return false;
  }
}

export function htmlToText(html) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim();
  const main = html.match(/<(article|main)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] || html;
  const text = main
    .replace(/<(script|style|noscript|svg|nav|header|footer|form|aside|iframe)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|br)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&lsquo;/g, "'")
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  return { title: decodeTitle(title), text };
}
const decodeTitle = (t) => t.replace(/&amp;/g, '&').replace(/&#0?39;/g, "'").replace(/&quot;/g, '"');

// Reads a page only if it is on the list. Every redirect is checked too, so a trusted
// link can't quietly hand off to a site that isn't trusted.
export async function readTrustedPage(url, list, { maxChars = 8000 } = {}) {
  let current = /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`;
  const first = checkUrl(current, list);
  if (!first.allowed) return { ok: false, blocked: true, reason: first.reason };
  const viaDoi = first.host === 'doi.org' && hasPack(list, 'research');

  for (let hop = 0; hop < 6; hop++) {
    const u = new URL(current);
    if (u.protocol !== 'https:') return { ok: false, reason: 'Only secure (https) pages can be read.' };
    if (!(await safeHost(u.hostname))) return { ok: false, reason: 'That address cannot be read.' };
    const check = checkUrl(current, list);
    if (!check.allowed && !viaDoi) return { ok: false, blocked: true, reason: `The link redirects to ${check.host}, which is not on the list.` };

    let res;
    try {
      res = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'VouchBot/0.1 (source reader)', Accept: 'text/html,text/plain,application/json' } });
    } catch {
      return { ok: false, reason: 'The page did not respond.' };
    }
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      current = new URL(res.headers.get('location'), current).href;
      continue;
    }
    if (!res.ok) return { ok: false, reason: `The site answered with error ${res.status}. It may block automated readers.` };
    const type = res.headers.get('content-type') || '';
    if (!/text\/|json|xml/.test(type)) return { ok: false, reason: 'That link is a file, not a readable page.' };
    const raw = (await res.text()).slice(0, 1_500_000);
    const { title, text } = /html/.test(type) ? htmlToText(raw) : { title: '', text: raw };
    if (text.length < 80) return { ok: false, reason: 'The page had no readable text. It may need a login or load its text with scripts.' };
    return { ok: true, url: current, title, text: clip(text, maxChars), cut: text.length > maxChars };
  }
  return { ok: false, reason: 'Too many redirects.' };
}
