/* Schachlogik ohne Oberfläche: PGN lesen, Züge bewerten, Taktiken erkennen, Reports rechnen.
   Läuft im Browser (window.Core) und in Node (module.exports). */
(function (root) {
'use strict';
const ChessCls = () => root.ChessLib ? root.ChessLib.Chess : require('./chess.js').Chess;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;

/* ---------- PGN ---------- */
const CLASSES = { bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapid', daily: 'Täglich' };
function timeClass(tc) {
  if (!tc || tc === '-') return 'rapid';
  if (tc.includes('/')) return 'daily';
  const [b, i] = tc.split('+').map(Number), t = b + 40 * (i || 0);
  return t < 180 ? 'bullet' : t < 600 ? 'blitz' : 'rapid';
}
function parseGame(pgn, extra) {
  const h = {};
  for (const m of pgn.matchAll(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm)) h[m[1]] = m[2];
  if (!h.White || !h.Black || h.SetUp === '1' || h.FEN || (h.Variant && !/^(standard|chess)$/i.test(h.Variant))) return null;
  let body = pgn.replace(/^\s*\[\w+\s+"(?:[^"\\]|\\.)*"\]\s*$/gm, '');
  while (/\([^()]*\)/.test(body.replace(/\{[^}]*\}/g, ''))) {
    const nb = body.replace(/\{[^}]*\}|\([^(){}]*\)/g, m => m[0] === '{' ? m : ' ');
    if (nb === body) break; body = nb;
  }
  const san = [], clk = [];
  for (const m of body.matchAll(/\{([^}]*)\}|([KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h](?:x[a-h])?[1-8](?:=?[QRBN])?|O-O(?:-O)?)/g)) {
    if (m[2]) { san.push(m[2]); clk.push(null); }
    else {
      const c = /%clk\s+(\d+):(\d+):([\d.]+)/.exec(m[1]);
      if (c && san.length) clk[san.length - 1] = +c[1] * 3600 + +c[2] * 60 + +c[3];
    }
  }
  if (san.length < 2) return null;
  const tc = h.TimeControl || '', term = h.Termination || '';
  let end = extra && extra.end_time;
  if (!end) {
    const d = (h.EndDate || h.UTCDate || h.Date || '').split('.').map(Number), t = (h.EndTime || h.UTCTime || '0:0:0').split(':').map(x => parseInt(x) || 0);
    end = d[0] ? Date.UTC(d[0], (d[1] || 1) - 1, d[2] || 1, ...t) / 1000 : 0;
  }
  const res = h.Result === '1-0' ? 1 : h.Result === '0-1' ? 0 : 0.5;
  const how = /on time|time forfeit|Zeit/i.test(term) ? 'time' : /checkmate|schachmatt/i.test(term) ? 'mate' : /resign|aufg/i.test(term) ? 'resign' : /abandon/i.test(term) ? 'abandon' : res === .5 ? 'draw' : 'other';
  const id = (h.Link || (extra && extra.url) || [h.White, h.Black, end, san.slice(0, 20).join('')].join('|'));
  return {
    id, url: /^https:\/\/(www\.)?chess\.com\//.test(id) ? id : null, white: h.White, black: h.Black, we: +h.WhiteElo || null, be: +h.BlackElo || null,
    res, how, end, tc, cls: (extra && extra.time_class) || timeClass(tc), san, clk: clk.some(x => x != null) ? clk : null,
    acc: extra && extra.accuracies ? [extra.accuracies.white, extra.accuracies.black] : null, rated: extra ? extra.rated !== false : true
  };
}
function parseMany(text) {
  const out = []; let j = null;
  try { j = JSON.parse(text); } catch (e) {}
  if (j) {
    const list = Array.isArray(j) ? j : j.games || [];
    for (const g of list) if (g && g.pgn && (!g.rules || g.rules === 'chess')) { const p = parseGame(g.pgn, g); if (p) out.push(p); }
    return out;
  }
  for (const part of text.replace(/\r/g, '').split(/\n(?=\[Event\s)/)) if (part.trim()) { const p = parseGame(part); if (p) out.push(p); }
  return out;
}
/* Sicht des Spielers */
function mine(g, me) {
  const w = g.white.toLowerCase() === me.toLowerCase();
  if (!w && g.black.toLowerCase() !== me.toLowerCase()) return null;
  return { w, score: w ? g.res : 1 - g.res, elo: w ? g.we : g.be, opp: w ? g.black : g.white, oppElo: w ? g.be : g.we };
}

/* ---------- Eröffnungen ---------- */
const FAM = { 'Sicilian Defense': 'Sizilianisch', 'French Defense': 'Französisch', 'Caro-Kann Defense': 'Caro-Kann', 'Italian Game': 'Italienisch', 'Ruy Lopez': 'Spanisch', 'Scotch Game': 'Schottisch', 'Queen\'s Gambit Declined': 'Abgelehntes Damengambit', 'Queen\'s Gambit Accepted': 'Angenommenes Damengambit', 'Queen\'s Gambit': 'Damengambit', 'Slav Defense': 'Slawisch', 'Semi-Slav Defense': 'Halbslawisch', 'English Opening': 'Englisch', 'King\'s Indian Defense': 'Königsindisch', 'King\'s Indian Attack': 'Königsindischer Angriff', 'Queen\'s Indian Defense': 'Damenindisch', 'Nimzo-Indian Defense': 'Nimzoindisch', 'Grünfeld Defense': 'Grünfeld-Indisch', 'Scandinavian Defense': 'Skandinavisch', 'Pirc Defense': 'Pirc', 'Modern Defense': 'Moderne Verteidigung', 'Alekhine Defense': 'Aljechin', 'Russian Game': 'Russisch', 'Petrov\'s Defense': 'Russisch', 'Philidor Defense': 'Philidor', 'Vienna Game': 'Wiener Partie', 'Four Knights Game': 'Vierspringerspiel', 'Three Knights Opening': 'Dreispringerspiel', 'King\'s Gambit': 'Königsgambit', 'King\'s Gambit Accepted': 'Angenommenes Königsgambit', 'King\'s Gambit Declined': 'Abgelehntes Königsgambit', 'Bishop\'s Opening': 'Läuferspiel', 'Center Game': 'Mittelgambit', 'Danish Gambit': 'Dänisches Gambit', 'Dutch Defense': 'Holländisch', 'Benoni Defense': 'Benoni', 'Benko Gambit': 'Wolga-Gambit', 'Budapest Defense': 'Budapester Gambit', 'Catalan Opening': 'Katalanisch', 'Bird Opening': 'Bird-Eröffnung', 'Zukertort Opening': 'Zukertort-Eröffnung', 'London System': 'Londoner System', 'Queen\'s Pawn Game': 'Damenbauernspiel', 'King\'s Pawn Game': 'Königsbauernspiel', 'King\'s Knight Opening': 'Königsspringerspiel', 'Indian Defense': 'Indisch', 'Nimzowitsch Defense': 'Nimzowitsch-Verteidigung', 'Nimzo-Larsen Attack': 'Larsen-Eröffnung', 'Ponziani Opening': 'Ponziani', 'Owen Defense': 'Owen-Verteidigung', 'Horwitz Defense': 'Horwitz-Verteidigung', 'Englund Gambit': 'Englund-Gambit', 'Old Indian Defense': 'Altindisch', 'Bogo-Indian Defense': 'Bogoindisch', 'Trompowsky Attack': 'Trompowsky', 'Blackmar-Diemer Gambit': 'Blackmar-Diemer-Gambit', 'Rapport-Jobava System': 'Jobava-System' };
let BOOK = null, LINES = null, POS = new Set(), CLUB = new Set();
/* Eröffnungsbuch nach Stellungen (book.js): je Stellung 40 Bit Prüfsumme aus Figuren, Zugrecht und Rochaderechten. So zählt auch eine andere Zugreihenfolge als Theorie. */
function pkey(fen) { const t = fen.split(' ', 3).join(' '); let a = 2166136261, b = 5381; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } a ^= a >>> 15; b ^= b >>> 13; return (a >>> 0) * 256 + (b & 255); }
const inPos = fen => { const k = pkey(fen); return POS.has(k) ? 2 : CLUB.has(k) ? 1 : 0; }; /* 2 = benannt oder von Titelträgern gespielt, 1 = unter Vereinsspielern üblich */
function loadBook(tsv, pos) {
  (pos || []).forEach((p, t) => { const d = typeof atob === 'function' ? atob(p) : Buffer.from(p, 'base64').toString('latin1'); for (let i = 0; i < d.length; i += 5) { let n = 0; for (let j = 0; j < 5; j++) n = n * 256 + d.charCodeAt(i + j); (t ? CLUB : POS).add(n); } });
  BOOK = new Set(); LINES = new Map();
  for (const l of tsv.split('\n')) {
    const [name, mv] = l.split('\t'); if (!mv) continue;
    LINES.set(mv, name); let p = -1;
    while ((p = mv.indexOf(' ', p + 1)) > 0) BOOK.add(mv.slice(0, p));
    BOOK.add(mv);
  }
}
function opening(g) {
  if (g.op) return g.op;
  let s = '', name = 'Unbekannt', book = 0;
  for (let i = 0; i < Math.min(g.san.length, 40); i++) {
    s += (i ? ' ' : '') + g.san[i];
    if (!BOOK.has(s)) break;
    book = i + 1; if (LINES.has(s)) name = LINES.get(s);
  }
  const k = name.indexOf(':'), fam = k > 0 ? name.slice(0, k) : name;
  return g.op = { name, book, fam: FAM[fam] || fam, vari: k > 0 ? name.slice(k + 1).trim() : '' };
}

