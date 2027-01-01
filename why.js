/* Erklärt die Idee eines Zugs, was am gespielten Zug nicht stimmt und worauf es in der Stellung ankommt.
   Jede Aussage wird auf dem Brett geprüft, nichts ist geraten. */
var Why = (() => {
const C = typeof Core !== 'undefined' ? Core : require('./core.js'), { board, reach, attackers, see, material, kingOf, tacticAt, motifOf, VAL } = C._b, Chess = (typeof ChessLib !== 'undefined' ? ChessLib : require('./chess.js')).Chess;
const N = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' }, A = { p: 'Bauern', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König' };
const nm = i => 'abcdefgh'[i & 7] + ((i >> 3) + 1), sq = s => (s.charCodeAt(1) - 49) * 8 + s.charCodeAt(0) - 97, oth = c => c === 'w' ? 'b' : 'w', de = C.deSan;
const nom = t => (t === 'q' ? 'Die ' : 'Der ') + N[t], acc = t => (t === 'q' ? 'die ' : 'den ') + A[t], pron = t => t === 'q' ? 'sie' : 'ihn', und = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1], at = (b, s) => acc(b[s].t) + ' auf ' + nm(s);
const rel = (s, c) => c === 'w' ? s >> 3 : 7 - (s >> 3), MID = ['d4', 'e4', 'd5', 'e5'].map(sq), all = f => { const o = []; for (let i = 0; i < 64; i++) if (f(i)) o.push(i); return o; };
const mat = n => n >= 8 ? 'etwa eine Dame' : n >= 5 ? 'etwa einen Turm' : n >= 3 ? 'etwa eine Figur' : n === 2 ? 'etwa zwei Bauern' : 'einen Bauern';
const play = (c, u) => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch (e) { return null; } };
/* Was hätte Seite c vor, wenn sie jetzt am Zug wäre? */
const memo = new Map(), wants = (fen, c) => { const k = c + fen; if (!memo.has(k)) { if (memo.size > 400) memo.clear(); memo.set(k, wants_(fen, c)); } return memo.get(k); };
function wants_(fen, c) {
  const p = fen.split(' '); if (p[1] !== c) { if (new Chess(fen).isCheck()) return { mate: null, wins: [] }; p[1] = c; p[3] = '-'; }
  let ch; try { ch = new Chess(p.join(' ')); } catch (e) { return { mate: null, wins: [] }; }
  const b = board(fen), o = oth(c), mv = ch.moves(), m = mv.find(x => x.includes('#')), to = new Set(mv.filter(x => x.includes('x')).map(x => sq(x.match(/x([a-h][1-8])/)[1])));
  return { mate: m || null, wins: all(i => b[i] && b[i].c === o && b[i].t !== 'k' && to.has(i) && see(b, i, c) > 0).sort((x, y) => see(b, y, c) - see(b, x, c)) };
}
/* Materialstand am Ende der Hauptfolge aus Sicht der Seite am Zug */
function outcome(fen, pv) {
  const c = new Chess(fen), me = c.turn(), m0 = material(board(fen), me); let r = null;
  for (let k = 0; k < pv.length; k++) { if (!play(c, pv[k])) break; if (c.isCheckmate()) return c.turn() === me ? -99 : 99; const n = pv[k + 1]; if (n && !c.get(n.slice(2, 4)) && !c.isCheck() && !wants(c.fen(), c.turn()).wins.length) r = material(board(c.fen()), me) - m0; }
  return r;
}
const passed = (b, s) => { const c = b[s].c, d = c === 'w' ? 1 : -1; for (let r = (s >> 3) + d; r >= 0 && r < 8; r += d) for (const f of [-1, 0, 1]) { const x = (s & 7) + f, p = x >= 0 && x < 8 && b[r * 8 + x]; if (p && p.t === 'p' && p.c !== c) return false; } return true; };
const pawns = (b, f, c) => all(i => (i & 7) === f && b[i] && b[i].t === 'p' && (!c || b[i].c === c)).length;
/* Idee eines Zugs: Sätze, das Wichtigste zuerst */
function idea(fen, uci, pv, ev, prev, second) {
  const c = new Chess(fen), chk0 = c.isCheck(), m = play(c, uci); if (!m) return [];
  const f1 = c.fen(), b0 = board(fen), b1 = board(f1), me = m.color, op = oth(me), to = sq(m.to), from = sq(m.from), t = b1[to].t, T = [], add = (w, s) => T.push([w, s]), heavy = b => b.filter(p => p && !'pk'.includes(p.t)).length, end = heavy(b0) <= 6, ply = (+fen.split(' ')[5] - 1) * 2, cast = /^O-O/.test(m.san), safe = see(b1, to, op) === 0, chk = c.isCheck(), hit = attackers(b1, to, op), solid = !hit.length || attackers(b1, to, me).length > 0 && Math.min(...hit.map(i => VAL[b1[i].t])) > VAL[t], noQ = !b1.some(p => p && p.c === op && p.t === 'q');
  if (c.isCheckmate()) return ['Das ist Schachmatt: Der König steht im Schach, hat kein Feld und nichts kann helfen.'];
  const tac = pv && pv[0] === uci ? tacticAt(fen, pv, ev, second, prev) : null;
  if (tac && tac.mate) add(100, `Damit beginnt ein erzwungenes Matt in ${tac.mate}. ${chk ? 'Das Schach lässt nur wenige Antworten zu.' : 'Es gibt keine ausreichende Verteidigung mehr.'}`);
  const w0 = wants(fen, op), w1 = wants(f1, op), my0 = wants(fen, me), my1 = chk ? { mate: null, wins: [] } : wants(f1, me), lost = w0.wins.filter(s => b0[s].t !== 'p' || see(b0, s, me === 'w' ? 'b' : 'w') > 0);
  /* Angriffe auf mehrere Figuren */
  const hits = reach(b1, to).filter(s => b1[s] && b1[s].c === op && (b1[s].t === 'k' || VAL[b1[s].t] > VAL[t] || b1[s].t !== 'p' && !attackers(b1, s, op).length)).sort((x, y) => VAL[b1[y].t] - VAL[b1[x].t]);
  const fork = hits.length > 1 && solid; if (fork) add(90, `Gabel: ${nom(t)} greift ${und(hits.slice(0, 3).map(s => at(b1, s)))} zugleich an. ${hits.length > 2 ? 'Alles' : 'Beides'} auf einmal lässt sich schwer retten.`);
  const back = prev && prev.captured && prev.to === m.to;
  if (m.captured) {
    const v = m.flags && m.flags.includes('e') ? 1 : see(b0, to, me), free = !attackers(b1, to, op).length, g = acc(m.captured);
    if (back) add(80, `Schlägt auf ${m.to} zurück.`);
    else if (free && !(m.flags || '').includes('e')) add(85, `${nom(m.captured)} auf ${m.to} ist ungedeckt. Man kann ${pron(m.captured)} einfach nehmen.`);
    else if (v > 0 && VAL[m.captured] > VAL[m.piece]) add(82, `${nom(m.piece)} schlägt ${g} auf ${m.to}. Selbst wenn zurückgeschlagen wird, ist das ein gutes Geschäft.`);
    else if (VAL[m.captured] === VAL[m.piece] && m.piece !== 'p') add(60, `Tauscht ${acc(m.piece)} gegen ${g} auf ${m.to}.${material(b0, me) >= 3 ? ' Wer mehr Material hat, profitiert von jedem Tausch.' : ''}`);
    else if (VAL[m.captured] < VAL[m.piece] && !safe) add(88, `Ein Opfer: ${nom(m.piece)} schlägt ${g} auf ${m.to}, obwohl zurückgeschlagen werden kann.`);
    else add(55, `Schlägt ${g} auf ${m.to}.`);
  }
  if (tac && !tac.mate && !fork && tac.m !== 'hanging') { if (tac.m !== 'combo') add(78, `Das Motiv dahinter: ${C.MOTIF[tac.m][0]}.`); }
  if (tac && !tac.mate && tac.gain >= 2) add(74, `In der Hauptfolge gewinnt das ${mat(tac.gain)}.`);
  if (chk0) add(m.captured ? 53 : 70, m.piece === 'k' ? 'Der König muss aus dem Schach.' : m.captured ? 'Das beendet zugleich das Schach.' : 'Der Zug stellt sich ins Schach und schützt so den König.');
  if (m.promotion) add(86, `Der Bauer wird zu${m.promotion === 'q' ? 'r Dame' : 'm ' + { n: 'Springer', r: 'Turm', b: 'Läufer' }[m.promotion]}.`);
  if (w0.mate && !w1.mate) add(84, `Verhindert das drohende Matt mit ${de(w0.mate)}.`);
  /* Verteidigung */
  if (!chk0 && !m.captured && lost.includes(from) && safe) add(76, `${nom(m.piece)} auf ${m.from} war angegriffen und steht jetzt sicher.`);
  const held = lost.filter(s => s !== from && s !== to && b1[s] && b1[s].c === me && see(b1, s, op) === 0); if (!chk0 && !m.captured && held.length) add(75, `Schützt ${at(b1, held[0])}, sonst ginge ${b1[held[0]].t === 'q' ? 'sie' : 'er'} verloren.`);
  /* Drohungen */
  if (my1.mate && !my0.mate) add(83, `Droht Matt mit ${de(my1.mate)}. Der Gegner muss sofort reagieren.`);
  const thr = my1.wins.filter(s => b1[s] && !my0.wins.includes(s) && s !== to); if (solid && !fork && thr.length && !(b1[thr[0]].t === 'p' && m.piece === 'p')) { const s = thr[0], by = attackers(b1, s, me).includes(to); add(b1[s].t === 'p' ? 52 : 72, by ? `Greift ${at(b1, s)} an.${b1[s].t === 'p' ? '' : ' Der Gegner muss reagieren, das gewinnt Zeit.'}` : `Droht, ${at(b1, s)} zu gewinnen.`); }
  if (chk && !fork) add(58, 'Gibt Schach und zwingt den Gegner zu einer Antwort.');
  if (safe && 'brq'.includes(t)) { const mo = motifOf([{ b0, b1, mv: m, from, to }], 0); if (mo === 'pin' && !(tac && tac.m === 'pin')) { const [r, f] = [to >> 3, to & 7]; for (const [y, x] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (t === 'b' && !(x && y) || t === 'r' && x && y) continue; let a = null; for (let i = 1; i < 8; i++) { const R = r + y * i, F = f + x * i; if (R < 0 || R > 7 || F < 0 || F > 7) break; const p = b1[R * 8 + F]; if (!p) continue; if (p.c === me) break; if (a == null) { a = R * 8 + F; continue; } if (VAL[p.t] > VAL[b1[a].t] && b1[a].t !== 'p') add(66, `Fesselt ${at(b1, a)}: Dahinter steht ${p.t === 'q' ? 'die Dame' : p.t === 'k' ? 'der König' : 'der ' + N[p.t]}.`); break; } } } }
  /* Ruhige Ideen */
  if (cast) add(64, `Der König steht hinter seinen Bauern sicherer, und der Turm kommt ${m.san.startsWith('O-O-O') ? 'gleich auf die d-Linie' : 'ins Spiel'}.`);
  const f = to & 7, ctr = reach(b1, to).filter(s => MID.includes(s));
  if (t === 'r' && !cast) {
    if (!pawns(b1, f) && (from & 7) !== f) add(50, `Der Turm übernimmt die offene ${m.to[0]}-Linie. Dort steht kein Bauer im Weg.`);
    else if (!pawns(b1, f, me) && (from & 7) !== f) add(46, `Der Turm steht auf der halboffenen ${m.to[0]}-Linie und drückt auf den gegnerischen Bauern.`);
    if (rel(to, me) === 6 && !m.captured) add(48, 'Auf der vorletzten Reihe greift der Turm Bauern an und engt den König ein.');
    const pp = all(i => (i & 7) === f && b1[i] && b1[i].c === me && b1[i].t === 'p' && passed(b1, i) && rel(i, me) > rel(to, me)); if (pp.length && (from & 7) !== f) add(49, `Der Turm steht hinter dem Freibauern auf ${nm(pp[0])} und hilft ihm beim Vorrücken.`);
  }
  if (m.piece === 'p' && !m.promotion) {
    if (passed(b1, to) && rel(to, me) >= 3) add(54, `Der Freibauer rückt vor. Kein gegnerischer Bauer kann ihn mehr aufhalten, noch ${7 - rel(to, me)} ${7 - rel(to, me) === 1 ? 'Schritt' : 'Schritte'} bis zur Umwandlung.`);
    const kick = reach(b1, to).filter(s => b1[s] && b1[s].c === op && !'pk'.includes(b1[s].t)); if (kick.length === 1 && !thr.length && safe) add(56, `Der Bauer vertreibt ${at(b1, kick[0])}.`);
    const lev = reach(b1, to).filter(s => b1[s] && b1[s].c === op && b1[s].t === 'p'); if (lev.length && !m.captured) add(47, see(b1, lev[0], me) >= 1 ? `Ein Bauernhebel: Er greift den Bauern auf ${nm(lev[0])} an und will Linien öffnen.` : `Ein Bauernhebel: Er bietet den Tausch gegen den Bauern auf ${nm(lev[0])} an, um Linien zu öffnen.`);
    if (MID.includes(to) && ply < 30) add(45, 'Nimmt sich Raum im Zentrum. Von dort aus haben die eigenen Figuren mehr Felder.');
    else if (ctr.length && ply < 30) add(40, `Kontrolliert ${und(ctr.map(nm))} im Zentrum.`);
    const K = kingOf(b1, me), home = rel(K, me) === 0; if (home && [6, 7, 1, 0, 2].includes(K & 7) && Math.abs((K & 7) - f) <= 1 && 'ah'.includes(m.to[0]) && ply > 14) add(35, 'Gibt dem König ein Luftloch gegen Matt auf der Grundreihe.');
    const keep = reach(b1, to).filter(s => !b1[s] && [3, 4].includes(rel(s, me)) && attackers(b1, s, op).some(i => 'nb'.includes(b1[i].t))); if (keep.length && !MID.includes(to)) add(34, `Nimmt den gegnerischen Leichtfiguren das Feld ${nm(keep[0])}.`);
    const dia = [-1, 1].map(d => from + d + (me === 'w' ? -8 : 8)).filter(s => s >= 0 && s < 64 && b1[s] && b1[s].c === me && b1[s].t === 'b' && reach(b0, s).filter(x => !b0[x]).length < reach(b1, s).filter(x => !b1[x]).length); if (dia.length && ply < 24) add(38, `Öffnet die Diagonale für den Läufer auf ${nm(dia[0])}.`);
  }
  if ('nb'.includes(t) && !cast && !m.promotion) {
    if (rel(from, me) === 0 && ply < 30 && !m.captured) add(44, `${nom(t)} kommt ins Spiel${ctr.length ? ` und kontrolliert ${und(ctr.map(nm))} im Zentrum` : ''}.`);
    else if (t === 'n' && rel(to, me) >= 4 && attackers(b1, to, me).some(i => b1[i].t === 'p') && !attackers(b1, to, op).some(i => b1[i].t === 'p')) add(50, `Der Springer steht auf ${m.to} vom Bauern gedeckt und ist dort schwer zu vertreiben.`);
  }
  if (t === 'k' && !cast && end && noQ && !chk0) { const d = s => Math.max(Math.abs((s & 7) - 3.5), Math.abs((s >> 3) - 3.5)); if (d(to) < d(from)) add(46, 'Der König geht Richtung Zentrum. Im Endspiel ist er eine starke Figur und soll mithelfen.'); }
  if ('nbrq'.includes(t) && !cast && !m.promotion && !m.captured && safe) { const a = reach(b0, from).filter(s => !b0[s]).length, z = reach(b1, to).filter(s => !b1[s]).length; if (z >= a + 3) add(30, `${nom(t)} hat auf ${m.to} mehr Wirkung: ${z} freie Felder statt ${a}.`); }
  if (!m.captured && !cast) {
    /* Druck heißt: mindestens zwei Angreifer und nicht mehr Verteidiger, oder nur der König deckt. Ein angebotener Figurentausch zählt nicht. */
    const pressed = x => { const A = attackers(b1, x, me), V = attackers(b1, x, op); return b1[x].t !== t && !reach(b1, x).includes(to) && (A.length > 1 && A.length >= V.length || V.length === 1 && b1[V[0]].t === 'k'); };
    const was = reach(b0, from), now = reach(b1, to), fresh = now.filter(x => !was.includes(x)), pr = fresh.filter(x => b1[x] && b1[x].c === op && b1[x].t !== 'k' && !thr.includes(x) && !hits.includes(x) && pressed(x));
    if (safe && pr.length && m.piece !== 'p') add(42, `Macht Druck auf ${at(b1, pr[0])}.`);
    const kz = reach(b1, kingOf(b1, op)), near = l => l.filter(x => kz.includes(x)).length; if (safe && 'nbrq'.includes(t) && near(now) >= 2 && near(now) > near(was)) add(41, 'Zielt auf die Felder rund um den gegnerischen König.');
    const cov = all(x => b1[x] && b1[x].c === me && x !== to && 'nbrp'.includes(b1[x].t) && now.includes(x) && !was.includes(x) && attackers(b1, x, op).length > 0); if (safe && cov.length && !held.length) add(36, `Deckt ${at(b1, cov[0])} zusätzlich.`);
    const R = all(x => b1[x] && b1[x].c === me && b1[x].t === 'r' && rel(x, me) === 0); if (R.length === 2 && !R.includes(to) && reach(b1, R[0]).includes(R[1]) && !reach(b0, R[0]).includes(R[1])) add(39, 'Verbindet die Türme, sie decken sich jetzt gegenseitig.');
    const fr = all(x => b1[x] && b1[x].c === me && x !== to && 'brq'.includes(b1[x].t) && b0[x] && reach(b1, x).length >= reach(b0, x).length + 3); if (fr.length && !T.some(x => x[0] === 38)) add(37, `Macht den Weg für ${at(b1, fr[0])} frei.`);
  }
  /* Der eigene nächste Zug der Hauptfolge erklärt, wofür ein ruhiger Zug gut ist */
  if (pv && pv.length > 2 && !T.some(x => x[0] >= 50)) { const c2 = new Chess(f1), re = play(c2, pv[1]); if (re) { const f2 = c2.fen(), nx = idea(f2, pv[2], null, null, re)[0]; if (nx && !/^Ein ruhiger|zurück\.$/.test(nx)) add(43, `Danach ist ${de(C.pvSan(f2, pv[2], 1)[0])} geplant: ${nx}`); } }
  if (!T.length) add(10, `Ein ruhiger Zug ohne direkte Drohung.${!pv ? '' : second != null && ev != null && Math.abs(ev - second) < 30 ? ' Hier waren mehrere Züge etwa gleich gut.' : ' Er hält die Stellung zusammen.'}`);
  return T.sort((x, y) => y[0] - x[0]).slice(0, 3).map(x => x[1]);
}
/* Worauf es für die Seite am Zug ankommt */
function plan(fen) {
  const c = new Chess(fen), me = c.turn(), op = oth(me), b = board(fen), T = [], add = (w, s) => T.push([w, s]), ply = (+fen.split(' ')[5] - 1) * 2, heavy = b.filter(p => p && !'pk'.includes(p.t)).length, end = heavy <= 6, d = material(b, me), K = kingOf(b, me), L = kingOf(b, op), mine = (s, t) => b[s] && b[s].c === me && (!t || t.includes(b[s].t));
  if (c.isGameOver()) return [];
  if (c.isCheck()) return ['Du stehst im Schach. Prüfe alle drei Wege: schlagen, dazwischenstellen, wegziehen.'];
  let calm = true; { const w = wants(fen, op); if (w.mate) add(99, `Dein Gegner droht Matt mit ${de(w.mate)}. Das musst du zuerst verhindern.`); const s = w.wins.filter(x => b[x].t !== 'p')[0] ?? w.wins[0]; if (s != null && b[s].t !== 'p') calm = false; if (s != null) add(b[s].t === 'p' ? 50 : 90, `${b[s].t === 'q' ? 'Deine Dame' : 'Dein ' + N[b[s].t]} auf ${nm(s)} ist angegriffen und nicht genug gedeckt. Ziehe ${pron(b[s].t)} weg, decke ${pron(b[s].t)} oder finde eine stärkere Gegendrohung.`); }
  const my = wants(fen, me).wins.filter(s => b[s].t !== 'p'); if (my.length) calm = false; if (my.length) add(88, `${nom(b[my[0]].t)} deines Gegners auf ${nm(my[0])} ist nicht genug gedeckt. Rechne nach, ob du ${pron(b[my[0]].t)} gewinnen kannst.`);
  const home = me === 'w' ? [1, 6, 2, 5] : [57, 62, 58, 61], und_ = home.filter((s, i) => mine(s, i < 2 ? 'n' : 'b')), rights = fen.split(' ')[2], can = me === 'w' ? /[KQ]/.test(rights) : /[kq]/.test(rights);
  if (ply < 30 && !end) { if (und_.length) add(60 + und_.length * 4, `Entwickle weiter: ${und(und_.map(s => (b[s].t === 'n' ? 'der Springer auf ' : 'der Läufer auf ') + nm(s)))} ${und_.length > 1 ? 'stehen' : 'steht'} noch auf dem Startfeld.`); if (can) add(62, 'Bring deinen König mit der Rochade in Sicherheit, bevor sich das Zentrum öffnet.'); }
  if (calm && d >= 3) add(66, 'Du hast mehr Material. Tausche Figuren (nicht Bauern) und vermeide unnötige Verwicklungen.'); else if (calm && d <= -3) add(64, 'Du hast weniger Material. Vermeide Figurentausch und suche aktive Züge und Drohungen.');
  const pp = all(s => mine(s, 'p') && passed(b, s) && rel(s, me) >= 3).sort((x, y) => rel(y, me) - rel(x, me)), oq = all(s => b[s] && b[s].c === op && b[s].t === 'p' && passed(b, s) && rel(s, op) >= 4).sort((x, y) => rel(y, op) - rel(x, op));
  if (pp.length) add(55 + rel(pp[0], me) * 2, `Dein Freibauer auf ${nm(pp[0])} ist ein Trumpf. Stütze ihn und schiebe ihn vor, wenn es sicher ist.`);
  if (oq.length) add(56 + rel(oq[0], op) * 2, `Achte auf den gegnerischen Freibauern auf ${nm(oq[0])}. Stelle eine Figur davor oder greife ihn an.`);
  const rk = all(s => mine(s, 'r')), open = [0, 1, 2, 3, 4, 5, 6, 7].filter(f => !pawns(b, f) && !rk.some(s => (s & 7) === f)); if (rk.length && open.length && open.length < 5) add(45, `Die ${'abcdefgh'[open[0]]}-Linie ist offen. Dort gehört ein Turm hin.`);
  if (end) { if (!b.some(p => p && p.c === op && p.t === 'q') && (Math.abs((K & 7) - 3.5) > 2 || rel(K, me) < 2)) add(57, 'Im Endspiel gehört dein König nach vorn, Richtung Zentrum oder zu den Bauern.'); }
  else { const sh = (k, s) => all(i => b[i] && b[i].c === s && b[i].t === 'p' && Math.abs((i & 7) - (k & 7)) <= 1 && Math.abs((i >> 3) - (k >> 3)) <= 2).length; if (b.some(p => p && p.c === me && p.t === 'q') && sh(L, op) <= 1 && ply > 16 && !(me === 'w' ? /[kq]/ : /[KQ]/).test(rights)) add(54, 'Der gegnerische König hat kaum Bauernschutz. Bring Dame und weitere Figuren in seine Nähe.'); if (b.some(p => p && p.c === op && p.t === 'q') && sh(K, me) <= 1 && ply > 16 && !can) add(53, 'Dein König hat kaum Bauernschutz. Halte Verteidiger in seiner Nähe.');
    if (ply >= 20) { const bad = all(s => mine(s, ply < 36 ? 'nb' : 'nbr') && !und_.includes(s)).map(s => [reach(b, s).filter(x => !b[x] && see((() => { const n = b.slice(); n[x] = n[s]; n[s] = null; return n; })(), x, op) === 0).length, s]).sort((x, y) => x[0] - y[0])[0]; if (bad && bad[0] <= 1) add(48, `Deine passivste Figur ist der ${N[b[bad[1]].t]} auf ${nm(bad[1])}. Suche ihm ein besseres Feld.`); } }
  if (!T.length) add(1, 'Es gibt keine direkten Drohungen. Verbessere die Figur, die am wenigsten tut, und prüfe vorher Schachs, Schlagzüge und Drohungen.');
  return T.sort((x, y) => y[0] - x[0]).slice(0, 3).map(x => x[1]);
}
/* Die n wichtigsten Sätze, der Ausblick auf den Folgezug immer zuletzt */
const say = (l, n) => l.slice(0, n).sort((a, b) => a.startsWith('Danach ist') - b.startsWith('Danach ist')).join(' ');
/* Zieht der Gegner, ist mit „Gegner" im Text der Nutzer gemeint */
const you = t => t.replace(/Der Gegner muss/g, 'Du musst').replace(/zwingt den Gegner/g, 'zwingt dich').replace(/den gegnerischen (König|Leichtfiguren|Bauern)/g, 'deinen $1').replace(/Kein gegnerischer Bauer/g, 'Kein Bauer von dir');
const pvOf = (raw, i) => raw.p[i] ? raw.p[i].split(' ') : [];
/* Hauptfolge ab Zug i: jede Station mit Stellung, Zug und Idee, am Ende die Bilanz */
function line(d, raw, rp, i, me) {
  const pv = pvOf(raw, i), out = [], c = new Chess(rp.fens[i]), own = c.turn() === me; let prev = rp.mv[i - 1];
  for (let k = 0; k < Math.min(pv.length, 6); k++) { const fen = c.fen(), id = k ? idea(fen, pv[k], pv.slice(k), null, prev) : idea(fen, pv[0], pv, raw.e[i], prev, raw.s[i]), m = play(c, pv[k]); if (!m) break; out.push({ fen, uci: pv[k], san: m.san, mine: m.color === me, idea: m.color === me ? id : id.map(you) }); prev = m; }
  if (out.length) { const o = outcome(rp.fens[i], pv), r = own ? o : -o; out.push({ fen: c.fen(), done: true, last: [prev.from, prev.to], idea: [c.isCheckmate() ? 'Schachmatt.' : raw.e[i] > 90000 ? `Das Matt ist nicht mehr zu verhindern.` : (o == null ? '' : Math.abs(r) < 1 ? 'Am Material hat sich nichts geändert, es geht um die Stellung. ' : r > 0 ? `Unterm Strich gewinnst du ${mat(r)}. ` : `Unterm Strich verlierst du ${mat(-r)}. `) + `Deine Gewinnchance in dieser Folge: ${Math.round(me === 'w' ? d.ww[i] : 100 - d.ww[i])} %.`] }); }
  return out;
}
/* Abschnitte für „Erklären" zum gespielten Zug i */
function explain(g, d, raw, rp, i, me, note) {
  const m = rp.mv[i], own = m.color === me, pv = pvOf(raw, i), cls = d.cls[i], bad = C.BAD.includes(cls), isB = pv[0] === m.lan, S = [], rep = pvOf(raw, i + 1), end = i + 1 >= rp.mv.length && !rep.length, ch = x => Math.round(C.chance((m.color === 'w' ? x : 100 - x) / 100) * 100);
  const mv_ = own ? x => x : you, re_ = own ? you : x => x, did = note || mv_( say(idea(rp.fens[i], m.lan, isB ? pv : null, raw.e[i], rp.mv[i - 1], raw.s[i]), 2));
  const best = pv.length ? idea(rp.fens[i], pv[0], pv, raw.e[i], rp.mv[i - 1], raw.s[i]).map(mv_) : [], bs = de(C.pvSan(rp.fens[i], raw.p[i], 1)[0] || '');
  S.push([own ? isB || !bad ? 'Die Idee deines Zugs' : 'Was dein Zug wollte' : 'Was dein Gegner macht', did, { fen: rp.fens[i], uci: m.lan, mine: own, text: did }]);
  if (bad && rep.length) {
    const rs = de(C.pvSan(rp.fens[i + 1], raw.p[i + 1], 1)[0] || ''), ri = re_(say(idea(rp.fens[i + 1], rep[0], rep, raw.e[i + 1], m, raw.s[i + 1]), 2)), a = outcome(rp.fens[i + 1], rep), z = outcome(rp.fens[i], pv), got = m.captured ? VAL[m.captured] : 0, dif = raw.e[i] + raw.e[i + 1], x = a == null || z == null || Math.abs(a) > 50 || Math.abs(z) > 50 || dif < (z - got + a) * 60 ? 0 : z - (got - a);
    S.push([own ? 'Das Problem' : 'Deine Chance', `${own ? 'Dein Gegner antwortet' : 'Du antwortest'} am besten mit ${rs}. ${ri}${x >= 2 ? ` ${own ? 'Gegenüber dem besten Zug kostet dich das' : 'Gegenüber dem besten Zug bringt dir das'} ${mat(x)}.` : ''}`, { fen: rp.fens[i + 1], uci: rep[0], mine: !own, text: ri, last: m.lan }]);
  }
  if (!isB && bs) S.push([bad ? `Besser war ${bs}` : `Am genauesten war ${bs}`, say(best, 3), { fen: rp.fens[i], uci: pv[0], mine: own, text: say(best, 3) }]);
  if (cls === 'great') S.push(['Warum das stark ist', 'Alle anderen Züge waren deutlich schwächer.']);
  if (cls === 'sneaky') S.push(['Warum das stark ist', 'Darauf gibt es nur eine gute Antwort, und die ist leicht zu übersehen.']);
  const pl = end ? [] : plan(own ? rp.fens[i] : rp.fens[i + 1]); if (pl.length) S.push([own ? 'Worauf es hier ankam' : 'Worauf es jetzt ankommt', pl, { fen: own ? rp.fens[i] : rp.fens[i + 1], text: pl.join(' ') }]);
  S.push(['Gewinnchance', `${own ? 'Deine' : 'Die deines Gegners'}: ${isB || cls === 'book' ? `${ch(d.ww[i + 1])} %` : `${ch(d.ww[i])} % vor dem Zug, ${ch(d.ww[i + 1])} % danach`}.`]);
  return { secs: S, reply: rep.length ? de(C.pvSan(rp.fens[i + 1], raw.p[i + 1], 1)[0] || '') : '', bestU: pv[0], replyU: rep[0], best: bs, hint: best[0] || '', did, isB };
}
/* Ein Zug in Worten: „Läufer nach a4“ */
const word = m => /^O-O/.test(m.san) ? 'Die Rochade' : `${N[m.piece]} ${m.captured ? 'schlägt auf' : 'nach'} ${m.to}`;
/* Was ein Fehler konkret gekostet hat: t Überschrift, x was danach passiert, r Merksatz, san vorkommende Züge. Alles aus der Hauptfolge von Stockfish auf dem Brett nachgespielt. */
function diag(rp, raw, i, me, his, my) {
  const m = rp.mv[i], op = oth(me), W = word(m), f1 = rp.fens[i + 1], b0 = board(rp.fens[i]), b1 = board(f1), re = pvOf(raw, i + 1), pv = pvOf(raw, i), got = m.captured ? VAL[m.captured] : 0, rs = re.length ? de(C.pvSan(f1, re.join(' '), 1)[0] || '') : '', bs = de(C.pvSan(rp.fens[i], pv.join(' '), 1)[0] || ''), san = [[rs, op], [bs, me]];
  const folge = L => { san.push(...L.map((s, k) => [s, k % 2 ? me : op])); return `Dein Gegner spielt ${L[0]}.${L.length > 2 ? ` Nach ${L[1]} folgt ${L[2]}${L.length > 4 ? `, nach ${L[3]} dann ${L[4]}` : ''}.` : ''}`; };
  if (raw.e[i + 1] > 90000) { const n = 100000 - raw.e[i + 1]; return { key: 'matt', t: `${W} erlaubt Matt in ${n}.`, x: `Dein Gegner ${n === 1 ? 'setzt mit' : 'beginnt mit'} ${rs}${n === 1 ? ' matt' : ''}.`, r: 'Prüfe vor jedem Zug alle Schachs, die dein Gegner danach geben kann.', san }; }
  if (raw.e[i] > 90000) { const n = 100000 - raw.e[i]; return { key: 'mattwin', t: `Du hattest ein Matt in ${n}.`, x: `Statt ${de(m.san)} ${n === 1 ? 'setzt' : 'gewinnt'} ${bs}${n === 1 ? ' sofort matt' : ''}.`, r: 'Rechne jedes Schach zu Ende, wenn der gegnerische König offen steht.', san }; }
  const z = re.length ? outcome(f1, re) : null, lost = z == null || Math.abs(z) > 50 ? 0 : z - got, zb = pv.length ? outcome(rp.fens[i], pv) : null, win = zb == null || Math.abs(zb) > 50 || zb < 1 || zb + lost < 1 ? 0 : zb;
  /* Erste Figur, die der Gegner schlägt, ohne dass zurückgeschlagen wird */
  let v = null; { const c = new Chess(f1), L = [], back = []; let bal = -got; for (let k = 0; k < Math.min(5, re.length); k++) { const y = play(c, re[k]); if (!y) break; L.push(de(y.san)); if (y.captured) bal += (k % 2 ? -1 : 1) * VAL[y.captured]; if (k % 2 && y.captured) back.push(y); if (k % 2 === 0 && y.captured && bal >= 1 && !(re[k + 1] && re[k + 1].slice(2, 4) === y.to)) { v = { s: sq(y.to), t: y.captured, L, back, k }; break; } } }
  if (lost >= 1 && v) {
    const vs = nm(v.s), stood = b1[v.s] && b1[v.s].c === me && b1[v.s].t === v.t, what = VAL[v.t] === lost && stood ? acc(v.t) + ' auf ' + vs : mat(lost), R = (x, r, key) => ({ key, t: `${W} kostet dich ${what}.`, x: `${folge(v.L)}${x ? ' ' + x : ''}`, r, san });
    const defl = v.back.find(y => attackers(b1, v.s, me).includes(sq(y.from)));
    if (v.k === 0 && vs === m.to) return R(attackers(b1, v.s, me).length ? `${nom(v.t)} ist dort nicht genug gedeckt.` : `${nom(v.t)} ist dort ungedeckt.`, 'Bevor du loslässt: Kann die Figur auf dem neuen Feld geschlagen werden?', 'hin');
    if (stood && defl) return R(`${nom(defl.piece)} von ${defl.from} muss zurückschlagen und deckt ${vs} dann nicht mehr.`, 'Achte bei jedem Tausch darauf, was die zurückschlagende Figur gedeckt hat.', 'deck');
    if (stood && see(b0, v.s, op) >= 1) return R(`${nom(v.t)} auf ${vs} war schon vor deinem Zug bedroht.`, 'Kümmere dich zuerst um die Drohung deines Gegners, dann um deinen eigenen Plan.', 'droh');
    if (stood && attackers(b0, v.s, me).includes(sq(m.from)) && !attackers(b1, v.s, me).includes(sq(m.to))) return R(`Vorher hat ${nom(m.piece).toLowerCase().replace(/ (.)/, (_, c) => ' ' + c.toUpperCase())} ${vs} gedeckt.`, 'Bevor du eine Figur wegziehst: Was hat sie bisher gedeckt?', 'deck');
    if (his && !['hanging', 'combo'].includes(his.m) && !his.mate) { const s = idea(f1, re[0], re, raw.e[i + 1], m, raw.s[i + 1])[0]; return R(s ? you(s) : '', C.info(his)[1] || 'Rechne die Schlagzüge deines Gegners zu Ende.', 'zu' + his.m); }
    return R('', v.k ? 'Rechne die Schlagzüge deines Gegners zu Ende, bevor du ziehst.' : 'Prüfe vor jedem Zug, welche deiner Figuren danach geschlagen werden kann.', 'zug');
  }
  const good = idea(rp.fens[i], pv[0], pv, raw.e[i], rp.mv[i - 1], raw.s[i])[0] || '';
  if (win >= 1) return { key: 'takt', t: `${W} lässt ${mat(win)} liegen.`, x: `Mit ${bs} hättest du ${mat(win)} gewonnen.${bs.includes('x') || !good || /^Ein ruhiger/.test(good) ? '' : ' ' + good}`, r: my && C.info(my)[1] && my.m !== 'combo' ? C.info(my)[1] : 'Schau vor jedem Zug zuerst auf Schachs und Schlagzüge.', san };
  const c = new Chess(rp.fens[i]), bm = play(c, pv[0]), s = re.length ? idea(f1, re[0], re, raw.e[i + 1], m, raw.s[i + 1])[0] : '', p = plan(rp.fens[i])[0] || '';
  return { key: 'pos', t: `Statt ${W.replace(/^Die/, 'der')} war ${bm ? word(bm).replace(/^Die/, 'die') : bs} stärker.`, x: `Dein Gegner antwortet am besten mit ${rs}.${s && !/^Ein ruhiger/.test(s) ? ' ' + you(s) : ''}`, r: /droht Matt|im Schach|angegriffen|nicht genug gedeckt|^Entwickle|Rochade|Freibauer|Im Endspiel/.test(p) ? p : '', rl: 'Darauf kam es an', san };
}
/* Fazit: die drei wichtigsten Punkte einer Partie, jedes Thema nur einmal, das Teuerste zuerst.
   t = was tun, x = was in dieser Partie passiert ist, i = passender Zug */
