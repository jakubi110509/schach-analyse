/* Elo-Ziel: Woran gingen Punkte verloren, was fehlt bis zum nächsten Hunderter, was bringt am meisten? Reine Logik. */
var Goal = (() => {
const C = typeof Core !== 'undefined' ? Core : require('./core.js'), ex = (a, b) => 1 / (1 + 10 ** ((b - a) / 400)), sum = a => a.reduce((s, x) => s + x, 0);
const AREA = {
  blunder: { t: 'Blunder vermeiden', s: 'Blunder', kind: 'blu', rule: 'Frage dich vor jedem Zug: Welche Schachs, Schlagzüge und Drohungen hat mein Gegner danach?', unit: 'Schwere Fehler auf 40 Züge' },
  tactics: { t: 'Taktiken sehen', s: 'Verpasste Taktik', kind: 'tac', rule: 'Suche bei jedem Zug zuerst Schachs, dann Schlagzüge, dann Drohungen. Erst danach denkst du an ruhige Züge.', unit: 'Genutzte Chancen', up: 1 },
  conversion: { t: 'Gewonnene Partien gewinnen', s: 'Gewinnstellung verspielt', kind: 'conv', rule: 'Liegst du klar vorn, stoppe zuerst die Drohungen des Gegners und tausche dann Figuren. Kein Risiko mehr.', unit: 'Ausbeute aus Gewinnstellungen', up: 1 },
  endgame: { t: 'Endspiele stärken', s: 'Endspiel', kind: 'end', rule: 'Bringe im Endspiel sofort deinen König ins Zentrum und rechne Freibauern bis zur Umwandlung durch.', unit: 'Accuracy im Endspiel', up: 1 },
  opening: { t: 'Besser aus der Eröffnung kommen', s: 'Eröffnung', kind: 'opn', rule: 'Entwickle bis Zug 10 alle Leichtfiguren und rochiere. Ziehe keine Figur zweimal ohne Grund.', unit: 'Gewinnchance nach Zug 10', up: 1 },
  clock: { t: 'Zeit besser einteilen', s: 'Zeitüberschreitung', kind: 'rush', rule: 'Spiele bekannte Eröffnungszüge zügig. Ab der Hälfte deiner Zeit gilt: einen guten Zug finden, nicht den perfekten.', unit: 'Partien auf Zeit verloren' },
  small: { t: 'Genauer spielen', s: 'Viele kleine Fehler', kind: 'err', rule: 'Hast du keinen Plan, verbessere deine schlechteste Figur.', unit: 'Accuracy', up: 1 }
};
/* Genau eine Hauptursache je nicht gewonnener Partie */
function cause(g, m, d) {
  const k = m.w ? 0 : 1, me = x => m.w ? x : 100 - x, end = me(d.ww[d.ww.length - 1 - (g.how === 'time' ? 0 : 1)] ?? 50);
  if (g.how === 'time' && !m.score && end >= 20) return 'clock';
  if (d.adv[k] != null) return 'conversion';
  if (d.ww.length > 21 && me(d.op) <= 30) return 'opening';
  let b = -1; d.loss.forEach((l, i) => { if (i % 2 === k && (b < 0 || l > d.loss[b])) b = i; });
  if (b < 0 || d.loss[b] <= .1) return 'small';
  const own = m.w ? 'w' : 'b'; if (d.tac.some(t => t.i === b && t.c === own && !t.found) && !d.tac.some(t => t.i === b + 1 && t.c !== own)) return 'tactics';
  return d.ph[b] === 'e' ? 'endgame' : d.loss[b] > .2 || d.tac.some(t => t.i === b + 1 && t.c !== own) ? 'blunder' : 'small';
}
function metrics(X) { /* X: [{g,m,d}] mit Analyse */
  let bl = 0, n = 0, f = 0, t = 0, cv = [], eg = [], op = [], ck = [], ac = [];
  for (const { g, m, d } of X) {
    const k = m.w ? 0 : 1, own = m.w ? 'w' : 'b'; d.cls.forEach((c, i) => { if (i % 2 === k) { n++; bl += c === 'blunder' ? 1 : c === 'mistake' || c === 'miss' ? .5 : 0; } });
    for (const x of d.tac) if (x.c === own) { t++; if (x.found) f++; }
    if (d.adv[k] != null) cv.push(m.score * 100); if (d.phase[k][2] != null) eg.push(d.phase[k][2]); if (d.ww.length > 21) op.push(m.w ? d.op : 100 - d.op); if (d.acc[k] != null) ac.push(d.acc[k]);
    if (C.clockInfo(g, m.w)) ck.push(g.how === 'time' && !m.score ? 100 : 0);
  }
  const a = v => v.length >= 2 ? C.avg(v) : null; return { blunder: n ? bl / n * 40 : null, tactics: t >= 3 ? f / t * 100 : null, conversion: a(cv), endgame: a(eg), opening: a(op), clock: a(ck), small: a(ac) };
}
const NEED = 10;
function build(games, me, A) { /* games: neueste zuerst, eine Bedenkzeit */
  const L = games.slice(0, 60).map(g => ({ g, m: C.mine(g, me), d: A(g) })), X = L.filter(x => x.d), R = (L.find(x => x.m.elo) || { m: {} }).m.elo; if (!R) return { rating: null, n: X.length, need: NEED };
  const to = Math.floor(R / 100) * 100 + 100, out = { rating: R, to, n: X.length, need: NEED, total: L.length }; if (X.length < NEED) return out;
  const O = L.slice(0, 40).filter(x => x.m.oppElo), opp = C.avg(O.map(x => x.m.oppElo)), have = C.avg(O.map(x => x.m.score)), want = C.avg(O.map(x => ex(to, x.m.oppElo)));
  const lost = Object.fromEntries(Object.keys(AREA).map(k => [k, 0])), ids = Object.fromEntries(Object.keys(AREA).map(k => [k, []]));
  for (const x of X) if (x.m.score < 1) { const k = cause(x.g, x.m, x.d); lost[k] += 1 - x.m.score; ids[k].push(x.g.id); }
  const sk = C.skills(X.map(x => x.g), me, A).out, M = metrics(X), all = sum(Object.values(lost));
  /* Rang: vor allem verlorene Punkte, dazu der Abstand der Teil-Elo zum Ziel */
  const score = k => lost[k] / X.length + (sk[k] && sk[k].elo ? C.clamp((to - sk[k].elo) / 400, 0, 1) * .05 : 0);
  const focus = Object.keys(AREA).filter(k => k !== 'small' && score(k) > .02 && (lost[k] > 0 || sk[k] && sk[k].elo && sk[k].elo < to)).sort((a, b) => score(b) - score(a)).slice(0, 3); if (!focus.length) focus.push('blunder');
  const gap = Math.max(0, want - have), fl = sum(focus.map(k => lost[k])) / X.length, cut = C.clamp(fl ? gap / fl : .25, .2, .6);
  const aim = k => { const v = M[k]; if (v == null) return null; return AREA[k].up ? v + (100 - v) * cut * (k === 'opening' ? .3 : k === 'conversion' ? 1 : .5) : v * (1 - cut); };
  return Object.assign(out, { opp, have, want, gap, lost, ids, all, focus, M, aim: Object.fromEntries(focus.map(k => [k, aim(k)])), sk, games: L.length });
}
return { AREA, build, cause, metrics, NEED };
})();
if (typeof module !== 'undefined') module.exports = Goal;
