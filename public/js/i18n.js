import { KEYS as D, DRIVER, driverText } from './i18n-data.js';
export { DRIVER, driverText };
export const LANGS = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };
const I = { en: 0, hi: 1, mr: 2 }; let lang = 'en';
try { lang = localStorage.getItem('kadi.lang') || 'en'; } catch {} if (!(lang in I)) lang = 'en';
export const getLang = () => lang;
export function t(k, v = {}) { const e = D[k]; let s = e ? e[I[lang]] || e[0] : k; for (const a in v) s = s.replaceAll(`{${a}}`, v[a]); return s; }
const subs = new Set(); export const onLang = f => subs.add(f);
export function setLang(l) { lang = l in I ? l : 'en'; try { localStorage.setItem('kadi.lang', lang); } catch {} apply(); subs.forEach(f => f(lang)); }
export function apply(root = document) { document.documentElement.lang = lang; root.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); }); root.querySelectorAll('[data-ph]').forEach(n => { n.placeholder = t(n.dataset.ph); }); }
export function langPicker(sel) { for (const k in LANGS) { const o = document.createElement('option'); o.value = k; o.textContent = LANGS[k]; sel.append(o); } sel.value = lang; sel.onchange = () => setLang(sel.value); onLang(l => sel.value = l); }
