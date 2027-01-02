// A real load, passed from hand to hand. Each holder adds one entry with what they measured and saw.
// Every entry carries the fingerprint of the one before it, so nobody can quietly change an older one.
import { CROPS, addCrop } from './crops.js'; import { simulate, ambient, TAU, STAGES } from './sim.js'; import { toTrip } from './ingest.js'; import { analyse } from './analyse.js'; import { sha256 } from './ledger.js';
const H = 36e5, ZERO = '0'.repeat(64);
export const NEXT = { driver: ['truck1', 'truck2'], hub: ['hub'], agent: ['mandi'] }, ORDER = STAGES.map(s => s.id);
// From version 2 the places are sealed too, so nobody can change where a load was going.
const adr = a => a ? [a.st || '', a.di || '', a.ad || '', a.pin || ''] : null;
const body = (load, h) => JSON.stringify([load.id, load.crop, load.qty, h.n, h.stage, h.who, h.at, h.temp, h.how, h.cold ?? null, h.bad ?? null, h.ph || [], h.note || '', h.prev, ...(load.v >= 2 ? [load.from, load.to, adr(load.fromA), adr(load.toA)] : []), ...(h.gap ? ['gap'] : [])]);
export const seal = (load, h) => sha256(body(load, h));
export function addHop(load, h) { const last = load.hops.at(-1), e = { ...h, n: load.hops.length + 1, prev: last?.hash || ZERO }; if (last && (ORDER.indexOf(e.stage) <= ORDER.indexOf(last.stage))) throw Error('order'); if (last) e.at = Math.max(e.at, last.at + 6e4); e.hash = seal(load, e); load.hops.push(e); return e; }
export function check(load) { let prev = ZERO; for (const h of load.hops) { if (h.prev !== prev || seal(load, h) !== h.hash) return { ok: false, at: h.n }; prev = h.hash; } return { ok: true }; }
export function stageFor(load, role) { const last = ORDER.indexOf(load.hops.at(-1).stage); return (NEXT[role] || []).find(s => ORDER.indexOf(s) > last && !(s === 'truck2' && last < 2)) || null; }
// Is this really a load? Links and codes come from other phones, so nothing in them is trusted.
export function clean(x) {
  try {
    if (!x || typeof x.id !== 'string' || !/^KL-[A-Z0-9]{5}$/.test(x.id) || !Array.isArray(x.hops) || !x.hops.length || x.hops.length > 6) return null; if (x.own) addCrop(x.own); if (!Object.hasOwn(CROPS, x.crop)) return null;
    const s = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', num = (v, a, b, d) => Number.isFinite(v) && v >= a && v <= b ? v : d, hops = x.hops.map(h => { if (!ORDER.includes(h.stage) || !Number.isFinite(h.temp) || h.temp < -30 || h.temp > 70 || !Number.isFinite(h.at) || !/^[0-9a-f]{64}$/.test(h.hash)) throw 0; const o = { n: h.n, stage: h.stage, who: s(h.who, 60), at: h.at, temp: h.temp, how: h.how === 'felt' ? 'felt' : 'read', prev: s(h.prev, 64), hash: h.hash }; if (typeof h.cold === 'boolean') o.cold = h.cold; if (Number.isFinite(h.bad)) o.bad = num(h.bad, 0, 100, 0); if (Array.isArray(h.ph)) o.ph = h.ph.slice(0, 2).map(p => s(p, 64)); if (h.gap === true) o.gap = true; if (h.note) o.note = s(h.note, 200); return o; });
    if (hops.some((h, i) => i && (h.at <= hops[i - 1].at || ORDER.indexOf(h.stage) <= ORDER.indexOf(hops[i - 1].stage)))) return null;
    const A = a => a && typeof a === 'object' ? Object.fromEntries([['st', 20], ['di', 60], ['ad', 90], ['pin', 6]].map(([k, n]) => [k, s(a[k], n)]).filter(z => z[1])) : undefined, fa = A(x.fromA), ta = A(x.toA), ll = Math.abs(x.wx?.lat) <= 90 && Math.abs(x.wx?.lon) <= 180;
    return { id: x.id, ...(x.v >= 2 ? { v: 2 } : {}), ...(fa ? { fromA: fa } : {}), ...(ta ? { toA: ta } : {}), real: true, crop: x.crop, ...(x.own ? { own: CROPS[x.crop].custom } : {}), qty: num(x.qty, 1, 1e6, 1000), price: num(x.price, 1, 99999, undefined), from: s(x.from, 60), to: s(x.to, 60), wx: { mean: num(x.wx?.mean, -20, 55, 27), amp: num(x.wx?.amp, 0, 20, 7), place: s(x.wx?.place, 80), ...(ll ? { lat: +x.wx.lat, lon: +x.wx.lon } : {}) }, ...(x.demo ? { demo: true } : {}), hops };
  } catch { return null; }
}
// Between two readings we only know both ends, so the line in between is straight. After the last reading the load drifts
// towards the best temperature in a cold truck, or towards the outside heat without one.
export function tripOfLoad(load, now = Date.now()) {
  const C = CROPS[load.crop], t0 = load.hops[0].at, d = new Date(t0), start = d.getHours() + d.getMinutes() / 60, last = load.hops.at(-1), done = last.stage === 'mandi', end = Math.min(230, Math.max((last.at - t0) / H + (done ? Math.min(.25, 1) : 0), done ? 0 : (now - t0) / H, .6)), good = [], base = simulate({ crop: C, seed: 1, weather: load.wx, start }), step = .05;
  const at = h => { const ms = t0 + h * H, i = load.hops.findLastIndex(x => x.at <= ms + 1), a = load.hops[Math.max(0, i)], b = load.hops[i + 1]; if (b) return [a.temp + (b.temp - a.temp) * (ms - a.at) / (b.at - a.at), a.stage]; const g = (ms - a.at) / H, out = ambient(load.wx, start + h) + (['farm', 'hub'].includes(a.stage) ? 2 : 0), goal = a.cold ? C.opt : out; return [goal + (a.temp - goal) * Math.exp(-g / TAU), a.stage]; };
  for (let h = 0; h <= end + 1e-9; h += step) { const [T, st] = at(h); good.push({ h, p: 'P1', T, rh: null, st }); } const T = toTrip({ good, probes: ['P1'], staged: true }, { ...base, start, weather: load.wx }); T.legs.forEach(l => { const h = load.hops.find(x => x.stage === l.id); if (h) l.holder = h.who; }); T.real = true; T.open = !done;
  T.gaps = {}; load.hops.forEach((h, i) => { if (i && h.gap) T.gaps[load.hops[i - 1].stage] = { a: load.hops[i - 1].who, b: h.who }; }); return T;
}
export function read(load, now = Date.now()) { const trip = tripOfLoad(load, now), A = analyse(trip), last = load.hops.at(-1), C = trip.crop, m = Math.max(0, A.stallAtMandi.mid); return { trip, A, left: m, measured: load.hops.filter(h => h.how === 'read').length, warm: last.temp > C.safe[1], frozen: last.temp < C.safe[0], broken: A.broken }; }
// What changed at the last handover, and whose hands it happened in. Blame follows the cause: a holder who took a hot load and cooled it
// is not named for the heat, so we walk back to the one who let it leave the safe range.
export function compare(load) {
  const H0 = load.hops, n = H0.length, [a, b] = H0.slice(-2), C = CROPS[load.crop]; if (!b) return null;
  const off = h => Math.max(0, h.temp - C.safe[1], C.safe[0] - h.temp), isField = h => h.stage === 'farm' && !h.cold; /* fruit comes off the plant warm: that is nobody's fault */
  const grew = (b.bad || 0) - (a.bad || 0), field = isField(a), ok = grew < 8 && (field || off(b) <= 1); let k = n - 2;
  if (!ok) { while (k > 0 && off(H0[k]) > 1 && off(H0[k + 1]) <= off(H0[k]) + 1) k--;
    // the heat came from the field and nobody let it rise again: name whoever carried it warm the longest
    if (k === 0 && n > 2 && isField(H0[0])) { const heat = i => (off(H0[i]) + off(H0[i + 1])) * (H0[i + 1].at - H0[i].at); k = 1; for (let i = 2; i < n - 1; i++) if (heat(i) > heat(k)) k = i; } }
  return { from: H0[k].who, to: H0[k + 1].who, gap: !!H0[k + 1].gap, grew, warmer: b.temp - a.temp, field, ok };
}
// The same answer on every screen: when the hours already show who cost the load its life, that name wins.
export function cause(load, R = read(load, load.hops.at(-1).at)) { const c = compare(load); if (!c) return null; if (R.A.gap) return { ...c, ok: false, gap: true, from: R.A.gap.a, to: R.A.gap.b }; return R.broken?.holder ? { ...c, ok: false, gap: false, from: R.broken.holder } : c; }
// how well this record would stand up if someone argued: out of 100
export function strength(load, { photos = 0, papers = 0 } = {}) { const n = load.hops.length, m = load.hops.filter(h => h.how === 'read').length; return [['facts', 20, 20], ['temp', Math.round(25 * m / n), 25], ['photos', Math.min(20, photos * 10), 20], ['next', n > 1 ? 20 : 0, 20], ['papers', Math.min(15, papers * 5), 15]]; }
// A short number from a seal, easy to read out. Each seal covers every entry before it, so if a person's own number matches, nothing up to them was changed.
export const mark = h => h.hash.slice(0, 8).toUpperCase().replace(/(.{4})/, '$1 ');
export const newId = () => 'KL-' + Array.from(crypto.getRandomValues(new Uint8Array(5)), x => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[x % 31]).join('');