/* ---------- Brett ---------- */
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const sq = s => (s.charCodeAt(1) - 49) * 8 + s.charCodeAt(0) - 97, nm = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1);
function board(fen) {
  const b = Array(64).fill(null); let r = 7, f = 0;
  for (const c of fen.split(' ')[0]) {
    if (c === '/') { r--; f = 0; } else if (c < '9') f += +c;
    else { const t = c.toLowerCase(); b[r * 8 + f++] = { t, c: c === t ? 'b' : 'w' }; }
  }
  return b;
}
const other = c => c === 'w' ? 'b' : 'w';
const DI = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]], n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] };
DI.q = DI.k = DI.b.concat(DI.r);
const slides = t => t === 'b' || t === 'r' || t === 'q';
function reach(b, i) { /* angegriffene Felder der Figur auf i */
  const p = b[i], out = []; if (!p) return out;
  const r = i >> 3, f = i & 7;
  if (p.t === 'p') { const d = p.c === 'w' ? 1 : -1; for (const x of [-1, 1]) if (r + d >= 0 && r + d < 8 && f + x >= 0 && f + x < 8) out.push((r + d) * 8 + f + x); return out; }
  for (const [dr, df] of DI[p.t]) {
    let y = r + dr, x = f + df;
    while (y >= 0 && y < 8 && x >= 0 && x < 8) { out.push(y * 8 + x); if (!slides(p.t) || b[y * 8 + x]) break; y += dr; x += df; }
  }
  return out;
}
function attackers(b, s, c) { const o = []; for (let i = 0; i < 64; i++) if (b[i] && b[i].c === c && i !== s && reach(b, i).includes(s)) o.push(i); return o; }
function see(b, s, c) { /* Materialgewinn für c beim Schlagen auf s */
  const a = attackers(b, s, c); if (!a.length || !b[s]) return 0;
  a.sort((x, y) => VAL[b[x].t] - VAL[b[y].t]);
  const n = b.slice(), i = a[0]; n[s] = b[i]; n[i] = null;
  if (b[i].t === 'k' && attackers(n, s, other(c)).length) return 0;
  return Math.max(0, VAL[b[s].t] - see(n, s, other(c)));
}
function material(b, c) { let m = 0; for (const p of b) if (p && p.t !== 'k') m += p.c === c ? VAL[p.t] : -VAL[p.t]; return m; }
const kingOf = (b, c) => b.findIndex(p => p && p.t === 'k' && p.c === c);

