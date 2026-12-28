// Kadi against a plain threshold alarm on trips neither has seen. All trips are simulated.
import { CROPS } from './crops.js'; import { rng, gauss, simulate, STEP } from './sim.js'; import { analyse } from './analyse.js'; import { rate, stallRate, LIFE_SIGMA } from './shelf.js';
export function randomTrip(seed) {
  const r = rng(seed * 104729 + 7), ids = Object.keys(CROPS), crop = ids[Math.floor(r() * ids.length)], f = [], pick = a => a[Math.floor(r() * a.length)];
  if (r() < .30) f.push({ type: 'delay', stage: 'hub', hours: 1 + r() * 5 }); if (r() < .26) f.push({ type: 'cooling-off', stage: pick(['truck1', 'truck2']), at: r() * .5, hours: 1 + r() * 4 });
  if (r() < .14) f.push({ type: 'no-precool', stage: 'pack' }); if (r() < .3) f.push({ type: 'door-open', stage: pick(['truck1', 'truck2']), at: r() * .6, hours: .2 + r() * .8 }); if (r() < .12) f.push({ type: 'delay', stage: 'mandi', hours: 1 + r() * 3 });
  if (r() < .25) f.push({ type: 'spike', stage: pick(['truck1', 'truck2']), at: r() * .8, hours: STEP * (1 + Math.floor(r() * 3)), probe: Math.floor(r() * 4), value: 30 + r() * 20 }); if (r() < .15) f.push({ type: 'stuck', stage: pick(['truck1', 'truck2']), at: r() * .3, hours: 1 + r() * 2, probe: Math.floor(r() * 4) }); if (r() < .15) f.push({ type: 'dropout', stage: pick(['truck1', 'truck2']), at: r() * .5, hours: .3 + r(), probe: Math.floor(r() * 4) });
  const trip = simulate({ crop, seed, faults: f, weather: { mean: 23 + r() * 9, amp: 4 + r() * 5 }, start: 4 + r() * 5 }), C = trip.crop;
  // hidden truth: this batch's own life and temperature response differ from the table
  const life = C.lifeH * Math.exp(gauss(r) * LIFE_SIGMA * .7), q = C.q10 * Math.exp(gauss(r) * .05); let used = 0; trip.time.forEach((_, i) => { for (let k = 0; k < 4; k++) used += rate(C, trip.truth[k][i], trip.rh[i], q) * STEP / 4; }); const need = C.sell * stallRate(C, trip.weather, q); return { trip, left: life - used, lost: life - used < need };
}
export function thresholdAlarm(trip, minutes = 30) { const from = Math.round((trip.legs[2].from + 1) / STEP), need = Math.round(minutes / 5); for (let k = 0; k < 4; k++) { let run = 0; for (let i = from; i < trip.time.length; i++) { const x = trip.temp[k][i]; run = x != null && (x > trip.crop.safe[1] || x < trip.crop.safe[0]) ? run + 1 : 0; if (run >= need) return trip.time[i]; } } return null; }
export function kadiAlarm(trip) { for (let h = trip.legs[2].from + .5; h <= trip.total; h += .5) if (analyse(trip, h).risk >= .5) return h; return null; }
export const MINS = [5, 30, 60, 120, 180, 240, 300, 360, 480];
// Shorter delays go off on nearly every trip. Longer ones miss most losses. 300 minutes catches about as many as Kadi on trips 1 to 400,
// so the fair question becomes: how many false alarms does each one raise for that?
export const TUNED_MIN = 300;
const mid = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0;
export function score(rows, key) { let tp = 0, fp = 0, fn = 0, tn = 0; const lead = []; rows.forEach(r => { const hit = r[key] != null; if (r.lost) hit ? (tp++, lead.push(r.total - r[key])) : fn++; else hit ? fp++ : tn++; }); return { caught: tp / Math.max(1, tp + fn), falseAlarm: fp / Math.max(1, fp + tn), right: tp / Math.max(1, tp + fp), lead: mid(lead), tp, fp, fn, tn }; }
export function runTrip(seed) { const { trip, left, lost } = randomTrip(seed), A = analyse(trip); return { seed, crop: trip.cropId, total: trip.total, lost, left, est: trip.crop.lifeH - A.used, kadi: kadiAlarm(trip), t30: thresholdAlarm(trip, 30), tuned: thresholdAlarm(trip, TUNED_MIN), all: MINS.map(m => thresholdAlarm(trip, m)) }; }
export function benchmark(n = 300, from = 5000) { const rows = Array.from({ length: n }, (_, i) => runTrip(from + i)); return summary(rows); }
export function summary(rows) { return { n: rows.length, lost: rows.filter(r => r.lost).length, kadi: score(rows, 'kadi'), t30: score(rows, 't30'), tuned: score(rows, 'tuned'), err: mid(rows.map(r => Math.abs(r.est - r.left) / Math.max(24, r.left))) }; }
