import { PACKS, MAX_CUSTOM, normalizeDomain, encodeList, decodeList, checkUrl, allDomains } from '/shared/list.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
// Small line drawings, written by hand as SVG paths.
const icon = (paths) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
};
const ICONS = {
  research: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M9 12h6M9 16h4'],
  stats: ['M3 20h18', 'M6 20v-7M11 20V5M16 20v-10M21 20v-4'],
  gov: ['M3 9l9-5 9 5', 'M4 9h16', 'M6 9v9M10 9v9M14 9v9M18 9v9', 'M3 20h18'],
  edu: ['M2 9l10-5 10 5-10 5z', 'M6 11.5V16c1.5 1.6 3.6 2.4 6 2.4s4.5-.8 6-2.4v-4.5', 'M22 9v6'],
  journals: ['M9 3h6', 'M10 3v6l-5 9a2 2 0 001.8 3h10.4a2 2 0 001.8-3l-5-9V3', 'M7.5 15h9'],
  wires: ['M4 5h13v14H6a2 2 0 01-2-2z', 'M17 9h3v8a2 2 0 01-2 2', 'M7.5 9h6M7.5 12.5h6M7.5 16h4'],
  x: ['M6 6l12 12M18 6L6 18'],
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
const connectorLink = () => `${location.origin}/mcp?list=${encodeList(list)}`;

function renderPacks() {
  $('packs').replaceChildren(
    ...PACKS.map((p) => {
      const li = el('li');
      const label = el('label', 'pack');
      const box = el('input');
      box.type = 'checkbox';
      box.setAttribute('role', 'switch');
      box.checked = list.p.includes(p.id);
      box.addEventListener('change', () => {
        list.p = box.checked ? [...list.p, p.id] : list.p.filter((id) => id !== p.id);
        update();
      });
      const pic = el('span', 'pack-icon');
      pic.append(icon(ICONS[p.id]));
      const text = el('span', 'pack-text');
      const name = el('span', 'pack-name', p.name);
      if (p.searchable) name.append(el('span', 'pack-tag', 'searchable'));
      text.append(name, el('span', 'pack-blurb', p.blurb), el('span', 'pack-sites', p.domains.join('  ')));
      label.append(pic, text, box);
      li.append(label);
      return li;
    })
  );
}

function renderChips() {
  $('chips').replaceChildren(
    ...list.d.map((d) => {
      const li = el('li', '', d);
      const x = el('button');
      x.type = 'button';
      x.setAttribute('aria-label', `Remove ${d}`);
      x.append(icon(ICONS.x));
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

// Setup steps for each AI. Only the Claude steps come from Claude's own help pages; menus in
// other products change, so their steps stay general and point at the product's help.
const AGENTS = [
  { id: 'claude', name: 'Claude',
    steps: ['Open <strong>Customize</strong>, then <strong>Connectors</strong>.', 'Choose <strong>Add custom connector</strong>.', 'Paste your Vouch link and choose <strong>Add</strong>.'],
    code: (link) => link,
    note: ['Menus can differ by plan. ', ['Claude\'s guide to custom connectors', 'https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp'], ' has the current steps.'] },
  { id: 'chatgpt', name: 'ChatGPT',
    steps: ['Open <strong>Settings</strong> and find <strong>Connectors</strong> (sometimes listed with Apps).', 'Create a custom connector. Some plans ask you to turn on developer mode first.', 'Paste your Vouch link as the server address and save.'],
    code: (link) => link,
    note: ['Custom connectors depend on your ChatGPT plan, and the menu names change. Search ChatGPT\'s help for "MCP connector" if you can\'t find it.'] },
  { id: 'claude-code', name: 'Claude Code',
    steps: ['Open a terminal.', 'Run this command.'],
    code: (link) => `claude mcp add --transport http vouch "${link}"` },
  { id: 'cursor', name: 'Cursor',
    steps: ['Open <strong>Cursor Settings</strong> and find the MCP section.', 'Add a new server and paste this into the settings file it opens.'],
    code: (link) => JSON.stringify({ mcpServers: { vouch: { url: link } } }, null, 2) },
  { id: 'vscode', name: 'VS Code',
    steps: ['In your project, create the file <strong>.vscode/mcp.json</strong>.', 'Paste this in and save.'],
    code: (link) => JSON.stringify({ servers: { vouch: { type: 'http', url: link } } }, null, 2) },
  { id: 'other', name: 'Something else',
    steps: ['In your AI\'s settings, look for <strong>MCP</strong>, <strong>connectors</strong> or <strong>tools</strong>.', 'Add a remote (HTTP) server and paste your Vouch link as its address.'],
    code: (link) => link,
    note: ['Vouch uses the Model Context Protocol, the common standard for plugging tools into AI. Any AI that accepts a remote MCP server can use it.'] },
];
let agent = AGENTS[0];

function renderAgentTabs() {
  $('agents').replaceChildren(
    ...AGENTS.map((a) => {
      const b = el('button', '', a.name);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(a === agent));
      b.setAttribute('aria-controls', 'agent-panel');
      b.addEventListener('click', () => { agent = a; renderAgentTabs(); renderAgentPanel(); });
      return b;
    })
  );
}

function renderAgentPanel() {
  const panel = $('agent-panel');
  const ol = el('ol');
  for (const s of agent.steps) {
    const li = el('li');
    li.innerHTML = s; // fixed text from the list above, never anything a visitor typed
    ol.append(li);
  }
  const text = agent.code(connectorLink());
  const code = el('div', 'code');
  const pre = el('pre', '', text);
  const copy = el('button', '', 'Copy');
  copy.type = 'button';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(pre); copy.textContent = 'Selected'; }
  });
  code.append(pre, copy);
  panel.replaceChildren(ol, code);
  if (agent.note) {
    const p = el('p', 'note');
    for (const part of agent.note) {
      if (typeof part === 'string') { p.append(part); continue; }
      const a = el('a', '', part[0]);
      a.href = part[1];
      p.append(a);
    }
    panel.append(p);
  }
}

function update() {
  renderChips();
  renderVerdict();
  const rules = allDomains(list).length;
  $('summary').textContent = rules
    ? `${rules} trusted ${rules === 1 ? 'site' : 'sites and site groups'} on your list. Everything else is blocked.`
    : 'Your list is empty, so every source would be blocked. Switch on a group or add a site.';
  $('link').value = connectorLink();
  $('copy').textContent = 'Copy link';
  renderAgentPanel();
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
  try { await navigator.clipboard.writeText($('link').value); $('copy').textContent = 'Copied'; }
  catch { $('link').select(); $('copy').textContent = 'Selected'; }
});
$('link').addEventListener('focus', (e) => e.target.select());

$('local-warn').hidden = !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
renderPacks();
renderAgentTabs();
update();
