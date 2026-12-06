import { PACKS, MAX_CUSTOM, normalizeDomain, encodeList, decodeList, checkUrl, allDomains } from '/shared/list.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

// The list being built. It is remembered in this browser and mirrored into the page address.
const SAVE_KEY = 'vouch-list';
function load() {
  const fromAddress = decodeList(location.hash.slice(1));
  if (fromAddress) return fromAddress;
  try {
    const saved = decodeList(localStorage.getItem(SAVE_KEY));
    if (saved) return saved;
  } catch { /* storage can be unavailable; the default list is fine */ }
  return { p: ['research', 'stats', 'gov'], d: [], n: '' };
}
let list = load();

function connectorLink() {
  return `${location.origin}/mcp?list=${encodeList(list)}`;
}

function renderPacks() {
  $('packs').replaceChildren(
    ...PACKS.map((p) => {
      const li = el('li');
      const label = el('label', 'pack');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = list.p.includes(p.id);
      box.addEventListener('change', () => {
        list.p = box.checked ? [...list.p, p.id] : list.p.filter((id) => id !== p.id);
        update();
      });
      const name = el('span', 'pack-name', p.name);
      if (p.searchable) name.append(el('span', 'pack-tag', 'Searchable'));
      label.append(box, name, el('span', 'pack-blurb', p.blurb), el('span', 'pack-sites', p.domains.join('  ')));
      li.append(label);
      return li;
    })
  );
}

function renderChips() {
  $('chips').replaceChildren(
    ...list.d.map((d) => {
      const li = el('li', '', d);
      const x = el('button', '', 'Remove');
      x.type = 'button';
      x.setAttribute('aria-label', `Remove ${d}`);
      x.addEventListener('click', () => { list.d = list.d.filter((v) => v !== d); update(); });
      li.append(x);
      return li;
    })
  );
}

let lastVerdict = '';
function renderVerdict() {
  const value = $('gate-url').value.trim();
  const box = $('verdict');
  if (!value) {
    box.className = 'verdict no';
    $('stamp').textContent = 'Blocked';
    $('verdict-why').textContent = 'Paste any web link to test it.';
    return;
  }
  const r = checkUrl(value, list);
  const key = `${r.allowed}|${r.host}`;
  box.className = `verdict${r.allowed ? '' : ' no'}${key !== lastVerdict ? ' landed' : ''}`;
  lastVerdict = key;
  $('stamp').textContent = r.allowed ? 'Allowed' : 'Blocked';
  $('verdict-why').textContent = r.allowed ? `${r.reason} Your AI may cite it.` : `${r.reason} Your AI is told not to cite it.`;
}

function update() {
  renderChips();
  renderVerdict();
  renderTicker();
  const rules = allDomains(list).length;
  $('summary').textContent = rules
    ? `Your list has ${rules} trusted ${rules === 1 ? 'site' : 'sites'} and site groups. Everything else is blocked.`
    : 'Your list is empty, so every source would be blocked. Tick a group or add a site above.';
  const link = connectorLink();
  $('link').value = link;
  $('config').textContent = JSON.stringify({ mcpServers: { vouch: { type: 'http', url: link } } }, null, 2);
  $('copy').textContent = 'Copy link';
  try { localStorage.setItem(SAVE_KEY, encodeList(list)); } catch { /* fine without it */ }
  history.replaceState(null, '', `#${encodeList(list)}`);
}

$('add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const note = $('add-note');
  const d = normalizeDomain($('add-input').value);
  const say = (text, bad) => { note.textContent = text; note.classList.toggle('bad', bad); };
  if (!d) return say('That doesn\'t look like a site address. Try something like nytimes.com.', true);
  if (allDomains(list).includes(d)) return say(`${d} is already on your list.`, true);
  if (list.d.length >= MAX_CUSTOM) return say(`A list can hold ${MAX_CUSTOM} added sites. Remove one to add another.`, true);
  list.d = [...list.d, d];
  $('add-input').value = '';
  say(`Added ${d}.`, false);
  update();
});

$('list-name').value = list.n;
$('list-name').addEventListener('input', (e) => { list.n = e.target.value; update(); });
$('gate-url').addEventListener('input', renderVerdict);
$('gate').addEventListener('submit', (e) => e.preventDefault());
document.querySelectorAll('.gate-tries button').forEach((b) =>
  b.addEventListener('click', () => { $('gate-url').value = b.dataset.url; renderVerdict(); })
);

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('link').value);
    $('copy').textContent = 'Link copied';
  } catch {
    $('link').select();
    $('copy').textContent = 'Press Ctrl+C or ⌘C';
  }
});
$('link').addEventListener('focus', (e) => e.target.select());

const tabs = [...document.querySelectorAll('[role="tab"]')];
function pick(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  });
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t));
  t.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    pick(next); next.focus();
  });
});

$('local-warn').hidden = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// The strip under the hero: your trusted sites get waved in, a few strangers get turned away.
function renderTicker() {
  const yes = allDomains(list).slice(0, 10);
  const no = ['random-blog.net', 'totally-real-facts.biz', 'ai-content-farm.io', 'my-cousin-said.com', 'clickbait.news'];
  const items = [];
  for (let i = 0; i < Math.max(yes.length, no.length); i++) {
    if (yes[i]) items.push([yes[i], true]);
    if (no[i]) items.push([no[i], false]);
  }
  const build = () => items.map(([d, ok]) => {
    const s = el('span', `tick ${ok ? 'in' : 'out'}`);
    s.append(el('b', '', ok ? 'In' : 'Out'), d);
    return s;
  });
  $('ticker').replaceChildren(...build(), ...build());
}

renderPacks();
update();
