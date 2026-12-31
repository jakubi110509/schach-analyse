/* Eröffnungstrainer, Logik: Lektionen (lessons.js) und Variantensammlung (openings.js) aufbereiten, Züge in Worte fassen */
var Book = (() => {
const Chess = ChessLib.Chess, key = f => f.split(' ').slice(0, 4).join(' '), plain = s => s.replace(/[+#]/g, '');
const L = [], NOTE = new Map();
function replay(san) { const c = new Chess(), fens = [c.fen()], mv = []; for (const s of san) { mv.push(c.move(s)); fens.push(c.fen()); } return { fens, mv }; }
for (const b of LESSONS.trim().split(/\n(?=# )/)) {
  const R = b.split('\n'), [id, name, side, fams, style, sharp, theory] = R[0].slice(2).split('|').map(s => s.trim()), o = { id, name, side, fams: fams.split(';').map(s => s.trim()), style, sharp: +sharp, theory: +theory, plans: [], lines: [] };
  for (const r of R.slice(1)) {
    const k = r[0], t = r.slice(2);
    if (k === 'I') o.idea = t; else if (k === 'S') o.how = t; else if (k === 'X') o.trap = t;
    else if (k === 'L') { const i = t.indexOf('|'); o.lines.push({ id: id + '/' + t.slice(0, i).trim(), les: o, name: t.slice(0, i).trim(), raw: t.slice(i + 1), san: t.slice(i + 1).replace(/\{[^}]*\}/g, ' ').trim().split(/\s+/) }); }
    else { const [x, a] = t.split('@'); o.plans.push({ side: k.toLowerCase(), text: x.trim(), arrows: a.trim().split(' ').map(q => [q.slice(0, 2), q.slice(2)]) }); }
  }
  L.push(o);
}
/* Erklärungen gehören zur Stellung, nicht zur Variante: So gelten sie auch in allen anderen Zugfolgen */
let noted = false;
function notes() { if (noted) return; noted = true; for (const o of L) for (const l of o.lines) { const c = new Chess(); let k; for (const t of l.raw.match(/\{[^}]*\}|\S+/g)) if (t[0] === '{') NOTE.set(k, t.slice(1, -1)); else { c.move(t); k = key(c.fen()); } } }
const pick = name => { let b = 0, r = null; for (const o of L) for (const f of o.fams) if (name.startsWith(f) && f.length > b) { b = f.length; r = o; } return r; };
const LIB = OPENINGS.trim().split('\n').map(x => { const [name, mv] = x.split('\t'); return { id: 'v/' + mv, name, mv, get san() { return mv.split(' '); }, get les() { return pick(name); } }; });
const byId = id => { if (id.startsWith('v/')) return LIB.find(x => x.id === id); for (const o of L) for (const l of o.lines) if (l.id === id) return l; return null; };

const ACC = { p: 'den Bauern', n: 'den Springer', b: 'den Läufer', r: 'den Turm', q: 'die Dame', k: 'den König' }, VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 }, MID = ['d4', 'e4', 'd5', 'e5'];
const sq = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8 ? 'abcdefgh'[f] + (r + 1) : null;
/* Einfache, nachprüfbare Aussagen über einen Zug, wenn es keinen eigenen Kommentar gibt */
function auto(fen, m, prev) {
  const c = new Chess(fen); c.move(m.san); const o = m.color === 'w' ? 'b' : 'w', T = [], t = m.to, p = m.promotion || m.piece, dbl = c.isCheck();
  if (c.isCheckmate()) return 'Schachmatt.';
  if (/O-O/.test(m.san)) return m.san.startsWith('O-O-O') ? 'Lange Rochade: Der Turm steht sofort auf der d-Linie.' : 'Rochade: Der König steht sicherer und der Turm kommt ins Spiel.';
  if (m.captured) T.push(prev && prev.captured && prev.to === t ? `Schlägt auf ${t} zurück.` : `Schlägt ${ACC[m.captured]} auf ${t}.`);
  if (dbl) T.push('Gibt Schach.');
  const hit = [], f0 = t.charCodeAt(0) - 97, r0 = t[1] - 1;
  for (let i = 0; i < 64; i++) { const s = sq(i & 7, i >> 3), q = c.get(s); if (q && q.color === o && q.type !== 'k' && c.attackers(s, m.color).includes(t) && (VAL[q.type] > VAL[p] || !c.attackers(s, o).length)) hit.push([VAL[q.type], `${ACC[q.type]} auf ${s}`]); }
  if (hit.length) T.push(`Greift ${hit.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]).join(' und ')} an.`);
  if ('brq'.includes(p)) for (const [x, y] of [...(p !== 'r' ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : []), ...(p !== 'b' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [])]) {
    let a = null; for (let i = 1; i < 8; i++) { const s = sq(f0 + x * i, r0 + y * i); if (!s) break; const q = c.get(s); if (!q) continue; if (q.color !== o) break; if (!a) { if (q.type === 'k') break; a = [q, s]; } else { if (q.type === 'k' || q.type === 'q' && VAL[p] < 9 && a[0].type !== 'p') T.push(`Fesselt ${ACC[a[0].type]} auf ${a[1]}.`); break; } }
  }
  if (T.length < 2 && !m.captured) {
    if (p === 'p') {
      const mid = MID.includes(t), g = [-1, 1].map(d => sq(f0 + d, r0 + (m.color === 'w' ? 1 : -1))).filter(s => MID.includes(s));
      if (mid) T.push('Nimmt sich Raum im Zentrum.'); else if (/[bg][36]/.test(t) && t[1] === (m.color === 'w' ? '3' : '6')) T.push(`Macht ${t[0]}${m.color === 'w' ? 2 : 7} für den Läufer frei.`); else if (g.length) T.push(`Kontrolliert ${g.join(' und ')}.`); else if (/[ah]/.test(t[0])) T.push('Nimmt dem Gegner ein Feld am Rand oder schafft Luft.');
      if (!T.length && !mid) T.push(/[a-c]/.test(t[0]) ? 'Gewinnt Raum am Damenflügel.' : /[f-h]/.test(t[0]) ? 'Rückt am Königsflügel vor.' : 'Rückt in der Mitte vor.');
      const own = [-1, 1].map(d => sq(f0 + d, r0 + (m.color === 'w' ? 1 : -1))).filter(s => s && c.get(s) && c.get(s).color === m.color && c.get(s).type === 'p'); if (own.length) T.push(`Stützt den Bauern auf ${own[0]}.`);
    } else if ('nb'.includes(p) && m.from[1] === (m.color === 'w' ? '1' : '8')) { const g = MID.filter(s => c.attackers(s, m.color).includes(t)); T.push(`Entwickelt ${ACC[p]}${g.length ? ` und kontrolliert ${g.join(' und ')}` : ''}.`); }
    else if (p === 'k') T.push('Der König zieht und verliert dabei das Rochaderecht oder sucht ein besseres Feld.');
    else if (!T.length) T.push(`Stellt ${ACC[p]} auf ein neues Feld.`);
  }
  return T.slice(0, 2).join(' ');
}
const note = (fens, mv, i) => { notes(); return NOTE.get(key(fens[i + 1])) || auto(fens[i], mv[i], mv[i - 1]); };

/* Wiederholung in wachsenden Abständen */
const DAYS = [1, 1, 3, 7, 14, 30, 60];
const next = (old, clean, now) => { const b = clean ? Math.min(6, (old ? old.b : 0) + 1) : 0; return { b, t: now + DAYS[b] * 864e5 }; };
const own = fen => { notes(); return NOTE.get(key(fen)) || null; };
return { own, L, LIB, pick, byId, replay, note, auto, next, plain, key };
})();
if (typeof module !== 'undefined') module.exports = Book;
