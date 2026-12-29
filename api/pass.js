// Carries a locked load between phones. Each holder owns one slot (0 to 5) and nobody else can change it. The server only ever sees unreadable text.
import { createHash } from 'node:crypto';
const KEEP = 60 * 86400, MAX = 1_500_000, sha = s => createHash('sha256').update(s).digest('hex');
export function upstash(env = process.env) { const u = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL, k = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN; if (!u || !k) return null; return async cmds => { const r = await fetch(u.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds), signal: AbortSignal.timeout(9000) }); if (!r.ok) throw Error('store'); return (await r.json()).map(x => { if (x.error) throw Error('store'); return x.result; }); }; }
async function read(req) { if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body; let s = '', n = 0; for await (const c of req) { n += c.length; if (n > 2_000_000) throw new RangeError('big'); s += c; } return JSON.parse(s); }
export const make = getStore => async function handler(req, res) {
  const out = (code, o) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); }, good = id => /^[0-9a-f]{32}$/.test(id || '');
  try {
    const db = getStore(); if (!db) return out(200, { on: false }); const id = new URL(req.url, 'http://x').searchParams.get('id'); if (req.method === 'GET' && !id) return out(200, { on: true });
    const rl = `kd:rl:${sha(String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim()).slice(0, 16)}:${Math.floor(Date.now() / 6e4)}`, [n] = await db([['INCR', rl], ['EXPIRE', rl, 90]]); if (n > 60) return out(429, { error: 'slow' });
    if (req.method === 'GET') { if (!good(id)) return out(400, { error: 'id' }); const [v] = await db([['HMGET', 'kd:' + id, ...[0, 1, 2, 3, 4, 5].map(i => 'b' + i)]]), box = Object.fromEntries((v || []).map((b, i) => [i, b]).filter(x => x[1])); return Object.keys(box).length ? out(200, { box }) : out(404, { error: 'none' }); }
    if (req.method !== 'POST') return out(405, { error: 'method' });
    const b = await read(req), k = 'kd:' + b?.id; if (!good(b?.id) || !good(b.token) || !Number.isInteger(b.slot) || b.slot < 0 || b.slot > 5 || typeof b.box !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(b.box)) return out(400, { error: 'bad' }); if (b.box.length > MAX) return out(413, { error: 'big' });
    if (b.slot) { const [e] = await db([['HEXISTS', k, 'b0']]); if (!e) return out(404, { error: 'none' }); }
    const me = sha(b.token), [, o] = await db([['HSETNX', k, 't' + b.slot, me], ['HGET', k, 't' + b.slot]]); if (o !== me) return out(403, { error: 'owner' });
    await db([['HSET', k, 'b' + b.slot, b.box], ['EXPIRE', k, KEEP]]); return out(200, { ok: true });
  } catch (e) { return out(e instanceof RangeError ? 413 : e instanceof SyntaxError ? 400 : 502, { error: 'store' }); }
};
export default make(() => upstash());
