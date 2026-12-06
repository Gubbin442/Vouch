// One fetch helper with a timeout and readable errors.
export async function getJson(url, { headers = {}, timeoutMs = 12000 } = {}) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    const err = new Error(`${new URL(url).hostname} answered ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
