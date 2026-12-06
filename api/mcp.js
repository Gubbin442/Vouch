// Vercel serverless function. Locally, server.js does the same job.
import { handleMcp, CORS } from '../lib/mcp.js';

export default async function handler(req, res) {
  for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const out = await handleMcp({ method: req.method, code: req.query?.list, body });
  if (out.body === null) return res.status(out.status).end();
  res.status(out.status).json(out.body);
}