function three(g, d, raw, rp, M) {
  const k = M.w ? 0 : 1, me = M.w ? 'w' : 'b', by = new Map(), wv = i => Math.round(C.chance((M.w ? d.ww[i] : 100 - d.ww[i]) / 100) * 100), ci = C.clockInfo(g, M.w), no = i => C.no(i) + de(g.san[i]), best = i => de(C.pvSan(rp.fens[i], raw.p[i], 1)[0] || '');
  const add = (key, w, t, x, i) => { const e = by.get(key); if (!e) by.set(key, { key, w, top: w, n: 1, t, x, i }); else { e.w += w; e.n++; if (w > e.top) Object.assign(e, { top: w, t, x, i }); } };
  d.loss.forEach((l, i) => {
    if (i % 2 !== k || !C.BAD.includes(d.cls[i]) || !raw.p[i] || raw.p[i].split(' ')[0] === rp.mv[i].lan) return;
    const his = d.tac.find(t => t.i === i + 1 && t.c !== me), my = d.tac.find(t => t.i === i && t.c === me && !t.found), z = diag(rp, raw, i, me, his, my);
    add(z.key === 'pos' ? d.ph[i] : z.key, l, z.t, z.x, i); const e = by.get(z.key === 'pos' ? d.ph[i] : z.key); if (e.i === i) Object.assign(e, { r: z.r, rl: z.rl, san: z.san, cost: wv(i) - wv(i + 1) });
  });
  if (M.score < 1 && d.adv[k] != null) add('conv', .45, 'Bring Gewinnstellungen sicher nach Hause: Drohungen stoppen, dann Figuren tauschen.', `Ab Zug ${(d.adv[k] >> 1) + 1} standest du klar auf Gewinn, am Ende wurde es ${M.score ? 'nur ein Remis' : 'eine Niederlage'}.`, Math.min(d.adv[k], g.san.length) - 1);
  if (ci) {
    const low = ci.left.filter(x => x < .1).length; if (g.how === 'time' && !M.score) add('uhr', .6, 'Teile dir die Zeit besser ein.', 'Du hast auf Zeit verloren. Spiele die ersten zehn Züge zügiger und heb dir Zeit für später auf.', null); else if (low >= 3) add('uhr', .2, 'Teile dir die Zeit besser ein.', `Bei ${low} Zügen hattest du weniger als 10 % deiner Zeit übrig.`, null);
  }
  /* Eröffnungsregeln, am Brett geprüft */
  const at_ = Math.min(rp.fens.length - 1, 24), b = board(rp.fens[at_]), own = rp.mv.map((m, i) => [m, i]).filter(([m]) => m.color === me), cast = own.find(([m]) => /^O-O/.test(m.san)), noQ = all(i => b[i] && b[i].t === 'q').length < 2;
  if (at_ >= 24) {
    const hs = (me === 'w' ? [[1, 'n'], [6, 'n'], [2, 'b'], [5, 'b']] : [[57, 'n'], [62, 'n'], [58, 'b'], [61, 'b']]).filter(([q, t]) => b[q] && b[q].c === me && b[q].t === t && !own.some(([m, i]) => i < 24 && m.from === nm(q))).map(x => x[0]);
    if (hs.length >= 2) add('entw', .06 + hs.length * .02, 'Bring in den ersten zwölf Zügen alle Leichtfiguren ins Spiel.', `Nach Zug 12 ${`standen ${und(hs.map(q => (b[q].t === 'n' ? 'der Springer auf ' : 'der Läufer auf ') + nm(q)))}`} noch auf dem Startfeld.`, Math.min(23, g.san.length - 1));
    if (!noQ && (!cast || cast[1] >= 28)) add('roch', .1, 'Rochiere früher, am besten bis Zug 10.', cast ? `Du hast erst im ${(cast[1] >> 1) + 1}. Zug rochiert.` : 'Du hast in dieser Partie nicht rochiert, obwohl die Damen noch auf dem Brett waren.', cast ? cast[1] : 23);
  }
  const out = [...by.values()].sort((x, y) => y.w - x.w).slice(0, 3), big = [...by.values()].filter(e => !['conv', 'uhr', 'entw', 'roch'].includes(e.key)).sort((x, y) => y.top - x.top)[0];
  /* Der teuerste einzelne Fehler gehört immer dazu, auch wenn sich kleinere summieren */
  if (big && !out.includes(big)) out[out.length - 1] = big;
  out.forEach(e => { if (e.n > 1 && e.r && !/^[ome]$/.test(e.key)) e.r += ` (In dieser Partie ${e.n}-mal.)`; });
  /* Saubere Partie: kleinere Ungenauigkeiten, dann ehrlich als allgemein gekennzeichnete Tipps */
  const used = new Set(out.map(e => e.i)), small = d.loss.map((l, i) => [l, i]).filter(([l, i]) => i % 2 === k && l > .015 && d.cls[i] !== 'book' && !used.has(i) && raw.p[i]).sort((x, y) => y[0] - x[0]);
  if (out.length < 3 && small.length) { const i = small[0][1], w = say(idea(rp.fens[i], raw.p[i].split(' ')[0], raw.p[i].split(' '), raw.e[i], rp.mv[i - 1], raw.s[i]), 1); out.push({ key: 'fein', i, t: `${word(rp.mv[i])} war in Ordnung, es ging aber genauer.`, x: `${no(i)} war gut, ${best(i)} noch etwas besser.`, r: w, rl: 'Die Idee' }); }
  for (const [t, x] of [['Schau vor jedem Zug auf Schachs, Schlagzüge und Drohungen.', 'Mit dieser Gewohnheit bleiben Partien sauber.'], ['Verbessere in ruhigen Stellungen deine schlechteste Figur.', 'So findest du auch ohne Taktik einen guten Plan.'], ['Wiederhole die Eröffnung dieser Partie.', 'Dann sparst du am Anfang Zeit für die schweren Stellungen.']]) if (out.length < 3) out.push({ key: 'allg', i: null, t, x: 'Allgemeiner Tipp: ' + x, r: '' });
  for (const e of out) {
    if (e.i == null) continue; const i = e.i, pv = pvOf(raw, i), re = pvOf(raw, i + 1)[0];
    if (['conv', 'entw', 'roch'].includes(e.key) || !pv.length) { e.v = [{ cap: 'Die Stellung', ply: i + 1, fen: rp.fens[i + 1], text: e.key === 'entw' ? e.x : '', last: rp.mv[i].lan }]; continue; }
    const id = say(idea(rp.fens[i], pv[0], pv, raw.e[i], rp.mv[i - 1], raw.s[i]), 1); e.who = { played: de(g.san[i]), best: best(i), reply: re ? de(C.pvSan(rp.fens[i + 1], raw.p[i + 1], 1)[0] || '') : '', san: e.san || [] };
    e.v = [{ cap: 'Gespielt', move: e.who.played, reply: e.who.reply, ply: i + 1, fen: rp.fens[i + 1], uci: re, mine: false, last: rp.mv[i].lan, bad: 1 }, { cap: 'Besser', move: e.who.best, ply: i + 1, b: 1, fen: rp.fens[i], uci: pv[0], mine: true, text: id }];
  }
  return out;
}
return { say, three, idea, plan, line, explain };
})();
if (typeof module !== 'undefined') module.exports = Why;
