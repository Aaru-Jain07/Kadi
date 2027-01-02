// Humidity spells, and limits each crop can have changed. PS 6 asks for both readings to be checked and for thresholds set per crop.
import { STEP } from './sim.js'; import { rate } from './shelf.js';
// Our working margin: warn 8 points below the FAO storage range, or 5 above it. 100% is the most air can hold, so leafy crops are never "too damp".
export const airOf = crop => [Math.max(0, crop.rh[0] - 8), Math.min(100, crop.rh[1] + 5)];
export const limitsOf = trip => ({ temp: trip.limits?.temp || trip.crop.safe, rh: trip.limits?.rh || airOf(trip.crop) });
const pair = (p, lo, hi) => { const [a, b] = Array.isArray(p) ? p.map(x => x === '' || x == null ? NaN : +x) : []; return a >= lo && b <= hi && a < b ? [a, b] : null; };
// -> the limits if they make sense, otherwise null. Nothing half-right is kept.
export function checkLimits(l) { const temp = l?.temp == null ? undefined : pair(l.temp, -10, 50), rh = l?.rh == null ? undefined : pair(l.rh, 0, 100); return temp === null || rh === null || (!temp && !rh) ? null : { ...(temp && { temp }), ...(rh && { rh }) }; }
// One line per spell and per holder: how long, how far, and the storage hours dry air cost on top of the heat.
export function airSpells(trip, temps, upto = trip.time.length) {
  if (trip.air === false) return []; const [lo, hi] = limitsOf(trip).rh, want = trip.crop.rh[0], out = []; let cur = null, gap = 0;
  // open air is part of harvesting, and of a handover that stays within its planned time
  const end = () => { if (cur && cur.minutes >= 15) { const { kind, limit, ...e } = cur; out.push({ ...e, open: kind === 'open' || kind === 'shade' || kind === 'dock' && e.to <= limit + .1 }); } cur = null; gap = 0; };
  for (let i = 0; i < upto; i++) {
    const v = trip.rh[i], h = trip.time[i], leg = trip.legs.find(l => h < l.to - 1e-9) || trip.legs[trip.legs.length - 1], side = v < lo ? 'dry' : v > hi && hi < 100 ? 'damp' : null;
    if (cur && (cur.stage !== leg.id || side && side !== cur.side)) end();
    if (side) { cur ||= { from: h, to: 0, minutes: 0, peak: v, side, stage: leg.id, holder: leg.holder, cost: 0, kind: leg.kind, limit: leg.from + leg.planned }; cur.to = h + STEP; cur.minutes = Math.round((cur.to - cur.from) * 60); gap = 0;
      if (side === 'dry' ? v < cur.peak : v > cur.peak) cur.peak = v; if (v < want) for (let k = 0; k < 4; k++) cur.cost += (rate(trip.crop, temps[k][i], v) - rate(trip.crop, temps[k][i], want)) * STEP / 4; }
    else if (cur && ++gap > 2) end();
  } end(); return out;
}
