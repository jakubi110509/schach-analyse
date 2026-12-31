/* Macht aus Koordinaten Bilder: Figurensymbole und farbige Felder im Text, dieselben Farben auf dem Brett.
   Grün = dein Zug, Rot = Zug des Gegners, Orange = Ziel, Blau = geschützt, Rot umrandet = in Gefahr, Gelb = wichtiges Feld */
var Viz = (() => {
const { board, reach, attackers } = Core._b, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COL = { me: '#4f9a2b', op: '#d9483b', aim: '#f08a1c', safe: '#2f7fe0', risk: '#e23b3b', key: '#d9a400' }, sq = s => (s.charCodeAt(1) - 49) * 8 + s.charCodeAt(0) - 97, nm = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1);
const parts = t => t.match(/(?:\d+[.…](?= ?(?:O-O|[SLTDK]?[a-h]?[1-8]?x?[a-h][1-8]))|[^.!?…])+[.!?…]*\s*/g) || [t];
/* Rolle der Felder in einem Satz */
const role = s => /angegriffen|zurückgeworfen/.test(s) && !/deines Gegners/.test(s) ? 'risk' : /Gabel|[Gg]reift|Droh|Druck|drückt|vertreibt|Fesselt|ungedeckt|nicht genug gedeckt|gegnerischen Freibauern/.test(s) ? 'aim' : /[Ss]chützt|[Dd]eckt/.test(s) ? 'safe' : 'key';
const MOVE = /O-O-O|O-O|[SLTDK][a-h]?[1-8]?x?[a-h][1-8](?:=[SLTD])?[+#]?|[a-h]x[a-h][1-8](?:=[SLTD])?[+#]?|[a-h][1-8](?:=[SLTD])?[+#]?/g, ISMOVE = /(?:mit|ist|war|kam|Besser:|gewann|Statt|Nach|nach|[Ii]dee von|für den Gegner:|bester Zug:|Gegner am besten:|\d[.…]|geht|spielt) $/;
/* „den Springer nach d4“ meint das Feld, „eine Gabel nach d4“ den Bauernzug */
const TARGET = /(?:Springer|Läufer|Turm|Dame|Bauern?|König|Figur) nach $/;
const icon = (t, w) => `<svg class="pi" viewBox="3 3 39 39" aria-hidden="true">${PIECES[(w ? 'w' : 'b') + t]}</svg>`;
/* who: { 'Sf3': ['w', 'me'] }, sonst gilt def */
function rich(text, who = {}, def = ['w', 'key']) {
  let done = '';
  return parts(text).map(s => {
    const r = role(s); let o = '', p = 0;
    for (const m of s.matchAll(MOVE)) {
      const x = m[0], pre = s.slice(0, m.index), next = s[m.index + x.length] || ''; if (/[A-Za-zÄÖÜäöüß0-9]$/.test(pre) || /[A-Za-zäöüß0-9-]/.test(next)) continue;
      const plain = /^[a-h][1-8]$/.test(x), mv = !plain || !TARGET.test(pre) && (ISMOVE.test(pre) || !(done + pre).trim()); o += esc(s.slice(p, m.index)); p = m.index + x.length;
      if (!mv) { o += `<span class="fq" style="--q:${COL[r]}">${x}</span>`; continue; }
      const [c, side] = who[x] || def, L = { S: 'N', L: 'B', T: 'R', D: 'Q', K: 'K' }, t = /^O/.test(x) ? 'K' : L[x[0]] || 'P', rest = x === 'O-O' ? 'kurze Rochade' : x === 'O-O-O' ? 'lange Rochade' : (L[x[0]] ? x.slice(1) : x).replace('x', '×');
      o += `<span class="mvq" style="--q:${COL[side]}" aria-label="${esc(x)}">${icon(t, c === 'w')}${esc(rest)}</span>`;
    }
    done += s; return o + esc(s.slice(p));
  }).join('');
}
/* Markierungen zu einem Text. uci: gezogener Zug, von dessen Zielfeld die Pfeile ausgehen */
function marks(text, fen, uci) {
  const rings = {}, arrows = [], hl = {}; let b = board(fen), to = null; const me = fen.split(' ')[1];
  if (uci) { const c = new ChessLib.Chess(fen); try { c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch (e) { return { rings, arrows, hl }; } b = board(c.fen()); to = uci.slice(2, 4); }
  for (const s of parts(text)) {
    if (/^Danach ist/.test(s)) continue; const r = role(s), f = s.match(/([a-h])-Linie/); if (f) for (let i = 1; i < 9; i++) hl[f[1] + i] = '#ffd34d';
    if (/(?:gegnerischen|deinen) König/.test(s) && uci) { const k = b.findIndex(p => p && p.t === 'k' && p.c !== me); if (k >= 0) rings[nm(k)] = COL.aim; }
    for (const m of s.matchAll(/(?:auf|Feld|kontrolliert|Kontrolliert|und|,|Bauern) ([a-h][1-8])(?![0-9])/g)) {
      const q = m[1]; if (rings[q] || q === to) continue; rings[q] = COL[r]; const i = sq(q);
      if (to && (r === 'aim' || r === 'safe') && b[i] && reach(b, sq(to)).includes(i)) arrows.push([to, q, COL[r], 1]);
      if (!to && r === 'risk' && b[i]) { const a = attackers(b, i, b[i].c === 'w' ? 'b' : 'w'); if (a.length) arrows.push([nm(a[0]), q, COL.risk, 1]); }
    }
  }
  return { rings, arrows, hl };
}
/* v: { fen, uci, mine, text, last } ergibt Optionen fürs Brett */
function opts(v, o = {}) {
  const k = v.text ? marks(v.text, v.fen, v.uci) : { rings: {}, arrows: [], hl: {} }, a = v.uci ? [[v.uci.slice(0, 2), v.uci.slice(2, 4), v.mine ? COL.me : COL.op]] : [];
  return Object.assign({}, o, { hl: Object.assign({}, k.hl, v.last ? { [v.last.slice(0, 2)]: '#e8b430', [v.last.slice(2, 4)]: '#e8b430' } : {}, o.hl), rings: k.rings, arrows: [...(o.arrows || []), ...a, ...k.arrows] });
}
const legend = '<p class="leg"><span style="--q:#4f9a2b">dein Zug</span><span style="--q:#d9483b">Gegner</span><span style="--q:#f08a1c">Ziel</span><span style="--q:#2f7fe0">geschützt</span><span style="--q:#d9a400">wichtig</span></p>';
return { rich, marks, opts, legend, COL };
})();
