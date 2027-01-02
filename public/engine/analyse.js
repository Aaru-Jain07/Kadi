// Everything Kadi says about a trip comes from this file. No screen does its own maths.
import { rate, riskOf, range, priceShare, clamp, stallRate } from './shelf.js';
import { STEP, PROBES, TAU, envOf } from './sim.js';
const median = a => { const b = a.filter(x => x != null).sort((x, y) => x - y); return b.length ? (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2 : null; };

// 1. Which readings can be believed? (spike, frozen sensor, missing)
export function trust(trip, upto = trip.time.length) {
  const bad = trip.temp.map(() => new Array(upto).fill(0)), notes = [];
  trip.temp.forEach((x, k) => {
    let run = 0;
    const mark = (a, b, type) => { for (let i = a; i < b; i++) bad[k][i] = 1; notes.push({ probe: k, type, from: trip.time[a], to: trip.time[Math.min(b, upto) - 1] }); };
    for (let i = 0; i < upto; i++) {
      if (x[i] == null) { let j = i; while (j < upto && x[j] == null) j++; mark(i, j, 'dropout'); i = j - 1; continue; }
      const prev = i ? x[i - 1] : null;
      if (prev != null && Math.abs(x[i] - prev) > 3.5) { // fruit cannot move this fast in 5 minutes
        let j = i; while (j < upto && x[j] != null && Math.abs(x[j] - prev) > 3 && j - i < 6) j++;
        if (j - i < 6) { mark(i, j, 'spike'); i = j - 1; continue; }
      }
    }
    for (let i = 1; i <= upto; i++) {
      if (i < upto && x[i] != null && x[i] === x[i - 1]) run++; else {
        if (run >= 6) { // same value to two decimals for 30+ minutes
          const a = i - run - 1; mark(a, i, 'stuck');
        } run = 0;
      }
    }
  });
  return { bad, notes };
}
export const stageAt = (trip, h) => trip.legs.find(l => h < l.to - 1e-9) || trip.legs[trip.legs.length - 1];
function clean(trip, bad, upto) {
  const out = trip.temp.map(() => new Array(upto)); 
  for (let i = 0; i < upto; i++) {
    const m = median(trip.temp.map((x, k) => bad[k][i] ? null : x[i]));
    trip.temp.forEach((x, k) => out[k][i] = bad[k][i] ? (m ?? out[k][i - 1] ?? trip.crop.opt) : x[i]);
  } return out;
}
// 2. Out-of-range spells, with how long and how far
export function excursions(trip, temps, upto) {
  const [lo, hi] = trip.limits?.temp || trip.crop.safe, L = [];
  temps.forEach((x, k) => {
    let cur = null, gap = 0;
    const end = () => { if (cur && cur.minutes >= 15) L.push(cur); cur = null; gap = 0; };
    for (let i = 0; i < upto; i++) {
      const over = x[i] > hi ? x[i] - hi : x[i] < lo ? lo - x[i] : 0;
      if (over) {
        cur ||= { probe: k, from: trip.time[i], to: 0, minutes: 0, peak: x[i], degH: 0, side: x[i] > hi ? 'hot' : 'cold', stage: stageAt(trip, trip.time[i]).id };
        cur.to = trip.time[i] + STEP; cur.minutes = Math.round((cur.to - cur.from) * 60); cur.degH += over * STEP; if (Math.abs(x[i] - trip.crop.opt) > Math.abs(cur.peak - trip.crop.opt)) cur.peak = x[i]; gap = 0;
      } else if (cur && ++gap > 2) end();
    } end();
  });
  // fruit comes off the plant warm: that is field heat, not a broken link
  L.forEach(e => e.fieldHeat = trip.legs[0].id === 'farm' && trip.legs[1]?.id === 'pack' && e.from < trip.legs[0].planned && e.side === 'hot' && e.to <= trip.legs[1].from + trip.legs[1].planned + 1.0);
  return L.sort((a, b) => b.degH - a.degH);
}
// 3. Warming when it should be cooling: caught before the limit is crossed
export function earlyWarnings(trip, temps, upto) {
  const out = []; let on = null;
  for (let i = 8; i < upto; i++) {
    const leg = stageAt(trip, trip.time[i]); if (leg.kind !== 'reefer' && leg.kind !== 'precool') { on = null; continue; }
    if (trip.time[i] - leg.from < 0.6) continue;
    const mean = j => (temps[0][j] + temps[1][j] + temps[2][j] + temps[3][j]) / 4, a = (mean(i) + mean(i - 1)) / 2, b = (mean(i - 6) + mean(i - 7)) / 2;
    if (a - b > 0.55 && a > trip.crop.opt + .6) { if (on !== leg.id) { out.push({ at: trip.time[i], stage: leg.id, rise: a - b, temp: a }); on = leg.id; } }
  } return out;
}
const isWarming = (temps, i, crop) => { if (i < 8) return false; const m = j => (temps[0][j] + temps[1][j] + temps[2][j] + temps[3][j]) / 4; return m(i) - m(i - 6) > 0.35 && m(i) > crop.opt + 1; };
// life spent by each zone, step by step
export function spend(trip, temps, upto) {
  const cum = PROBES.map(() => new Float64Array(upto)), mean = new Float64Array(upto);
  for (let i = 0; i < upto; i++) { let s = 0; for (let k = 0; k < 4; k++) { cum[k][i] = (i ? cum[k][i - 1] : 0) + rate(trip.crop, temps[k][i], trip.rh[i]) * STEP; s += cum[k][i]; } mean[i] = s / 4; }
  return { cum, mean };
}
// 4. Forecast to the mandi. If the load is warming now, assume it stays warm until this leg ends.
// The forecast only knows what a person at hour `h` would know: planned times, not how long a delay will turn out to be.
export function planFrom(trip, h) {
  const cur = stageAt(trip, h).id, i = trip.legs.findIndex(l => l.id === cur); let t = 0;
  return trip.legs.map((l, k) => { if (k < i) { t = l.to; return l; } const from = k === i ? l.from : t, over = k === i ? Math.max(0, h - from - l.planned) : 0, last = k === i && h >= trip.total - 1e-6; t = last ? h : k === i ? Math.max(from + l.planned, over ? h + Math.max(0.5, over * 0.5) : h) : from + l.planned; return { ...l, from, to: t }; });
}
export function project(trip, temps, upto, plan = planFrom(trip, trip.time[upto - 1])) {
  let T = temps.reduce((a, x) => a + x[upto - 1], 0) / 4, h = trip.time[upto - 1], used = 0; const end = plan[plan.length - 1].to, warming = isWarming(temps, upto - 1, trip.crop), here = stageAt(trip, h).id, path = [];
  while (h < end - 1e-9) {
    const leg = plan.find(l => h < l.to - 1e-9), clock = trip.start + h; let e = envOf(trip.crop, leg, clock, trip.weather);
    if (warming && leg.id === here && (leg.kind === 'reefer' || leg.kind === 'precool')) e = envOf(trip.crop, { kind: 'dock' }, clock, trip.weather);
    T += (e.T - T) * (1 - Math.exp(-STEP / TAU)); used += rate(trip.crop, T, e.rh) * STEP; h += STEP; path.push([h, T]);
  } return { used, path, T };
}
// 5. Who broke the chain? Remove one stage's extra heat, and the heat it passed on, then count the hours that come back.
// Heat left in the fruit fades with the load's time lag, so later holders are not blamed for heat they received.
export function accountability(trip, temps, upto) {
  const C = trip.crop, base = trip.legs.map(l => ({ id: l.id, name: l.name, holder: l.holder, used: 0, naive: 0, caused: 0, delay: Math.max(0, l.to - l.from - l.planned) }));
  trip.legs.forEach((leg, s) => {
    const a = Math.round(leg.from / STEP), b = Math.min(upto, Math.round(leg.to / STEP)); if (a >= upto) return;
    for (let k = 0; k < 4; k++) {
      const tau = PROBES[k].tau; let P = temps[k][a], delta = 0;
      for (let i = a; i < upto; i++) {
        const now = rate(C, temps[k][i], trip.rh[i]) * STEP;
        if (i < b) {
          base[s].used += now / 4; if (temps[k][i] > C.safe[1] || temps[k][i] < C.safe[0]) base[s].naive += (now - STEP) / 4;
          const h = trip.time[i]; 
          if (h - leg.from < leg.planned - 1e-9) {
            const e = envOf(C, leg, trip.start + h, trip.weather); P += (e.T - P) * (1 - Math.exp(-STEP / (tau * (leg.kind === 'precool' ? 0.55 : 1)))); delta = temps[k][i] - P;
            if (Math.abs(delta) < 0.45) delta = 0; base[s].caused += (now - rate(C, temps[k][i] - delta, trip.rh[i]) * STEP) / 4;
          } else { base[s].caused += now / 4; delta = temps[k][i] - P; }
        } else { if (Math.abs(delta) < 0.1) break; delta *= Math.exp(-STEP / tau); base[s].caused += (now - rate(C, temps[k][i] - delta, trip.rh[i]) * STEP) / 4; }
      }
    }
  });
  const clip = base.map(x => ({ ...x, caused: Math.max(0, x.caused), naive: Math.max(0, x.naive) })), S = clip.reduce((a, x) => a + x.caused, 0), M = clip.reduce((a, x) => a + x.naive, 0);
  clip.forEach(x => { x.share = S > 0.5 ? x.caused / S : 0; x.naiveShare = M > 0.5 ? x.naive / M : 0; }); return { stages: clip, total: S };
}
// The whole answer at hour `at`
export function analyse(trip, at = trip.total, sell = trip.crop.sell) {
  const stall = stallRate(trip.crop, trip.weather), need = sell * stall;
  const upto = clamp(Math.round(at / STEP) + 1, 1, trip.time.length), tr = trust(trip, upto), temps = clean(trip, tr.bad, upto), sp = spend(trip, temps, upto), used = sp.mean[upto - 1];
  const plan = planFrom(trip, trip.time[upto - 1]), eta = plan[plan.length - 1].to, fc = project(trip, temps, upto, plan), usedAtMandi = used + fc.used, risk = riskOf(trip.crop, usedAtMandi, need), blame = accountability(trip, temps, upto);
  const ex = excursions(trip, temps, upto), early = earlyWarnings(trip, temps, upto), pool = trip.real && blame.stages.length > 1 ? blame.stages.filter(s => s.id !== 'farm') : blame.stages, worst = pool.reduce((a, b) => b.caused > a.caused ? b : a), i = upto - 1, now = temps.map(x => x[i]), named = !trip.untraced && !(trip.real && worst.id === 'farm') /* waiting for the truck in field heat is nobody's fault */ && blame.total > 3 && worst.caused > 2.5, hole = trip.gaps?.[worst.id]; // nobody is named for a stretch nobody signed for
  return { at: trip.time[i], eta, plan, upto, stage: stageAt(trip, trip.time[i]), temps, bad: tr.bad, sensorNotes: tr.notes, used, spent: sp, left: range(trip.crop, used), leftAtMandi: range(trip.crop, usedAtMandi), usedAtMandi, forecast: fc.path, risk, score: Math.round(risk * 100), level: risk >= 0.5 ? 'bad' : risk >= 0.2 ? 'watch' : 'good', excursions: ex, early, blame, broken: named && !hole ? worst : null, gap: named && hole ? { ...hole, caused: worst.caused } : null, now, avg: now.reduce((a, b) => a + b, 0) / 4, rhNow: trip.rh[i], need, sell, stall, stallNow: range(trip.crop, used).mid / stall, stallAtMandi: (r => ({ low: r.low / stall, mid: r.mid / stall, high: r.high / stall }))(range(trip.crop, usedAtMandi)) };
}
// 6. What to do now: continue, sell nearer, or cool first. Prices are inputs, not predictions.
export function options(trip, A, o = {}) {
  const C = trip.crop, qty = o.qty ?? 2000, price = o.price ?? C.price, kmCost = o.kmCost ?? 32, hrsLeft = Math.max(0, A.eta - A.at), T = A.avg;
  const run = (steps) => { let t = T, h = A.at, used = A.used; for (const [kind, hrs, tau] of steps) for (let i = 0; i < Math.round(hrs / STEP); i++) { const e = kind === 'now' ? envOf(C, { kind: 'dock' }, trip.start + h, trip.weather) : envOf(C, { kind }, trip.start + h, trip.weather); t += (e.T - t) * (1 - Math.exp(-STEP / (tau || TAU))); used += rate(C, t, e.rh) * STEP; h += STEP; } return used; };
  const mk = (id, used, hours, km, p, cost, note) => { const left = Math.max(0, C.lifeH - used), share = priceShare(left, A.need); return { id, left, stall: left / A.stall, hours, share, gross: qty * p * share, cost: km * kmCost + cost, net: qty * p * share - km * kmCost - cost, risk: riskOf(C, used, A.need), note }; };
  const L = [mk('continue', A.usedAtMandi, hrsLeft, hrsLeft * 38, price, 0)];
  if (hrsLeft > 1.2) {
    L.push(mk('nearer', run([[A.level === 'good' ? 'reefer' : 'now', Math.min(1, hrsLeft)], ['shade', 0.5]]), 1.5, 38, price * (o.nearShare ?? 0.84), 0));
    L.push(mk('cool', run([['precool', 3, 1.2], ['reefer', hrsLeft - 1], ['shade', 1]]), hrsLeft + 3, hrsLeft * 38, price, o.coolCost ?? 1800));
  }
  const best = L.reduce((a, b) => b.net > a.net ? b : a); return { list: L, best, gain: best.net - L[0].net, qty, price };
}
