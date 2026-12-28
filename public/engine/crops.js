// Storage temperature, humidity and life: FAO "Prevention of post-harvest food losses" manual, Table 5
// https://www.fao.org/4/y4893e/y4893e06.htm
// sell = hours the fruit must still last on a stall, at mandi temperature.
// q10, chill, sell and price are OUR working assumptions. Change them here and every screen follows.
export const SOURCE = { name: 'FAO, Table 5 (y4893e)', url: 'https://www.fao.org/4/y4893e/y4893e06.htm' };
const c = (id, name, hi, mr, t, rh, days, q10, chill, sell, price) => ({ id, name: { en: name, hi, mr }, t, rh, days, opt: (t[0] + t[1]) / 2, safe: [t[0] - 2, t[1] + 2], lifeH: (days[0] + days[1]) / 2 * 24, q10, chill, sell, price });
// The first nine are the ones the benchmark runs on, so its published numbers stay comparable.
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
export const CORE = Object.keys(CROPS);
// Hours a trader needs, when we have no better figure: half of what the crop lasts at 27 °C, between 6 hours and 5 days
export const autoSell = (opt, q10, lifeH) => Math.round(Math.min(120, Math.max(6, lifeH / Math.pow(q10, (27 - opt) / 10) * .5)));
const more = (id, name, hi, mr, t, rh, days, q10, chill, price) => { CROPS[id] = c(id, name, hi, mr, t, rh, days, q10, chill, autoSell((t[0] + t[1]) / 2, q10, (days[0] + days[1]) * 12), price); };
more('onion', 'Onion (dry)', 'प्याज़', 'कांदा', [0, 0], [65, 70], [30, 240], 2, -2, 22);
more('potato', 'Potato', 'आलू', 'बटाटा', [4.5, 13], [90, 95], [150, 300], 2, 2, 18);
more('brinjal', 'Brinjal', 'बैंगन', 'वांगी', [8, 12], [90, 95], [7, 7], 2.3, 7, 28);
more('cabbage', 'Cabbage', 'पत्ता गोभी', 'कोबी', [0, 0], [98, 100], [150, 180], 2.4, -1, 14);
more('cauliflower', 'Cauliflower', 'फूलगोभी', 'फुलकोबी', [0, 0], [95, 98], [21, 28], 2.5, -1, 24);
more('carrot', 'Carrot (with leaves)', 'गाजर (पत्तों के साथ)', 'गाजर (पानांसह)', [0, 0], [95, 100], [14, 14], 2.4, -1, 30);
more('cucumber', 'Cucumber', 'खीरा', 'काकडी', [10, 13], [95, 95], [10, 14], 2.3, 8, 20);
more('beans', 'Green beans', 'फ्रेंच बीन्स', 'घेवडा', [4, 7], [95, 95], [7, 10], 2.5, 3, 55);
more('peas', 'Green peas', 'मटर', 'मटार', [0, 0], [95, 98], [7, 14], 2.7, -1, 60);
more('corn', 'Sweet corn', 'स्वीट कॉर्न', 'स्वीट कॉर्न', [0, 1.5], [95, 98], [5, 8], 2.7, -1, 25);
more('mushroom', 'Mushroom', 'मशरूम', 'मशरूम', [0, 1.5], [95, 95], [5, 7], 2.7, -1, 160);
more('lettuce', 'Lettuce', 'लेट्यूस', 'लेट्यूस', [0, 2], [98, 100], [14, 21], 2.6, -1, 80);
more('springonion', 'Spring onion', 'हरा प्याज़', 'कांद्याची पात', [0, 0], [95, 100], [21, 28], 2.6, -1, 30);
more('radish', 'Radish', 'मूली', 'मुळा', [0, 0], [95, 100], [21, 28], 2.4, -1, 16);
more('garlic', 'Garlic', 'लहसुन', 'लसूण', [0, 0], [65, 70], [180, 210], 2, -2, 110);
more('ginger', 'Ginger', 'अदरक', 'आले', [13, 13], [65, 65], [180, 180], 2, 11, 70);
more('pumpkin', 'Pumpkin', 'कद्दू', 'भोपळा', [10, 15], [50, 70], [60, 160], 2, 9, 16);
more('sweetpotato', 'Sweet potato', 'शकरकंद', 'रताळे', [13, 15], [85, 90], [120, 210], 2, 11, 26);
more('apple', 'Apple', 'सेब', 'सफरचंद', [-1, 4], [90, 95], [30, 180], 2.3, -2, 110);
more('orange', 'Orange', 'संतरा', 'संत्रे', [0, 9], [85, 90], [56, 84], 2.2, -1, 45);
more('lemon', 'Lemon', 'पीला नींबू', 'पिवळे लिंबू', [10, 13], [85, 90], [30, 180], 2.1, 8, 60);
more('lime', 'Lime', 'नींबू', 'लिंबू', [9, 10], [85, 90], [42, 56], 2.2, 7, 60);
more('pomegranate', 'Pomegranate', 'अनार', 'डाळिंब', [5, 5], [90, 95], [60, 90], 2.2, 4, 120);
more('papaya', 'Papaya', 'पपीता', 'पपई', [7, 13], [85, 90], [7, 21], 2.3, 6, 24);
more('pineapple', 'Pineapple', 'अनानास', 'अननस', [7, 13], [85, 90], [14, 28], 2.2, 6, 35);
more('watermelon', 'Watermelon', 'तरबूज़', 'कलिंगड', [10, 15], [90, 90], [14, 21], 2.1, 9, 12);
more('sapota', 'Sapota (chikoo)', 'चीकू', 'चिकू', [15, 20], [85, 90], [14, 21], 2.2, 12, 40);
more('custardapple', 'Custard apple', 'सीताफल', 'सीताफळ', [5, 7], [85, 90], [28, 42], 2.6, 4, 60);
more('jackfruit', 'Jackfruit', 'कटहल', 'फणस', [13, 13], [85, 90], [14, 42], 2.3, 11, 30);
more('litchi', 'Litchi', 'लीची', 'लिची', [1, 2], [90, 95], [21, 35], 2.5, 0, 110);
more('fig', 'Fig', 'अंजीर', 'अंजीर', [-0.5, 0], [85, 90], [7, 10], 2.7, -1.5, 140);
more('pear', 'Pear', 'नाशपाती', 'पेअर', [-1.5, 0.5], [90, 95], [60, 210], 2.4, -2, 90);
more('peach', 'Peach', 'आड़ू', 'पीच', [-0.5, 0], [90, 95], [14, 28], 2.5, -1.5, 90);
more('plum', 'Plum', 'आलूबुखारा', 'प्लम', [-0.5, 0], [90, 95], [14, 35], 2.4, -1.5, 100);
more('coconut', 'Coconut', 'नारियल', 'नारळ', [0, 1.5], [80, 85], [30, 60], 2, -1, 35);
more('avocado', 'Avocado', 'एवोकाडो', 'अ‍ॅव्होकॅडो', [3, 13], [85, 90], [14, 56], 2.4, 2, 220);
// A crop the user describes: name, best temperature, days it keeps there, and optionally hours to sell and price
export function customCrop({ name, best, days, sell, price, id }) {
  const n = String(name || '').trim().slice(0, 40), T = Number(best), D = Number(days); if (!n || !(T >= -5 && T <= 30) || !(D > 0 && D <= 400) || best === '' || days === '') return null;
  const k = id || 'my-' + (n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'crop') + '-' + Math.round(T * 10) + '-' + Math.round(D * 10), L = D * 24, x = c(k, n, n, n, [T, T], [85, 95], [D, D], 2.4, T - 3, +sell > 0 ? Math.min(2000, +sell) : autoSell(T, 2.4, L), +price > 0 ? Math.min(9999, +price) : 30);
  x.custom = { name: n, best: T, days: D, sell: +sell || '', price: x.price, id: k }; return x;
}
export function addCrop(o) { const x = customCrop(o); if (x) CROPS[x.id] = x; return x; }