/* ---------- Taktikmotive ---------- */
const MOTIF = {
  hanging: ['Hängendes Material', 'Prüfe vor jedem Zug, welche Figuren auf beiden Seiten ungedeckt stehen.'],
  fork: ['Gabel', 'Achte auf Felder, von denen eine Figur zwei Ziele zugleich angreift, vor allem beim Springer.'],
  pin: ['Fesselung', 'Schau auf Linien und Diagonalen: Steht hinter einer Figur etwas Wertvolleres?'],
  skewer: ['Spieß', 'Stelle König und Dame nicht ungeschützt auf eine Linie mit einer anderen Figur.'],
  discovered: ['Abzugsangriff', 'Frage dich, welche Linie sich öffnet, wenn eine Figur wegzieht.'],
  double: ['Doppelschach', 'Ein Doppelschach zwingt den König zum Ziehen. Suche danach, wenn Figuren auf einer Linie stehen.'],
  remove: ['Verteidiger beseitigen', 'Finde heraus, welche Figur die wichtigste Deckung übernimmt, und ob sie geschlagen werden kann.'],
  deflect: ['Ablenkung und Hinlenkung', 'Überlege, ob eine Figur zwei Aufgaben hat. Dann lässt sie sich weglocken.'],
  trapped: ['Gefangene Figur', 'Prüfe, ob deine Figuren noch sichere Rückzugsfelder haben.'],
  promo: ['Umwandlung', 'Rechne Freibauern bis zum Umwandlungsfeld durch.'],
  combo: ['Andere Kombination', 'Rechne erzwungene Züge zuerst: Schachs, Schlagzüge, Drohungen.']
};
const MATE = {
  back: ['Grundreihenmatt', 'Gib deinem König rechtzeitig ein Luftloch.'],
  smother: ['Ersticktes Matt', 'Ein eingemauerter König ist für Springer anfällig.'],
  kiss: ['Gestütztes Damenmatt', 'Achte auf die Dame, die gedeckt direkt neben den König zieht.'],
  scholar: ['Schäfermatt', 'Decke f7 beziehungsweise f2 früh, wenn Dame und Läufer darauf zielen.'],
  ladder: ['Treppenmatt', 'Zwei Schwerfiguren auf benachbarten Reihen schneiden den König ab.'],
  arab: ['Arabisches Matt', 'Turm und Springer arbeiten am Brettrand besonders gut zusammen.'],
  knight: ['Springermatt', 'Zähle bei jedem Springerzug die Fluchtfelder des Königs.'],
  pawn: ['Bauernmatt', 'Auch Bauern neben dem König nehmen ihm Felder.'],
  bishop: ['Läufermatt', 'Lange Diagonalen zum König im Blick behalten.'],
  rook: ['Turmmatt', 'Ein König am Rand ist für Türme leicht zu erwischen.'],
  queen: ['Damenmatt', 'Prüfe jedes Damenschach darauf, ob der König noch Felder hat.'],
  attack: ['Längerer Mattangriff', 'Bei offenem König zuerst alle Schachgebote durchrechnen.']
};
const info = t => (t.mate ? MATE : MOTIF)[t.m];
function mateType(b, loser) {
  const k = kingOf(b, loser), c = other(loser), at = attackers(b, k, c); if (!at.length) return 'attack';
  const a = at[0], t = b[a].t, kr = k >> 3, kf = k & 7, ar = a >> 3, af = a & 7;
  const near = reach(b, k), adj = near.includes(a), home = loser === 'w' ? 0 : 7, own = near.filter(s => b[s] && b[s].c === loser);
  if (t === 'n') return own.length === near.length ? 'smother' : 'knight';
  if (t === 'p') return 'pawn';
  if (t === 'b') return 'bishop';
  if (t === 'q' && adj) {
    const sup = attackers(b, a, c).map(i => b[i].t);
    return sup.includes('b') && ar === (loser === 'w' ? 1 : 6) && af === 5 && kf === 4 && kr === home ? 'scholar' : 'kiss';
  }
  if (t === 'r' && adj && attackers(b, a, c).some(i => b[i].t === 'n')) return 'arab';
  if (kr === home && ar === home) {
    const f = home ? -1 : 1, front = [-1, 0, 1].filter(d => kf + d >= 0 && kf + d < 8).map(d => (home + f) * 8 + kf + d);
    if (front.filter(s => b[s] && b[s].c === loser).length >= 2) return 'back';
  }
  if (ar === kr || af === kf) {
    const row = ar === kr;
    if (b.some((p, i) => p && i !== a && p.c === c && (p.t === 'r' || p.t === 'q') && Math.abs(row ? (i >> 3) - kr : (i & 7) - kf) === 1 && (row ? kr === 0 || kr === 7 : kf === 0 || kf === 7))) return 'ladder';
  }
  return t === 'r' ? 'rook' : 'queen';
}
function motifOf(steps, k) { /* steps[k] = {b0,b1,mv,from,to}, Seite am Zug spielt steps[k] */
  const { b0, b1, from, to, mv } = steps[k], me = b1[to].c, op = other(me), pc = b1[to];
  if (mv.promotion) return 'promo';
  const K = kingOf(b1, op), chk = attackers(b1, K, me);
  if (chk.length > 1) return 'double';
  if (b0[to] && VAL[b0[to].t] > 1 && !attackers(b1, to, op).length) return 'hanging';
  const hot = (i, v) => b1[i] && b1[i].c === op && (b1[i].t === 'k' || b1[i].t !== 'p' && (VAL[b1[i].t] > v || !attackers(b1, i, op).length));
  for (let i = 0; i < 64; i++) if (i !== to && b1[i] && b1[i].c === me && slides(b1[i].t) && b0[i]) {
    const old = reach(b0, i);
    if (reach(b1, i).some(s => !old.includes(s) && hot(s, VAL[b1[i].t]))) return 'discovered';
  }
  const safe = see(b1, to, op) === 0, hits = reach(b1, to).filter(s => hot(s, VAL[pc.t]));
  if (hits.length > 1 && (safe || hits.some(s => b1[s].t === 'k'))) return 'fork';
  if (slides(pc.t)) for (const [dr, df] of DI[pc.t]) {
    let y = (to >> 3) + dr, x = (to & 7) + df, first = null;
    for (; y >= 0 && y < 8 && x >= 0 && x < 8; y += dr, x += df) {
      const p = b1[y * 8 + x]; if (!p) continue; if (p.c === me) break;
      if (!first) { first = p; continue; }
      if (first.t !== 'p' && p.t !== 'p') {
        if (VAL[first.t] > VAL[p.t]) return 'skewer';
        if (VAL[p.t] > VAL[first.t]) return 'pin';
      }
      break;
    }
  }
  if (b0[to] && see(b0, to, me) >= 2) return 'hanging';
  const nx = steps[k + 2], re = steps[k + 1];
  if (nx && nx.b0[nx.to]) {
    if (b0[to] && b0[nx.to] && nx.to !== to && attackers(b0, nx.to, op).includes(to)) return 'remove';
    if (re && re.to === to) return 'deflect';
  }
  for (const s of reach(b1, to)) if (b1[s] && b1[s].c === op && VAL[b1[s].t] > 2 && b1[s].t !== 'k') {
    if (VAL[pc.t] >= VAL[b1[s].t] && attackers(b1, s, op).length) continue;
    const free = reach(b1, s).some(d => { if (b1[d] && b1[d].c === op) return false; const n = b1.slice(); n[d] = n[s]; n[s] = null; return see(n, d, me) === 0; });
    if (!free) return 'trapped';
  }
  return null;
}
const MATESC = 90000;
function tacticAt(fen, pv, score, second, prev) {
  if (!pv || !pv.length || score == null) return null;
  const isMate = score > MATESC;
  if (!isMate && (score < -150 || second != null && score - second < 120 && !(pv[0].length > 4 && score > 300))) return null;
  const n = isMate ? 100000 - score : 0; if (n > 6) return null;
  const c = new (ChessCls())(fen), me = c.turn(), steps = []; let b = board(fen); const m0 = material(b, me);
  let gain = 0, first = null, done = false;
  for (let k = 0; k < Math.min(pv.length, isMate ? 13 : 9); k++) {
    let mv; try { mv = c.move({ from: pv[k].slice(0, 2), to: pv[k].slice(2, 4), promotion: pv[k][4] }); } catch (e) { break; }
    if (!k) first = mv.san;
    const b1 = board(c.fen()), st = { b0: b, b1, mv, from: sq(mv.from), to: sq(mv.to) }; steps.push(st); b = b1;
    if (c.isCheckmate()) { done = true; break; }
    const nxt = pv[k + 1]; if (k % 2 === 1 || (nxt && !b1[sq(nxt.slice(2, 4))])) gain = material(b1, me) - m0;
  }
  if (!first) return null;
  if (isMate) {
    const m = done ? mateType(b, other(me)) : 'attack';
    return { mate: n, m: n > 3 && m !== 'smother' && m !== 'back' ? 'attack' : m, san: first, gain: 0 };
  }
  if (gain < 2) return null;
  if (prev && prev.captured && prev.to === pv[0].slice(2, 4)) return null; /* bloßes Zurückschlagen */
  let m = null; for (let k = 0; k < Math.min(steps.length, 5) && !m; k += 2) m = motifOf(steps, k);
  return { mate: 0, m: m || 'combo', san: first, gain };
}

