// Shelf life as a budget of hours. One hour at the crop's best temperature spends one hour.
// Warmer spends faster (Q10 rule). Colder than the chilling point also spends faster. Dry air adds a little.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function rate(crop, T, rh = 92, q10 = crop.q10) {
  let r = Math.pow(q10, (Math.max(T, crop.opt - 4) - crop.opt) / 10);
  if (T < crop.chill) r += 0.35 * (crop.chill - T);
  if (rh != null && rh < crop.rh[0]) r *= 1 + 0.006 * (crop.rh[0] - rh);
  return r;
}
// Hours on the stall cost more than hours in a cold room: this is that exchange rate.
export const stallRate = (crop, weather, q10) => rate(crop, weather.mean, 65, q10);
const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
export const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
export const LIFE_SIGMA = 0.18; // batch-to-batch spread we allow around the table value
// chance that the hours left on arrival are fewer than the hours the trader needs to sell
export function riskOf(crop, usedAtArrival, need, sigma = LIFE_SIGMA) {
  const wanted = usedAtArrival + need;
  return clamp(Phi(Math.log(wanted / crop.lifeH) / sigma), 0.001, 0.999);
}
export function range(crop, used, sigma = LIFE_SIGMA) {
  const f = k => Math.max(0, crop.lifeH * Math.exp(k * 1.2816 * sigma) - used);
  return { low: f(-1), mid: Math.max(0, crop.lifeH - used), high: f(1) };
}
// share of full price a trader pays: full with twice the needed hours in hand, falling as hours run out
export const priceShare = (left, need) => clamp(0.12 + 0.88 * (left / (2 * need)), 0.12, 1);
