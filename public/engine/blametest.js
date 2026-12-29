// Does Kadi name the right holder? Faults are planted, so the true answer is known: take one fault away, run the same trip again,
// and count the hours that come back in the hidden temperatures. Kadi and the simple rule only see the sensor readings.
import { CORE } from './crops.js'; import { rng, simulate, STEP } from './sim.js'; import { analyse } from './analyse.js'; import { rate } from './shelf.js';
const used = t => { let u = 0; for (let i = 0; i < t.time.length; i++) for (let k = 0; k < 4; k++) u += rate(t.crop, t.truth[k][i], t.rh[i]) * STEP / 4; return u; };
const top = (L, f) => L.reduce((p, q) => f(q) > f(p) ? q : p);
// lag: how much slower (or faster) the real fruit warms than Kadi assumes. off: how wrong Kadi's weather is, in degrees.
export function blameTest(n, { two = false, lag = 1, off = 0 } = {}) {
  let trips = 0, kadi = 0, simple = 0;
  for (let s = 1; s <= n; s++) {
    const r = rng(s * 7717 + 3), crop = CORE[Math.floor(r() * 9)], weather = { mean: 23 + r() * 9, amp: 4 + r() * 5 }, start = 4 + r() * 5;
    const all = [() => ({ type: 'delay', stage: 'hub', hours: 1 + r() * 5 }), () => ({ type: 'cooling-off', stage: 'truck1', at: r() * .5, hours: 1 + r() * 2 }), () => ({ type: 'cooling-off', stage: 'truck2', at: r() * .5, hours: 1 + r() * 2 }), () => ({ type: 'no-precool', stage: 'pack' }), () => ({ type: 'delay', stage: 'mandi', hours: 1 + r() * 3 })];
    const a = Math.floor(r() * 5), faults = [all[a]()]; if (two) faults.push(all[(a + 1 + Math.floor(r() * 4)) % 5]());
    const o = { crop, seed: s, start, weather, faults, lag }, trip = simulate(o), U = used(trip), cost = faults.map(f => ({ id: f.stage, x: Math.max(0, U - used(simulate({ ...o, faults: faults.filter(g => g !== f) }))) }));
    if (cost.reduce((x, c) => x + c.x, 0) < 3) continue; // nothing worth blaming anyone for
    const S = analyse({ ...trip, weather: { ...weather, mean: weather.mean + off } }).blame.stages, truth = top(cost, c => c.x).id;
    trips++; kadi += top(S, x => x.caused).id === truth; simple += top(S, x => x.naive).id === truth;
  }
  return { trips, kadi: kadi / trips, simple: simple / trips };
}
export const HARD = [{ lag: .6 }, { lag: 1.6 }, { off: 3 }, { off: -3 }, { lag: 1.6, off: 3 }];
export const blameTable = n => ({ one: blameTest(n), two: blameTest(n, { two: true }), hard: HARD.map(h => ({ ...h, one: blameTest(n, h), two: blameTest(n, { ...h, two: true }) })) });
