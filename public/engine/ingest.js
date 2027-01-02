// Bring your own readings: CSV with time,probe,temp,rh and, if known, stage (farm, pack, truck1, hub, truck2, mandi).
// Without the stage column Kadi still counts the hours, but it will not say who lost them. Bad rows are set aside with a reason, never silently fixed.
import { STEP, PROBES, STAGES } from './sim.js';
export function parseCSV(text) {
  const rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()); if (rows.length < 2) return { error: 'The file needs a header row and at least one reading.' };
  const head = rows[0].toLowerCase().split(/[,;\t]/).map(s => s.trim().replace(/"/g, '')), col = (...n) => head.findIndex(h => n.some(x => h === x || h.startsWith(x)));
  const ct = col('time', 'timestamp', 'hour'), cp = col('probe', 'sensor', 'device'), cx = col('temp'), cr = col('rh', 'hum'), cs = col('stage'); if (ct < 0 || cx < 0) return { error: 'Need a "time" column and a "temp" column.' };
  const good = [], bad = [], seen = new Set(); let t0 = null;
  rows.slice(1).forEach((l, i) => {
    const c = l.split(/[,;\t]/).map(s => s.trim().replace(/"/g, '')), no = why => bad.push({ line: i + 2, why, raw: l.slice(0, 60) });
    let h = /^-?\d+(\.\d+)?$/.test(c[ct]) ? +c[ct] : Date.parse(c[ct]) / 36e5; if (!isFinite(h)) return no('time not readable');
    if (c[cx] === '' || c[cx] == null || !isFinite(+c[cx])) return no('temperature missing'); const T = +c[cx]; if (T < -30 || T > 70) return no('temperature outside -30 to 70 °C');
    const rh = cr >= 0 && c[cr] !== '' ? +c[cr] : null; if (rh != null && !(rh >= 0 && rh <= 100)) return no('humidity outside 0 to 100');
    const st = cs >= 0 ? (c[cs] || '').toLowerCase() : null; if (st !== null && !STAGES.some(x => x.id === st)) return no('stage not known'); const p = cp >= 0 ? c[cp] || 'P1' : 'P1', key = p + '@' + h; if (seen.has(key)) return no('same probe and time twice'); seen.add(key); t0 = t0 == null ? h : Math.min(t0, h); good.push({ h, p, T, rh, st });
  });
  if (good.length < 6) return { error: 'Fewer than 6 usable readings.', bad }; good.forEach(g => g.h -= t0); return { good: good.sort((a, b) => a.h - b.h), bad, probes: [...new Set(good.map(g => g.p))], staged: cs >= 0 };
}
export function toTrip(parsed, base) {
  const total = Math.min(240, parsed.good[parsed.good.length - 1].h), n = Math.max(2, Math.round(total / STEP) + 1), P = parsed.probes.slice(0, 4);
  const lane = (sel, key) => { const g = parsed.good.filter(sel).filter(x => x[key] != null); return Array.from({ length: n }, (_, i) => { const h = i * STEP; if (!g.length) return null; let j = g.findIndex(x => x.h >= h - 1e-9); if (j < 0) return h - g[g.length - 1].h > 1 ? null : g[g.length - 1][key]; if (!j) return g[0][key]; const a = g[j - 1], b = g[j]; if (b.h - a.h > 1) return null; return +(a[key] + (b[key] - a[key]) * (h - a.h) / (b.h - a.h || 1)).toFixed(3); }); };
  const lanes = P.map(p => lane(x => x.p === p, 'T')), temp = PROBES.map((_, k) => lanes[k % lanes.length].slice());
  const rh = lane(() => true, 'rh').map(x => x ?? base.crop.rh[0]); let legs;
  if (parsed.staged) { const first = {}; parsed.good.forEach(g => { first[g.st] ??= g.h; }); legs = STAGES.filter(x => x.id in first).sort((a, b) => first[a.id] - first[b.id]).map(x => ({ ...x, planned: x.hours, from: first[x.id] })); legs[0].from = 0; legs.forEach((l, i) => { l.to = legs[i + 1]?.from ?? total; l.planned = Math.min(l.planned, l.to - l.from); if (l.to - l.from > l.hours) l.planned = l.hours; }); }
  else legs = [{ id: 'trip', name: 'Whole trip', holder: 'Not given', kind: 'reefer', hours: total, planned: total, from: 0, to: total }];
  return { ...base, legs, total, time: Array.from({ length: n }, (_, i) => i * STEP), temp, truth: null, rh, imported: true, untraced: !parsed.staged, air: parsed.good.some(x => x.rh != null), faults: [] };
}
export const toCSV = t => 'time,probe,temp,rh,stage\n' + t.time.flatMap((h, i) => t.temp.map((x, k) => `${h.toFixed(3)},${PROBES[k].id},${x[i] ?? ''},${t.rh[i]},${(t.legs.find(l => h < l.to - 1e-9) || t.legs[t.legs.length - 1]).id}`)).join('\n');
