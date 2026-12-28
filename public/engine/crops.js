// Storage temperature, humidity and life: FAO "Prevention of post-harvest food losses" manual, Table 5
// https://www.fao.org/4/y4893e/y4893e06.htm
// sell = hours the fruit must still last on a stall, at mandi temperature.
// q10, chill, sell and price are OUR working assumptions. Change them here and every screen follows.
export const SOURCE = { name: 'FAO, Table 5 (y4893e)', url: 'https://www.fao.org/4/y4893e/y4893e06.htm' };
const c = (id, name, hi, mr, t, rh, days, q10, chill, sell, price) => ({ id, name: { en: name, hi, mr }, t, rh, days, opt: (t[0] + t[1]) / 2, safe: [t[0] - 2, t[1] + 2], lifeH: (days[0] + days[1]) / 2 * 24, q10, chill, sell, price });
export const CROPS = {
  tomato: c('tomato', 'Tomato', 'टमाटर', 'टोमॅटो', [8, 10], [90, 95], [8, 10], 2.2, 6, 40, 24),
  grape: c('grape', 'Grapes', 'अंगूर', 'द्राक्षे', [-0.5, 0], [90, 95], [14, 56], 2.6, -2, 40, 70),
  mango: c('mango', 'Mango', 'आम', 'आंबा', [13, 13], [90, 95], [14, 21], 2.3, 10, 84, 90),
  banana: c('banana', 'Banana', 'केला', 'केळी', [13, 15], [90, 95], [7, 28], 2.2, 12, 96, 22),
  okra: c('okra', 'Okra', 'भिंडी', 'भेंडी', [7, 10], [90, 95], [7, 10], 2.4, 5, 26, 38),
  capsicum: c('capsicum', 'Capsicum', 'शिमला मिर्च', 'ढोबळी मिरची', [7, 13], [90, 95], [14, 21], 2.3, 5, 64, 42),
  spinach: c('spinach', 'Spinach', 'पालक', 'पालक', [0, 0], [95, 100], [10, 14], 2.7, -1, 12, 18),
  strawberry: c('strawberry', 'Strawberry', 'स्ट्रॉबेरी', 'स्ट्रॉबेरी', [0, 0.5], [90, 95], [5, 7], 2.7, -1, 6, 180),
  guava: c('guava', 'Guava', 'अमरूद', 'पेरू', [5, 10], [90, 90], [14, 21], 2.4, 4, 48, 36),
};
