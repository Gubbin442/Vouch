// A small Model Context Protocol server: the standard way AI agents (Claude and others)
// talk to outside tools. It is stateless, so it runs fine on free serverless hosting.
import { decodeList } from '../public/shared/list.js';
import { toolsFor, callTool, instructionsFor } from './tools.js';

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const reply = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

async function handleOne(msg, list) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(msg?.id, -32600, 'Invalid request');
  const isNotification = msg.id === undefined || msg.id === null;
  if (isNotification) return null; // e.g. notifications/initialized: nothing to answer

  switch (msg.method) {
    case 'initialize': {
      const asked = msg.params?.protocolVersion;
      return reply(msg.id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'vouch', title: 'Vouch', version: '0.1.0' },
        instructions: instructionsFor(list),
      });
    }
    case 'ping':
      return reply(msg.id, {});
    case 'tools/list':
      return reply(msg.id, { tools: toolsFor(list) });
    case 'tools/call': {
      const name = msg.params?.name;
      if (typeof name !== 'string') return fail(msg.id, -32602, 'Missing tool name');
      try {
        const out = await callTool(name, msg.params?.arguments || {}, list);
        return reply(msg.id, { content: [{ type: 'text', text: out.text }], isError: Boolean(out.isError) });
      } catch {
        return reply(msg.id, { content: [{ type: 'text', text: 'The tool hit an error. Try again.' }], isError: true });
      }
    }
    case 'resources/list': return reply(msg.id, { resources: [] });
    case 'prompts/list': return reply(msg.id, { prompts: [] });
    default:
      return fail(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

// Returns { status, body } for one HTTP request. `code` is the list from the link (?list=...).
export async function handleMcp({ method, code, body }) {
  if (method === 'OPTIONS') return { status: 204, body: null };
  if (method !== 'POST') return { status: 405, body: fail(null, -32000, 'This address is a connector for AI agents. Send it POST requests, or visit the home page to set it up.') };
  const list = decodeList(code);
  if (!list) return { status: 400, body: fail(null, -32000, 'This connector link has no source list in it. Build one on the Vouch home page and copy the full link.') };

  if (Array.isArray(body)) {
    const out = (await Promise.all(body.slice(0, 20).map((m) => handleOne(m, list)))).filter(Boolean);
    return out.length ? { status: 200, body: out } : { status: 202, body: null };
  }
  const out = await handleOne(body, list);
  return out ? { status: 200, body: out } : { status: 202, body: null };
}

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version',
};