/* ---------- Partie auswerten ---------- */
const wp = s => s > MATESC ? 1 : s < -MATESC ? 0 : 1 / (1 + Math.exp(-0.00368208 * clamp(s, -1500, 1500)));
/* Angezeigte Gewinnchance: flacher, weil Amateure aus Vorteilen weniger machen als eine Engine (an echten Partien mit 500 bis 1700 Elo abgeglichen) */
const chance = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 / (1 + Math.pow(1 / p - 1, .68));
const CLS = {
  brilliant: ['Brillant', '!!'], great: ['Großartig', '!'], sneaky: ['Listig', '!?'], best: ['Bester Zug', '★'], excellent: ['Exzellent', '✓'], good: ['Gut', '•'], book: ['Theorie', '≡'], forced: ['Erzwungen', '→'],
  inaccuracy: ['Ungenau', '?!'], mistake: ['Fehler', '?'], miss: ['Verpasst', '×'], blunder: ['Blunder', '??']
};
const BAD = ['inaccuracy', 'mistake', 'miss', 'blunder'];
const VERSION = 9;
function replay(g) {
  const c = new (ChessCls())(), fens = [c.fen()], mv = [], legal = [];
  for (const s of g.san) { legal.push(c.moves().length); let m; try { m = c.move(s); } catch (e) { break; } mv.push(m); fens.push(c.fen()); }
  const end = c.isCheckmate() ? -100000 : c.isStalemate() || c.isInsufficientMaterial() ? 0 : null;
  return { fens, mv, legal, end };
}
/* raw: {e:[Bewertung aus Sicht der Seite am Zug], p:[Variante], s:[zweitbeste Bewertung]} */
/* Ältere Analysen enthielten einen Bonus für die Seite am Zug (Stockfish „Contempt“). Hier wird er herausgerechnet. */
function unbias(raw) { if (raw.v) return; const f = x => x == null || x === 0 || Math.abs(x) > MATESC ? x : x - 25; raw.e = raw.e.map(f); raw.s = raw.s.map(f); raw.v = 2; }
/* Urteil über einen Zug, gemeinsam für Partie und eigene Züge.
   x: m Zug, f0/f1 Stellung davor/danach, e/s/p Bewertung, zweitbeste Bewertung und Variante davor, e1/s1/p1 danach, legal Zahl der Züge, prev Zug davor, lp dessen Verlust, last Partieende */
