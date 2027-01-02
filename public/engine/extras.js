// Tools built on the same answer: alarm comparison, loss sharing, "what if", trip planning, and the all-loads view.
import { analyse, excursions } from './analyse.js'; import { simulate, STEP } from './sim.js'; import { riskOf, priceShare } from './shelf.js'; import { airSpells } from './air.js';
// Every time a plain limit alarm would ring on this trip, and whether it was worth stopping for
export function simpleRings(trip, A, upto = A.upto) {
  const [lo, hi] = trip.limits?.temp || trip.crop.safe, out = []; let cur = null, gap = 0;
  for (let i = 0; i < upto; i++) { const k = trip.temp.findIndex(x => x[i] != null && (x[i] > hi || x[i] < lo)); if (k >= 0) { cur ||= { from: trip.time[i], probe: k }; cur.to = trip.time[i] + STEP; gap = 0; } else if (cur && ++gap > 3) { out.push(cur); cur = null; } }
  if (cur) out.push(cur);
  const all = out.flatMap(r => trip.legs.filter(l => l.from < r.to - 1e-9 && l.to > r.from + 1e-9).map(l => ({ from: Math.max(r.from, l.from), to: Math.min(r.to, l.to), stage: l.id }))), b = trip.legs.findIndex(l => l.id === A.broken?.id);
  return all.filter(r => r.to - r.from > STEP / 2).map(r => { const s = trip.legs.findIndex(l => l.id === r.stage), note = A.sensorNotes.some(q => q.from <= r.to && q.to >= r.from && r.to - r.from <= q.to - q.from + 3 * STEP); return { ...r, why: note ? 'sensor' : s === b ? 'real' : b >= 0 && s > b ? 'carried' : 'normal' }; });
}
// When Kadi speaks up: the first sign of warming, then the hour the load is more likely lost than not
export function kadiCalls(trip) {
  const full = analyse(trip), out = full.early.map(e => ({ at: e.at, kind: 'early', stage: e.stage })); let named = 0, risk = 0;
  for (let h = 0.5; h <= trip.total + 1e-9; h += 0.25) { const a = analyse(trip, Math.min(h, trip.total)); if (!named && a.broken) { named = 1; out.push({ at: a.at, kind: 'broke', stage: a.broken.id }); } if (!risk && a.risk >= 0.5) { risk = 1; out.push({ at: a.at, kind: 'risk', stage: a.stage.id }); } if (named && risk) break; }
  return out.sort((a, b) => a.at - b.at);
}
// The same trip if one holder had done the job as planned
export function without(trip, A, id, { qty = 1000, price = trip.crop.price } = {}) {
  const s = A.blame.stages.find(x => x.id === id), used = Math.max(0, A.usedAtMandi - (s?.caused || 0)), val = u => qty * price * priceShare(Math.max(0, trip.crop.lifeH - u), A.need);
  return { stall: Math.max(0, trip.crop.lifeH - used) / A.stall, risk: riskOf(trip.crop, used, A.need), value: val(used), now: val(A.usedAtMandi), gain: val(used) - val(A.usedAtMandi) };
}
// Money lost to handling, split by the hours each holder cost. Under an hour is treated as normal wear.
export function settle(trip, A, o = {}) {
  const qty = o.qty ?? 1000, price = o.price ?? trip.crop.price, L = A.blame.stages.filter(s => s.caused >= 1 && !(trip.real && s.id === 'farm')), hours = L.reduce((a, s) => a + s.caused, 0), val = u => qty * price * priceShare(Math.max(0, trip.crop.lifeH - u), A.need), loss = trip.untraced ? 0 : Math.max(0, val(Math.max(0, A.usedAtMandi - hours)) - val(A.usedAtMandi));
  return { loss, hours, parts: trip.untraced ? [] : L.map(s => ({ id: s.id, holder: s.holder, gap: !!trip.gaps?.[s.id], hours: s.caused, share: s.caused / hours, amount: loss * s.caused / hours })) };
}
// Risk for every pairing of start time and hub wait
export const STARTS = [4, 6, 8, 10, 12, 14, 16, 18], WAITS = [0.5, 1, 2, 3, 4, 6];
export function planner(crop, weather) {
  const grid = WAITS.map(w => STARTS.map(start => { const T = simulate({ crop, seed: 1, start, weather, faults: w > 0.75 ? [{ type: 'delay', stage: 'hub', hours: w - 0.75 }] : [] }), a = analyse(T); return { start, wait: w, risk: a.risk, stall: a.stallAtMandi.mid, arrive: start + T.total }; }));
  const flat = grid.flat(), row = grid[1], best = row.reduce((a, b) => b.risk < a.risk - 1e-4 ? b : a), worst = row.reduce((a, b) => b.risk > a.risk ? b : a), limit = [...grid].reverse().find(r => r[STARTS.indexOf(best.start)].risk < 0.5); return { grid, best, worst, limit: limit ? limit[0].wait : 0, n: flat.length };
}
// Hours lost, every load by every stage
export function fleet(items) { const rows = items.filter(x => !x.trip.untraced && x.trip.legs.length === 6).map(({ batch, trip, A }) => ({ batch, trip, A, cells: A.blame.stages.map(s => s.caused) })), n = rows[0]?.cells.length || 0, total = Array.from({ length: n }, (_, i) => rows.reduce((a, r) => a + r.cells[i], 0)); return { rows, total, worst: total.indexOf(Math.max(...total)) }; }
// Alert list: one line per spell outside the range, with how long, how far and where
export function alertLog(trip, A) { return A.excursions.map(e => ({ ...e, kind: e.fieldHeat ? 'field' : A.broken?.id === e.stage ? 'broke' : 'out' })).sort((a, b) => a.from - b.from || a.probe - b.probe); }
export const alertCSV = (trip, A) => 'zone,stage,from_hour,to_hour,minutes,peak_c,degree_hours,side,type\n' + alertLog(trip, A).map(e => [`P${e.probe + 1}`, e.stage, e.from.toFixed(2), e.to.toFixed(2), e.minutes, e.peak.toFixed(1), e.degH.toFixed(1), e.side, e.kind].join(',')).concat(airSpells(trip, A.temps, A.upto).map(e => ['AIR', e.stage, e.from.toFixed(2), e.to.toFixed(2), e.minutes, e.peak.toFixed(0) + '%RH', '', e.side, e.open ? 'field' : 'out'].join(','))).join('\n');
