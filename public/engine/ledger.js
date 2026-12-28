// Handover record: each entry carries the fingerprint of the one before it, so an edit anywhere shows.
export function sha256(s) {
  const K = [], H = []; let p = 2; const fr = x => (x - Math.floor(x)) * 4294967296 | 0; for (; K.length < 64; p++) { let ok = 1; for (let i = 2; i * i <= p; i++) if (p % i === 0) { ok = 0; break; } if (ok) { if (H.length < 8) H.push(fr(Math.sqrt(p))); K.push(fr(Math.cbrt(p))); } }
  const b = new TextEncoder().encode(s), n = ((b.length + 8 >> 6) + 1) * 16, w = new Int32Array(n); b.forEach((v, i) => w[i >> 2] |= v << 24 - i % 4 * 8); w[b.length >> 2] |= 0x80 << 24 - b.length % 4 * 8; w[n - 1] = b.length * 8;
  const R = (x, k) => x >>> k | x << 32 - k;
  for (let o = 0; o < n; o += 16) { const m = new Int32Array(64); let [a, bb, c, d, e, f, g, h] = H; for (let i = 0; i < 64; i++) { m[i] = i < 16 ? w[o + i] : (R(m[i - 2], 17) ^ R(m[i - 2], 19) ^ m[i - 2] >>> 10) + m[i - 7] + (R(m[i - 15], 7) ^ R(m[i - 15], 18) ^ m[i - 15] >>> 3) + m[i - 16] | 0; const t1 = h + (R(e, 6) ^ R(e, 11) ^ R(e, 25)) + (e & f ^ ~e & g) + K[i] + m[i] | 0, t2 = (R(a, 2) ^ R(a, 13) ^ R(a, 22)) + (a & bb ^ a & c ^ bb & c) | 0; h = g; g = f; f = e; e = d + t1 | 0; d = c; c = bb; bb = a; a = t1 + t2 | 0; } [a, bb, c, d, e, f, g, h].forEach((v, i) => H[i] = H[i] + v | 0); }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const body = e => JSON.stringify([e.n, e.batch, e.from, e.to, e.hour, e.temp, e.left, e.prev]);
export function handovers(batch, trip, A) {
  const L = []; let prev = '0'.repeat(64);
  trip.legs.forEach((l, i) => { if (l.from > A.at + 1e-9) return; const k = Math.min(A.upto - 1, Math.round(l.from * 12)); const e = { n: i + 1, batch, from: i ? trip.legs[i - 1].holder : 'Harvest', to: l.holder, stage: l.id, hour: +l.from.toFixed(2), temp: +(A.temps.reduce((a, x) => a + x[k], 0) / 4).toFixed(1), left: Math.round(Math.max(0, trip.crop.lifeH - A.spent.mean[k])), prev }; e.hash = sha256(body(e)); prev = e.hash; L.push(e); }); return L;
}
export function verify(L) { let prev = '0'.repeat(64); for (const e of L) { if (e.prev !== prev || sha256(body(e)) !== e.hash) return { ok: false, at: e.n }; prev = e.hash; } return { ok: true }; }
