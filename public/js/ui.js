import { t, getLang } from './i18n.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(tag, props = {}, ...kids) { const svg = /^(svg|path|g|circle|rect|line|text|polyline|title|clipPath|defs|ellipse)$/.test(tag), n = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag); for (const k in props) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'class') n.setAttribute('class', v); else if (k in n && !svg && k !== 'list' && k !== 'style') n[k] = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...kids.flat().filter(x => x != null && x !== false)); return n; }
export const clock = (trip, h) => { const m = Math.round((trip.start + h) * 60) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const dur = h => { const m = Math.round(h * 60); return m < 60 ? `${m} ${t('u.min')}` : `${m / 60 | 0} ${t('u.h')}${m % 60 ? ` ${m % 60} ${t('u.min')}` : ''}`; };
export const inr = n => '₹' + (Math.round(n / 10) * 10).toLocaleString('en-IN');
export const cropName = c => c.name[getLang()] || c.name.en;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// The chain: six interlocked links, one per holder. A broken link opens up.
export function chain(trip, A, { labels = true, compact = false } = {}) {
  const n = trip.legs.length, W = 1000, w = 208, step = n > 1 ? (W - w) / (n - 1) : 0, H = compact ? 96 : 118, y = 52, s = el('svg', { viewBox: `0 0 ${W} ${H + (labels ? 34 : 0)}`, class: 'chain', role: 'img', 'aria-label': trip.legs.map((l, i) => `${t('s.' + l.id)}: ${Math.round(A.blame.stages[i].share * 100)}%`).join(', ') });
  const link = (i, part) => { const x = i * step, h = 62, r = 31, broke = A.broken?.id === trip.legs[i].id, sh = A.blame.stages[i], state = trip.legs[i].from > A.at + 1e-6 ? 'later' : broke ? 'broke' : sh.share > .15 && sh.caused > 1 ? 'weak' : 'held', g = el('g', { class: `lk ${state} ${A.stage.id === trip.legs[i].id ? 'here' : ''}` });
    const top = y - h / 2, bot = y + h / 2, L = x + r, R = x + w - r;
    if (part === 'back') g.append(el('path', { d: `M${L} ${top}H${R}`, class: 'bar' }), el('path', { d: `M${R} ${top}A${r} ${r} 0 0 1 ${R} ${bot}`, class: 'bar' }));
    else { if (broke) { const m = (L + R) / 2; g.append(el('path', { d: `M${L} ${bot}H${m - 26}`, class: 'bar' }), el('path', { d: `M${R} ${bot}H${m + 22}`, class: 'bar' }), el('path', { d: `M${m - 19} ${bot + 3}l9 13M${m + 1} ${bot + 5}v15M${m + 17} ${bot + 2}l-6 12`, class: 'chip' })); } else g.append(el('path', { d: `M${L} ${bot}H${R}`, class: 'bar' })); g.append(el('path', { d: `M${L} ${bot}A${r} ${r} 0 0 1 ${L} ${top}`, class: 'bar' })); }
    return g; };
  for (let i = 0; i < n; i++) s.append(link(i, 'back')); for (let i = 0; i < n; i++) s.append(link(i, 'front'));
  trip.legs.forEach((l, i) => { const x = i * step + w / 2, b = A.blame.stages[i], later = l.from > A.at + 1e-6; s.append(el('text', { x, y: y + 7, class: 'lkv' + (A.broken?.id === l.id ? ' hot' : '') }, later ? '' : b.caused >= 1 ? `−${b.caused.toFixed(b.caused < 10 ? 1 : 0)}${t('u.h')}` : '✓')); if (labels) s.append(el('text', { x, y: H + 18, class: 'lkl' + (A.stage.id === l.id ? ' on' : '') }, t('s.' + l.id))); });
  return s;
}
const VOICES = () => window.speechSynthesis?.getVoices() || [];
export function speak(text, tag) { const S = window.speechSynthesis; if (!S) return false; const v = VOICES().find(v => v.lang.replace('_', '-') === tag) || VOICES().find(v => v.lang.slice(0, 2) === tag.slice(0, 2)); if (!v && tag.slice(0, 2) !== 'en') return false; S.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = tag; if (v) u.voice = v; u.rate = .95; S.speak(u); return true; }
export function toast(m, act, f) { let n = $('#toast'); if (!n) { n = el('div', { id: 'toast', role: 'status' }); document.body.append(n); } n.replaceChildren(m, act ? el('button', { onclick: () => { n.classList.remove('on'); f(); } }, act) : ''); n.classList.add('on'); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), act ? 7000 : 2800); }
