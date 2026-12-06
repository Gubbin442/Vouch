import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDomain, encodeList, decodeList, checkUrl, cleanList } from '../public/shared/list.js';
import { handleMcp } from '../lib/mcp.js';
import { htmlToText, readTrustedPage } from '../lib/readpage.js';
import { rate } from '../lib/rate.js';

const list = cleanList({ p: ['research', 'gov'], d: ['nytimes.com', '.org.au'], n: 'School' });
const call = (body, code = encodeList(list)) => handleMcp({ method: 'POST', code, body });
const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, params });

test('normalizeDomain cleans what people paste', () => {
  assert.equal(normalizeDomain('https://www.NYTimes.com/section/x?y=1'), 'nytimes.com');
  assert.equal(normalizeDomain('.EDU'), '.edu');
  assert.equal(normalizeDomain('*.gov'), '.gov');
  assert.equal(normalizeDomain('not a site'), null);
  assert.equal(normalizeDomain('localhost'), null);
  assert.equal(normalizeDomain(''), null);
});

test('a list survives the trip through the link', () => {
  assert.deepEqual(decodeList(encodeList(list)), list);
  assert.equal(decodeList('not-a-list'), null);
  assert.equal(decodeList(''), null);
});

test('cleanList throws away junk', () => {
  const c = cleanList({ p: ['research', 'made-up', 'research'], d: ['a.com', 'A.com', 'bad one', 7], n: '<b>Hi</b>' });
  assert.deepEqual(c.p, ['research']);
  assert.deepEqual(c.d, ['a.com']);
  assert.equal(c.n, 'bHib');
});

test('checkUrl allows listed sites and their subdomains only', () => {
  assert.equal(checkUrl('https://www.cdc.gov/flu', list).allowed, true);
  assert.equal(checkUrl('nytimes.com/a', list).allowed, true);
  assert.equal(checkUrl('https://cooking.nytimes.com', list).allowed, true);
  assert.equal(checkUrl('https://health.abc.org.au', list).allowed, true);
  assert.equal(checkUrl('https://evil-gov.com', list).allowed, false);
  assert.equal(checkUrl('https://cdc.gov.evil.com/x', list).allowed, false);
  assert.equal(checkUrl('https://notnytimes.com', list).allowed, false);
  assert.equal(checkUrl('ftp://files.gov', list).allowed, false);
  assert.equal(checkUrl('https://anything.com', cleanList({})).allowed, false);
});

test('connector: handshake, tool list and notifications', async () => {
  const init = await call(rpc('initialize', { protocolVersion: '2025-06-18' }));
  assert.equal(init.body.result.protocolVersion, '2025-06-18');
  assert.match(init.body.result.instructions, /School/);
  assert.equal((await call({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  const names = (await call(rpc('tools/list'))).body.result.tools.map((t) => t.name);
  assert.deepEqual(names, ['list_trusted_sources', 'check_source', 'read_trusted_page', 'search_research']);
  assert.equal((await call(rpc('nope'))).body.error.code, -32601);
});

test('connector: tools that are not on the list cannot be called', async () => {
  const r = await call(rpc('tools/call', { name: 'lookup_statistic', arguments: { question: 'population of Japan' } }));
  assert.equal(r.body.result.isError, true);
});

test('connector: check_source says allowed or blocked', async () => {
  const text = async (url) => (await call(rpc('tools/call', { name: 'check_source', arguments: { url } }))).body.result.content[0].text;
  assert.match(await text('https://www.nih.gov/x'), /^ALLOWED/);
  assert.match(await text('https://random.blog/x'), /^BLOCKED/);
});

test('connector: a link without a list is refused', async () => {
  assert.equal((await call(rpc('tools/list'), 'garbage')).status, 400);
  assert.equal((await handleMcp({ method: 'GET', code: encodeList(list) })).status, 405);
});

test('read_trusted_page refuses blocked sites before fetching anything', async () => {
  const r = await readTrustedPage('https://random.blog/post', list);
  assert.equal(r.ok, false);
  assert.equal(r.blocked, true);
});

test('read_trusted_page never reads private addresses', async () => {
  const open = cleanList({ d: ['.internal', 'localhost.gov'] });
  assert.equal((await readTrustedPage('https://db.internal/admin', open)).ok, false);
  assert.equal((await readTrustedPage('http://www.cdc.gov/', list)).ok, false); // not https
});

test('htmlToText keeps the article and drops the chrome', () => {
  const { title, text } = htmlToText('<html><head><title>A &amp; B</title><style>x{}</style></head><body><nav>Menu</nav><article><h1>Head</h1><p>First para.</p><script>bad()</script><p>Second.</p></article><footer>Foot</footer></body></html>');
  assert.equal(title, 'A & B');
  assert.match(text, /Head\s+First para\.\s+Second\./);
  assert.doesNotMatch(text, /Menu|Foot|bad\(\)/);
});

test('rate: a cited journal review beats an uncited preprint', () => {
  const a = rate({ kind: 'paper', peerReviewed: true, type: 'review', citations: 2100, year: 2022, doi: 'x', authors: ['A'] }, 2026);
  const b = rate({ kind: 'paper', peerReviewed: false, citations: 0, year: 2001, authors: [] }, 2026);
  assert.equal(a.label, 'Strong');
  assert.equal(b.label, 'Limited');
});