function classify(x) {
  const { m, e, s, e1 } = x, W = wp(e), w1 = 1 - wp(e1), a = -e1, mate = m.san.includes('#'), isBest = mate || !!x.p && x.p.split(' ')[0] === m.lan, w2 = s == null ? null : wp(s), b0 = board(x.f0), b1 = board(x.f1), to = sq(m.to), recap = x.prev && x.prev.captured && m.captured && x.prev.to === m.to;
  let L = isBest ? 0 : Math.max(0, W - w1), c;
  /* Ein nahes Matt zulassen oder auslassen ist nie gut, auch wenn die Partie schon entschieden ist */
  const near = v => v > 999 ? .06 : v > 700 ? .12 : .21;
  const into = !isBest && a < -MATESC && e > -MATESC && a <= -99990, out = !isBest && e >= 99995 && a < MATESC;
  if (into) L = Math.max(L, near(-e)); if (out) L = Math.max(L, near(a));
  if (x.legal === 1) return { c: 'forced', L };
  const bk = into || out ? 0 : inPos(x.f1); if (bk === 2 || bk && L <= .1) return { c: 'book', L: 0 };
  /* In den ersten acht Zügen ist die Bewertung noch wenig aussagekräftig, deshalb dort etwas milder */
  c = L > .2 ? 'blunder' : L > .1 ? 'mistake' : L > (+x.f0.split(' ')[5] <= 8 ? .08 : .05) ? 'inaccuracy' : L > .02 ? 'good' : isBest ? 'best' : 'excellent';
  /* Verpasst: nur das Geschenk des Gegners zurückgegeben. Wer mehr verliert, hat selbst einen Fehler gemacht. */
  if ((c === 'mistake' || c === 'blunder') && x.lp > .1 && w1 > .4 && L <= x.lp + .05) c = 'miss';
  if ((c === 'best' || c === 'excellent') && w1 >= .5 && (w2 == null || w2 < .95) && (e < 800 || e > MATESC) && !x.last) {
    const op = other(m.color), got = m.captured ? VAL[m.captured] : 0; let sac = false;
    for (let k = 0; k < 64 && !sac; k++) if (b1[k] && b1[k].c === m.color && 'nbrq'.includes(b1[k].t) && see(b1, k, op) - got >= 2) {
      const c2 = new (ChessCls())(x.f1); sac = c2.moves({ verbose: true }).some(y => y.to === nm(k));
      if (sac && k !== to && see(b0, k, op) > 0) sac = false;
    }
    if (sac) c = 'brilliant';
  }
  /* Großartig: der einzige gute Zug, und er ist nicht naheliegend. Angegriffene Figuren retten, Schach abwehren, Material einsammeln und umwandeln zählt nicht. */
  /* Greift der Zug gedeckt oder ungestört genau eine Figur neu an (etwa Springer gegen Dame), liegt er auf der Hand */
  const tempo = () => { const hit = b1.map((q, k) => q && q.c !== m.color && !'pk'.includes(q.t) && see(b1, k, m.color) >= 1 && attackers(b1, k, m.color).includes(to) && !(b0[k] && see(b0, k, m.color) >= 1) ? k : -1).filter(k => k >= 0); return hit.length === 1 && see(b1, to, other(m.color)) < 1; };
  const foe = other(m.color), obvious = () => m.promotion || m.captured && (see(b0, to, m.color) >= 1 || m.captured !== 'p' && VAL[m.captured] >= VAL[m.piece]) || attackers(b0, kingOf(b0, m.color), foe).length || b0.some((q, k) => q && q.c === m.color && 'nbrq'.includes(q.t) && see(b0, k, foe) >= 1) || tempo();
  if (c === 'best' && !mate && !recap && e < 700 && x.legal > 3 && w2 != null && W - w2 > .15 && w1 > .35 && w2 < .85 && !obvious()) c = 'great';
  /* Listig: guter ruhiger Zug, auf den es nur eine brauchbare, nicht offensichtliche Antwort gibt */
  if ((c === 'best' || c === 'excellent' || c === 'good') && !m.captured && !/[+#]/.test(m.san) && x.s1 != null && x.p1) {
    const v = 1 - w1, t = x.p1.slice(2, 4); if (!see(b1, sq(x.p1.slice(0, 2)), m.color) && v > .3 && v < .7 && v - wp(x.s1) > .22 && !b1[sq(t)] && t !== m.to) c = 'sneaky';
  }
  return { c, L };
}
function derive(g, raw, rp) {
  unbias(raw);
  rp = rp || replay(g); const { fens, mv, legal } = rp, N = mv.length;
  const W = raw.e.map(wp), cls = [], loss = [], tac = [], ph = [], last = { w: null, b: null };
  for (let i = 0; i < N; i++) {
    const m = mv[i], pv = raw.p[i] ? raw.p[i].split(' ') : [], isBest = pv[0] === m.lan, prev = mv[i - 1];
    const heavy = board(fens[i]).filter(p => p && p.t !== 'k' && p.t !== 'p').length; ph.push(heavy <= 6 ? 'e' : i < 20 ? 'o' : 'm');
    const { c, L } = classify({ m, f0: fens[i], f1: fens[i + 1], e: raw.e[i], s: raw.s[i], p: raw.p[i], e1: raw.e[i + 1], s1: raw.s[i + 1], p1: raw.p[i + 1], legal: legal[i], prev, lp: i ? loss[i - 1] : 0, last: rp.end && i + 1 === N }); loss.push(L);
    cls.push(c);
    /* Taktik für die Seite am Zug */
    const t = i >= 2 ? tacticAt(fens[i], pv, raw.e[i], raw.s[i], prev) : null;
    /* Ein anderer, fast gleich guter Zug ist weder gefunden noch verpasst */
    if (t && (isBest || L > .03 || t.mate)) {
      const found = isBest || (L <= .03 && raw.e[i + 1] < -MATESC), l = last[m.color];
      const cont = l && l.end === i - 2 && (t.mate && l.mate || l.found && !t.mate || l.san === t.san);
      if (cont) { l.end = i; if (t.mate && found && i === N - 1) l.found = true; }
      else {
        const o = { i, c: m.color, mate: t.mate, m: t.m, san: found ? m.san : t.san, gain: t.gain, found, allowed: i > 0 && loss[i - 1] > .08, end: i };
        tac.push(o); last[m.color] = o;
      }
    }
  }
  /* Accuracy: Mittel der Zugwerte, gestreckt auf die Skala von Chess.com (abgeglichen mit 68 echten Partien) */
  const ww = W.map((x, i) => (i % 2 ? 1 - x : x) * 100), acc = [[], []], scale = l => Math.max(0, 100 - 2 * (100 - avg(l)));
  for (let i = 0; i < N; i++) acc[i % 2].push(clamp(103.1668 * Math.exp(-0.04354 * loss[i] * 100) - 3.1669 + 1, 0, 100));
  const A = acc.map(l => l.length ? scale(l) : null);
  /* Accuracy je Phase und geschätzte Partie-Elo */
  const pa = [{}, {}], cp = [[], []];
  for (let i = 0; i < N; i++) {
    const k = i % 2, a = acc[k][i >> 1], best = raw.p[i] && raw.p[i].split(' ')[0] === mv[i].lan;
    (pa[k][ph[i]] = pa[k][ph[i]] || []).push(a);
    cp[k].push(best ? 0 : Math.max(0, clamp(raw.e[i], -1000, 1000) + clamp(raw.e[i + 1], -1000, 1000)));
  }
  const phase = pa.map(o => ['o', 'm', 'e'].map(k => o[k] && o[k].length >= 3 ? +scale(o[k]).toFixed(1) : null));
  const field = avg([g.we, g.be].filter(Boolean)), gr = cp.map(l => { if (!l.length) return null; const x = 2200 * Math.exp(-.0125 * avg(l)), w = N < 24 ? .25 : .5; return Math.round(clamp(field ? x * w + field * (1 - w) : x, 100, 3200) / 50) * 50; });
  /* Gewinnstellungen: mindestens 80 % über zwei Stellungen */
  const adv = [null, null];
  for (let i = 1; i < W.length; i++) { const w = [Math.min(ww[i], ww[i - 1]), 100 - Math.max(ww[i], ww[i - 1])]; for (const k of [0, 1]) if (adv[k] == null && w[k] >= 80 && i < W.length - 1) adv[k] = i; }
  return { v: VERSION, cls, phase, gr, loss: loss.map(x => +x.toFixed(3)), tac, ph: ph.join(''), acc: A.map(x => x == null ? null : +x.toFixed(1)), ww: ww.map(x => +x.toFixed(1)), adv, op: +ww[Math.min(20, W.length - 1)].toFixed(1) };
}

/* Stellungen um knappe Urteile herum: Sie werden ein zweites Mal gründlicher berechnet */
const shaky = d => [...new Set(d.loss.flatMap((l, i) => l > .05 && l < .25 && d.cls[i] !== 'book' && d.cls[i] !== 'forced' ? [i, i + 1] : []))];

/* ---------- Texte ---------- */
const deSan = s => s.replace(/[NBRQ]/g, c => ({ N: 'S', B: 'L', R: 'T', Q: 'D' }[c]));
const no = i => (i >> 1) + 1 + (i % 2 ? '… ' : '. ');
function pvSan(fen, pv, n) {
  const c = new (ChessCls())(fen), o = [];
  for (const u of (pv || '').split(' ').slice(0, n)) { if (!u) break; try { o.push(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch (e) { break; } }
  return o;
}
function clockInfo(g, w) {
  if (!g.clk || g.cls === 'daily') return null;
  const base = parseFloat(g.tc) || g.clk.find(x => x != null), inc = +(g.tc.split('+')[1] || 0), left = [], used = []; let p = base;
  for (let i = w ? 0 : 1; i < g.clk.length; i += 2) { const c = g.clk[i]; if (c == null) continue; left.push(c / base); used.push(Math.max(0, p - c + inc)); p = c; }
  return left.length ? { base, inc, left, used } : null;
}
/* Kommentar zu einem einzelnen Zug: kurz und ausführlich */
const PN = { p: ['den Bauern', 'Der Bauer'], n: ['den Springer', 'Der Springer'], b: ['den Läufer', 'Der Läufer'], r: ['den Turm', 'Der Turm'], q: ['die Dame', 'Die Dame'], k: ['den König', 'Der König'] };
const AKK = { hanging: 'hängendes Material', fork: 'eine Gabel', pin: 'eine Fesselung', skewer: 'einen Spieß', discovered: 'einen Abzugsangriff', double: 'ein Doppelschach', remove: 'das Beseitigen eines Verteidigers', deflect: 'eine Ablenkung', trapped: 'das Fangen einer Figur', promo: 'eine Umwandlung', combo: 'einen Materialgewinn' };
function comment(g, d, raw, rp, i, me) {
  const m = rp.mv[i], own = (m.color === 'w') === mine(g, me).w, v = (du, er) => own ? 'Du ' + du : 'Dein Gegner ' + er, op = other(m.color), b0 = board(rp.fens[i]), b1 = board(rp.fens[i + 1]), to = sq(m.to), rank = m.color === 'w' ? +m.to[1] : 9 - m.to[1];
  const bad = BAD.includes(d.cls[i]), next = d.tac.find(t => t.i === i + 1 && t.c === op), here = d.tac.find(t => t.i === i && t.c === m.color), S = [];
  const targets = reach(b1, to).filter(s => b1[s] && b1[s].c === op && b1[s].t !== 'k' && (VAL[b1[s].t] > VAL[b1[to].t] || !attackers(b1, s, op).length && b1[s].t !== 'p'));
  if (m.san.includes('#')) S.push(v('setzt matt.', 'setzt matt.'));
  else if (bad && raw.e[i + 1] > MATESC && raw.p[i + 1]) S.push(v('erlaubst', 'erlaubt') + ` ein Matt in ${100000 - raw.e[i + 1]} nach ${deSan(pvSan(rp.fens[i + 1], raw.p[i + 1], 1)[0])}.`);
  else if (bad && raw.e[i] > MATESC && raw.e[i + 1] > -MATESC && raw.p[i]) S.push(v('übersiehst', 'übersieht') + ` ein Matt in ${100000 - raw.e[i]} mit ${deSan(pvSan(rp.fens[i], raw.p[i], 1)[0])}.`);
  else if (bad && next) S.push(v('erlaubst', 'erlaubt') + ` ${next.mate ? 'ein Matt in ' + next.mate : next.m === 'hanging' ? 'Materialverlust' : AKK[next.m]} nach ${deSan(next.san)}.`);
  else if (bad && here && !here.found) S.push(v('übersiehst', 'übersieht') + ` ${here.mate ? 'ein Matt in ' + here.mate : AKK[here.m]} mit ${deSan(here.san)}.`);
  else if (here && here.found) S.push(v('findest', 'findet') + ` ${here.mate ? 'den Weg zum Matt in ' + here.mate : AKK[here.m]}.`);
  else if (d.cls[i] === 'brilliant') S.push(v('opferst Material und behältst die Kontrolle.', 'opfert Material und behält die Kontrolle.'));
  else if (/^O-O/.test(m.san)) S.push(v('bringst den König in Sicherheit und aktivierst den Turm.', 'bringt den König in Sicherheit und aktiviert den Turm.'));
  else if (m.promotion) S.push(v('wandelst einen Bauern um.', 'wandelt einen Bauern um.'));
  else if (m.captured) S.push(v('schlägst', 'schlägt') + ` ${PN[m.captured][0]} auf ${m.to}${rp.mv[i - 1] && rp.mv[i - 1].captured && rp.mv[i - 1].to === m.to ? ' zurück' : ''}.`);
  else if (m.san.includes('+')) S.push(v('gibst Schach.', 'gibt Schach.'));
  else if (targets.length) S.push(v('greifst', 'greift') + ` ${PN[b1[targets[0]].t][0]} auf ${nm(targets[0])} an.`);
  else if (m.piece === 'n' && rank >= 5 && attackers(b1, to, m.color).some(x => b1[x].t === 'p')) S.push(v('stellst einen Springer auf ein starkes, vom Bauern gedecktes Feld.', 'stellt einen Springer auf ein starkes, vom Bauern gedecktes Feld.'));
  else if (attackers(b0, sq(m.from), op).length && see(b0, sq(m.from), op) > 0) S.push(v('ziehst die angegriffene Figur weg.', 'zieht die angegriffene Figur weg.'));
  else if ('nbrq'.includes(m.piece) && (m.color === 'w' ? m.to[1] < m.from[1] : m.to[1] > m.from[1])) S.push(v('ziehst die Figur zurück.', 'zieht die Figur zurück.'));
  else if (i < 24 && 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8')) S.push(v('entwickelst eine Figur.', 'entwickelt eine Figur.'));
  else if (m.piece === 'p' && 'de'.includes(m.to[0]) && i < 24) S.push(v('kämpfst ums Zentrum.', 'kämpft ums Zentrum.'));
  else if (m.piece === 'k') S.push(v('ziehst den König.', 'zieht den König.'));
  else if (m.piece === 'p') S.push(v('schiebst einen Bauern vor.', 'schiebt einen Bauern vor.'));
  else S.push(v('stellst', 'stellt') + ` ${PN[m.piece][0]} nach ${m.to}.`);
  return S[0];
}
/* Bild zu einem Motiv: Stellung nach dem Zug plus angegriffene Felder */
function picture(g, t) {
  const c = new (ChessCls())(replay(g).fens[t.i]), m = c.move(t.san), fen = c.fen(), b = board(fen), to = sq(m.to), op = other(m.color), k = kingOf(b, op), hits = [];
  for (const s of reach(b, to)) if (b[s] && b[s].c === op && (b[s].t === 'k' || b[s].t !== 'p' && (VAL[b[s].t] > VAL[b[to].t] || !attackers(b, s, op).length))) hits.push(nm(s));
  if (!hits.length) for (const a of attackers(b, k, m.color)) return { fen, from: m.from, to: m.to, arrows: [[nm(a), nm(k)]], piece: m.piece };
  return { fen, from: m.from, to: m.to, arrows: hits.length ? hits.slice(0, 3).map(h => [m.to, h]) : [[m.from, m.to]], piece: m.piece };
}
/* Platz unter den Gegnern in denselben Partien, 0 bis 100 */
function rank(v, field) { const f = field.filter(x => x != null); if (v == null || f.length < 5) return null; return Math.round((f.filter(x => x < v).length + f.filter(x => x === v).length / 2) / f.length * 100); }

/* ---------- Reports ---------- */
/* Elo je Bereich: Vergleich mit den eigenen Gegnern in denselben Partien, geglättet */
function skills(list, me, A) {
  const L = list.map(g => ({ g, m: mine(g, me), d: A(g) })), D = L.filter(x => x.d), opE = avg(L.map(x => x.m.oppElo).filter(Boolean)), cur = [...L].sort((a, b) => b.g.end - a.g.end).map(x => x.m.elo).find(Boolean);
  const out = {}, base = opE || cur || 1000, set = (k, diff, n, need, note) => out[k] = { elo: n >= need ? Math.round((base + clamp(diff, -400, 400)) / 5) * 5 : null, n, need, note };
  const logit = p => 400 * Math.log10(p / (1 - p)), or = (a, an, b, bn, k) => logit((a + k / 2) / (an + k)) - logit((b + k / 2) / (bn + k));
  const s = i => i ? 1 : 0;
  { const v = D.filter(x => x.d.ww.length > 21).map(x => x.m.w ? x.d.op : 100 - x.d.op), a = v.reduce((q, x) => q + x, 0); set('opening', 2 * logit(clamp((a + 250) / (v.length * 100 + 500), .05, .95)), v.length, 3, v.length ? `Ø ${Math.round(a / v.length)} % Gewinnchance nach Zug 10` : ''); }
  { let me_ = 0, op = 0, n = 0, on = 0; for (const x of D) x.d.cls.forEach((c, i) => { const w = c === 'blunder' ? 1 : c === 'mistake' || c === 'miss' ? .5 : 0; if ((i % 2 === 0) === x.m.w) { me_ += w; n++; } else { op += w; on++; } }); set('blunder', 400 * Math.log10(((op + 2) / (on + 40)) / ((me_ + 2) / (n + 40))), D.length, 3, D.length ? `${(me_ / n * 40).toFixed(1).replace('.', ',')} schwere Fehler auf 40 Züge` : ''); }
  { let f = 0, n = 0, of = 0, on = 0; for (const x of D) for (const t of x.d.tac) if ((t.c === 'w') === x.m.w) { n++; f += s(t.found); } else { on++; of += s(t.found); } set('tactics', or(f, n, of, on, 6), D.length, 3, n ? `${f} von ${n} Chancen genutzt` : ''); }
  { let a = 0, n = 0, b = 0, bn = 0; for (const x of D) { const k = x.m.w ? 0 : 1; if (x.d.adv[k] != null) { n++; a += x.m.score; } if (x.d.adv[1 - k] != null) { bn++; b += 1 - x.m.score; } } set('conversion', or(a, n, b, bn, 6), n, 2, n ? `${Math.round(a / n * 100)} % Ausbeute aus Gewinnstellungen` : ''); }
  { const df = [], T = L.filter(x => clockInfo(x.g, x.m.w)); let to = 0, ot = 0; for (const x of T) { const a = clockInfo(x.g, x.m.w).left, b = (clockInfo(x.g, !x.m.w) || { left: [1] }).left, k = Math.min(a.length, b.length, 30) - 1; if (k > 4) df.push(a[k] - b[k]); if (x.g.how === 'time') { if (x.m.score === 0) to++; else if (x.m.score === 1) ot++; } } set('clock', 500 * (avg(df) || 0) + or(ot, T.length, to, T.length, 20) / 2, T.length, 3, T.length ? `${to} von ${T.length} Partien auf Zeit verloren` : ''); }
  return { base: cur, opp: opE, out };
}
function openings(list, me, A) {
  const m = new Map();
  for (const g of list) {
    const M = mine(g, me), k = opening(g).fam + '|' + M.w, d = A(g);
    if (!m.has(k)) m.set(k, { fam: opening(g).fam, w: M.w, n: 0, win: 0, draw: 0, loss: 0, ev: [], acc: [], games: [], vars: {} });
    const o = m.get(k); o.n++; o[M.score === 1 ? 'win' : M.score ? 'draw' : 'loss']++; o.games.push(g);
    if (d) { o.ev.push(M.w ? d.op : 100 - d.op); o.acc.push(d.acc[M.w ? 0 : 1]); }
  }
  return [...m.values()].map(o => ({ ...o, score: (o.win + o.draw / 2) / o.n, ev: avg(o.ev), acc: avg(o.acc) }));
}
const api = { classify, shaky, chance, pkey, inPos, inBook: s => BOOK.has(s), famDe: f => FAM[f] || f, CLASSES, CLS, MOTIF, MATE, BAD, VERSION, info, comment, picture, rank, parseMany, parseGame, mine, loadBook, opening, replay, derive, skills, openings, clockInfo, deSan, no, pvSan, avg, wp, clamp, _t: tacticAt, _b: { board, reach, attackers, see, material, kingOf, tacticAt, motifOf, VAL } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
