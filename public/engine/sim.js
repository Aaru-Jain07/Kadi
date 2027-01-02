// The data simulator PS 6 asks for. Same seed, same trip, every time.
import { CROPS } from './crops.js';
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const STEP = 1 / 12; // 5 minutes
export const PROBES = [
  { id: 'P1', name: 'Front', tau: 2.4 }, { id: 'P2', name: 'Centre', tau: 3.2 }, { id: 'P3', name: 'Top', tau: 1.8 }, { id: 'P4', name: 'Door', tau: 1.4 }];
export const TAU = 2.2; // typical heat lag of a stacked consignment, in hours
export const STAGES = [
  { id: 'farm', name: 'Farm', holder: 'Farmer group', kind: 'open', hours: 1.5 },
  { id: 'pack', name: 'Packhouse', holder: 'Packhouse', kind: 'precool', hours: 3 },
  { id: 'truck1', name: 'Truck, leg 1', holder: 'Transporter A', kind: 'reefer', hours: 3 },
  { id: 'hub', name: 'Transfer hub', holder: 'Hub operator', kind: 'dock', hours: 0.75 },
  { id: 'truck2', name: 'Truck, leg 2', holder: 'Transporter B', kind: 'reefer', hours: 3.5 },
  { id: 'mandi', name: 'Mandi', holder: 'Commission agent', kind: 'shade', hours: 1 }];
export const ambient = (w, h) => w.mean + w.amp * Math.sin((h - 9) / 24 * 2 * Math.PI);
export function envOf(crop, stage, clock, w) {
  const a = ambient(w, clock), sun = clock % 24 > 7 && clock % 24 < 18 ? 4 : 0;
  switch (stage.kind) {
    case 'open': return { T: a + sun, rh: 58 };
    case 'dock': return { T: a + sun, rh: 48 };
    case 'shade': return { T: a, rh: 62 };
    case 'precool': return { T: Math.max(crop.opt - 1, crop.chill + 1), rh: crop.rh[1] < 80 ? crop.rh[1] : 92 };
    default: return { T: crop.opt, rh: crop.rh[1] < 80 ? (crop.rh[0] + crop.rh[1]) / 2 : 90 }; // onion, garlic and ginger travel in dry air
  }
}
// faults: {type, stage, at (fraction of stage) or atH (hour of the trip), hours, probe, value}
export function simulate({ crop = 'tomato', seed = 1, faults = [], weather = { mean: 27, amp: 7 }, start = 5.5, stages = STAGES, lag = 1 } = {}) {
  const C = typeof crop === 'string' ? CROPS[crop] : crop, r = rng(seed * 7919 + 13);
  let t = 0; const legs = stages.map(s => {
    const extra = faults.filter(f => f.type === 'delay' && f.stage === s.id).reduce((a, f) => a + f.hours, 0);
    const leg = { ...s, planned: s.hours, from: t, to: t + s.hours + extra }; t = leg.to; return leg;
  });
  const total = t, n = Math.round(total / STEP) + 1;
  const T0 = ambient(weather, start) + 2, cur = PROBES.map(() => T0 + (r() - 0.5));
  const time = [], truth = PROBES.map(() => []), temp = PROBES.map(() => []), rh = [];
  for (let i = 0; i < n; i++) {
    const h = i * STEP, leg = legs.find(l => h < l.to - 1e-9) || legs[legs.length - 1], clock = start + h, amb = envOf(C, { kind: 'dock' }, clock, weather);
    const env = envOf(C, leg, clock, weather); let door = 0, off = 0;
    for (const f of faults) {
      if (f.stage !== leg.id) continue; const a = f.atH ?? leg.from + (f.at || 0) * (leg.to - leg.from); const on = h >= a && h < a + (f.hours ?? 99);
      if (on && f.type === 'cooling-off') off = 1; if (on && f.type === 'door-open') door = 1; if (on && f.type === 'no-precool') off = 1;
    }
    PROBES.forEach((p, k) => {
      let target = off ? amb.T - 1 : env.T, tau = p.tau * lag * (leg.kind === 'precool' ? 0.55 : 1);
      if (door) { target = env.T + (amb.T - env.T) * [0.12, 0.2, 0.4, 0.85][k]; }
      cur[k] += (target - cur[k]) * (1 - Math.exp(-STEP / tau)); truth[k].push(cur[k]); temp[k].push(+(cur[k] + gauss(r) * 0.14).toFixed(2));
    });
    rh.push(+(((off || door) ? (env.rh + 50) / 2 : env.rh) + gauss(r) * 1.2).toFixed(1)); time.push(h);
  }
  for (const f of faults) {
    const leg = legs.find(l => l.id === f.stage); if (!leg || f.probe == null) continue;
    const a = Math.round((f.atH ?? leg.from + (f.at || 0) * (leg.to - leg.from)) / STEP), b = Math.min(n, a + Math.max(1, Math.round((f.hours || STEP) / STEP)));
    for (let i = a; i < b; i++) { if (f.type === 'stuck') temp[f.probe][i] = temp[f.probe][a]; if (f.type === 'spike') temp[f.probe][i] = f.value ?? 46; if (f.type === 'dropout') temp[f.probe][i] = null; }
  }
  return { crop: C, cropId: C.id, seed, start, weather, legs, total, time, temp, truth, rh, faults };
}
