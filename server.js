// Local server: `node server.js`, then open http://localhost:3000
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv, config } from './lib/config.js';
import { handleMcp, CORS } from './lib/mcp.js';

const root = fileURLToPath(new URL('.', import.meta.url));
loadEnv(join(root, '.env'));
const pub = join(root, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/mcp' || url.pathname === '/api/mcp') {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 200_000) break; }
      let body = null;
      try { body = raw ? JSON.parse(raw) : null; } catch { /* handled as an invalid request */ }
      const out = await handleMcp({ method: req.method, code: url.searchParams.get('list'), body });
      res.writeHead(out.status, { ...CORS, 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(out.body === null ? '' : JSON.stringify(out.body));
    }
    let path = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    if (path === '/') path = '/index.html';
    if (!extname(path)) path += '.html';
    const file = join(pub, path);
    if (!file.startsWith(pub)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (err) {
    if (err.code === 'ENOENT') { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    console.error(err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Server error');
  }
});

const { port } = config();
server.listen(port, () => {
  console.log(`\n  Vouch is running:  http://localhost:${port}\n  Press Ctrl+C to stop.\n`);
});
