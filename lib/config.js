import { readFileSync, existsSync } from 'node:fs';

export function loadEnv(file = '.env') {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    const value = m[2].replace(/^["']|["']$/g, '');
    if (value && process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

export function config() {
  const e = process.env;
  return {
    openalexKey: e.OPENALEX_API_KEY || '',
    mailto: e.CONTACT_EMAIL || '',
    port: Number(e.PORT) || 3000,
  };
}
