// Vercel entry: same handler as server.js
import { handle } from '../api.js';
export default function (req, res) { const u = new URL(req.url, 'http://x'), q = Object.fromEntries(u.searchParams), p = q.__p ? '/api/' + q.__p : u.pathname; delete q.__p; try { let b = req.body; if (typeof b === 'string' && b) b = JSON.parse(b); const r = handle(req.method, p, q, b); res.status(r.status).json(r.body); } catch { res.status(400).json({ error: 'Body must be JSON.' }); } }
