// Barfi, the ice-box robot. Answers come from the engine for the load on screen, never from guesswork.
import { t, getLang, onLang, DRIVER } from './i18n.js'; import { el, inr, speak } from './ui.js'; import { options } from '../engine/analyse.js';
export function answer(q, ctx) {
  const { batch, trip, A } = ctx, s = q.toLowerCase(), has = (...w) => w.some(x => s.includes(x)), S = A.stallAtMandi, n = Math.round;
  if (has('sensor', 'probe', 'सेंसर', 'सेन्सर')) return t('bf.sens', { n: A.sensorNotes.length });
  if (has('who', 'broke', 'blame', 'fault', 'responsib', 'kisne', 'kaun', 'koni', 'kisk', 'किसने', 'कौन', 'कोणी', 'तोड', 'दोष')) return A.broken ? t('bf.who', { s: t('s.' + A.broken.id), w: A.broken.holder, x: n(A.broken.caused), p: n(A.broken.share * 100) }) : t(trip.untraced ? 'v.unp' : 'bf.who0');
  if (has('do', 'should', 'mandi', 'sell', 'option', 'kya kar', 'karu', 'kay kar', 'क्या कर', 'काय कर', 'बेच', 'विक')) { const o = options(trip, A, { qty: batch.qty }).best; return t('bf.do', { o: t('o.' + o.id, { m: batch.route[2] }), r: inr(o.net) }); }
  if (has('long', 'left', 'hour', 'time', 'life', 'last', 'kitna', 'kiti', 'samay', 'कितना', 'किती', 'समय', 'वेळ', 'घंट', 'तास')) return t('bf.left', { h: n(S.mid), a: n(S.low), b: n(S.high) });
  if (has('temp', 'hot', 'warm', 'cold', 'garam', 'thanda', 'ताप', 'गरम', 'ठंड', 'थंड')) return t('bf.temp', { t: A.avg.toFixed(1), a: trip.crop.safe[0], b: trip.crop.safe[1] });
  if (has('risk', 'safe', 'spoil', 'kharab', 'khatra', 'ख़तर', 'खतर', 'ख़राब', 'खराब', 'धोक')) return t('bf.risk', { n: A.score, h: A.sell });
  return t('bf.no');
}
export const robot = () => { const s = el('svg', { viewBox: '0 0 72 80', class: 'bot', 'aria-hidden': 'true' }); s.innerHTML = `<path d="M36 12V5" stroke="#12211d" stroke-width="2.5"/><circle cx="36" cy="4.5" r="3.5" fill="#c8321a" class="ant"/><rect x="9" y="12" width="54" height="42" rx="11" fill="#fff" stroke="#12211d" stroke-width="2.5"/><rect x="15" y="19" width="42" height="24" rx="8" fill="#12303b"/><g class="eyes"><rect x="24" y="26" width="6" height="10" rx="3" fill="#9be3f2"/><rect x="42" y="26" width="6" height="10" rx="3" fill="#9be3f2"/></g><path d="M20 12q3 7 6 0M46 12q3 9 7 0" fill="#d9f2f8" stroke="#12211d" stroke-width="1.5"/><rect x="17" y="56" width="38" height="18" rx="6" fill="#d9eef3" stroke="#12211d" stroke-width="2.5"/><path d="M30 65h12M36 59v12M31.5 60.5l9 9M40.500 60.500l-9 9" stroke="#1f6c94" stroke-width="2"/><path d="M9 64l-5 6M63 64l5 6" stroke="#12211d" stroke-width="3" stroke-linecap="round"/>`; return s; };
export function mount(getCtx, { voice = true } = {}) {
  let spoke = false; const log = el('div', { class: 'bf-log', 'aria-live': 'polite' }), inp = el('input', { type: 'text', 'data-ph': 'bf.ph', placeholder: t('bf.ph'), 'aria-label': t('bf.ph') }), chips = el('div', { class: 'bf-chips' });
  const say = (m, me) => { const n = el('p', { class: me ? 'me' : '' }, m); log.append(n); log.scrollTop = log.scrollHeight; };
  const ask = q => { if (!q.trim()) return; say(q, true); const a = answer(q, getCtx()); setTimeout(() => { say(a); if (spoke) speak(a, DRIVER[getLang()][1]); spoke = false; }, 220); inp.value = ''; };
  const drawChips = () => chips.replaceChildren(...['bf.q1', 'bf.q2', 'bf.q3'].map(k => el('button', { type: 'button', onclick: () => ask(t(k)) }, t(k))));
  const form = el('form', { onsubmit: e => { e.preventDefault(); ask(inp.value); } }, inp); const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR && voice) { const mic = el('button', { type: 'button', class: 'mic', 'aria-label': 'Speak', onclick: () => { const r = new SR; r.lang = DRIVER[getLang()][1]; mic.classList.add('on'); r.onresult = e => { spoke = true; ask(e.results[0][0].transcript); }; r.onend = r.onerror = () => mic.classList.remove('on'); try { r.start(); } catch { mic.classList.remove('on'); } } }); mic.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'; form.append(mic); }
  form.append(el('button', { type: 'submit', class: 'send', 'aria-label': 'Send' }, '→'));
  const panel = el('section', { class: 'bf-panel', hidden: true, 'aria-label': 'Barfi' }, el('header', {}, robot(), el('b', {}, 'Barfi'), el('button', { type: 'button', class: 'x', 'aria-label': 'Close', onclick: () => toggle(false) }, '×')), log, chips, form);
  const btn = el('button', { type: 'button', class: 'bf-btn', 'aria-label': 'Ask Barfi', 'aria-expanded': 'false', onclick: () => toggle(panel.hidden) }, robot());
  const toggle = o => { panel.hidden = !o; btn.setAttribute('aria-expanded', o); if (o) { if (!log.children.length) say(t('bf.hi', { id: getCtx().batch.id })); inp.focus({ preventScroll: true }); } else btn.focus({ preventScroll: true }); };
  drawChips(); onLang(() => { drawChips(); inp.placeholder = t('bf.ph'); log.replaceChildren(); if (!panel.hidden) say(t('bf.hi', { id: getCtx().batch.id })); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) toggle(false); });
  addEventListener('pointermove', e => { const b = btn.getBoundingClientRect(), x = Math.max(-3, Math.min(3, (e.clientX - b.left - 30) / 90)), y = Math.max(-2, Math.min(2, (e.clientY - b.top - 30) / 120)); btn.style.setProperty('--ex', x + 'px'); btn.style.setProperty('--ey', y + 'px'); }, { passive: true });
  document.body.append(panel, btn); return { open: () => toggle(true) };
}
