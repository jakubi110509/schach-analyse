/* Oberfläche: Daten laden, Analyse-Warteschlange, Ansichten. Die Schachlogik steht in core.js. */
{
const C = Core, $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => x == null ? '–' : Math.round(x * 100) + ' %', dec = (x, n = 1) => x == null ? '–' : x.toFixed(n).replace('.', ',');
const COL = { brilliant: '#0f9e94', great: '#4a7fc1', best: '#2c9a57', excellent: '#4f9d5c', good: '#718a6b', book: '#94714f', forced: '#85788c', inaccuracy: '#c99700', mistake: '#dd7a1c', miss: '#d9584a', blunder: '#b81f2d' };
const mk = c => `<i class="mk" style="background:${COL[c]}">${C.CLS[c][1]}</i>`;
const ls = { get(k) { try { return localStorage.getItem('sa.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('sa.' + k, v); } catch (e) {} } };
C.loadBook(OPENINGS);

/* ---------- Speicher ---------- */
const mem = new Map();
const dbp = new Promise(r => { try { const q = indexedDB.open('schach-analyse', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } });
const kv = async (mode, fn) => { const d = await dbp; if (!d) return null; return new Promise(r => { try { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => r(q && q.result); t.onerror = t.onabort = () => r(null); } catch (e) { r(null); } }); };
const put = (k, v) => { mem.set(k, v); return kv('readwrite', s => s.put(v, k)); };
const get = async k => mem.has(k) ? mem.get(k) : kv('readonly', s => s.get(k));

/* ---------- Zustand ---------- */
const S = { me: '', games: [], an: new Map(), demo: false, view: 'home', rep: 'opening', cls: '', n: 100, page: 40, game: null, ply: 0, flip: false, from: 'home', q: [], busy: null, total: 0, done: 0, find: '', res: '' };
const D = g => { const a = S.an.get(g.id); return a ? a.d : null; };
const M = g => C.mine(g, S.me);
const status = t => { $('status').textContent = t; };
const list = () => S.games.filter(g => !S.cls || g.cls === S.cls).slice(0, S.n);
async function setGames(me, games, demo) {
  S.me = me; S.demo = !!demo;
  const seen = new Set();
  S.games = games.filter(g => C.mine(g, me) && !seen.has(g.id) && seen.add(g.id)).sort((a, b) => b.end - a.end);
  S.q = []; S.total = S.done = 0; S.game = null;
  const d = await dbp;
  if (d && !demo) {
    const ids = new Set(S.games.map(g => g.id));
    await new Promise(r => { try { const q = d.transaction('kv').objectStore('kv').openCursor(IDBKeyRange.bound('an:', 'an:\uffff')); q.onsuccess = () => { const c = q.result; if (!c) return r(); const id = c.key.slice(3); if (ids.has(id)) S.an.set(id, c.value); c.continue(); }; q.onerror = () => r(); } catch (e) { r(); } });
    for (const g of S.games) { const a = S.an.get(g.id); if (a && a.d.v !== C.VERSION) a.d = C.derive(g, a.raw); }
  }
  const cnt = {}; S.games.forEach(g => cnt[g.cls] = (cnt[g.cls] || 0) + 1);
  const ks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); S.cls = ks[0] || '';
  $('s-cls').innerHTML = ks.map(k => `<option value="${k}">${C.CLASSES[k] || esc(k)} (${cnt[k]})</option>`).join('') + (ks.length > 1 ? '<option value="">Alle Bedenkzeiten</option>' : '');
  if (S.view === 'game' || S.view === 'import') S.view = 'home';
}

/* ---------- Chess.com ---------- */
const API = 'https://api.chess.com/pub/player/';
async function loadUser(name, months) {
  name = name.trim().replace(/^@/, ''); if (!/^[\w-]{2,40}$/.test(name)) return status('Bitte gib einen gültigen Benutzernamen ein.');
  const btn = $('f-user').querySelector('button'); btn.disabled = true;
  try {
    status('Suche ' + name + ' auf Chess.com …');
    const r = await fetch(API + name.toLowerCase() + '/games/archives');
    if (r.status === 404) return status('Diesen Benutzernamen gibt es auf Chess.com nicht.');
    if (!r.ok) throw Object.assign(new Error(), { http: r.status });
    const arch = (await r.json()).archives.slice(-months), old = (await get('user:' + name.toLowerCase())) || { months: {} }, all = [];
    for (let i = 0; i < arch.length; i++) {
      status(`Lade Monat ${i + 1} von ${arch.length} …`);
      const k = arch[i].slice(-7), past = i < arch.length - 1;
      if (past && old.months[k]) { all.push(...old.months[k]); continue; }
      let x = await fetch(arch[i]).catch(() => null);
      if (!x || (!x.ok && x.status !== 429)) x = await fetch(arch[i] + '/pgn'); /* Ausweichweg: offizieller PGN-Download */
      if (!x.ok) throw Object.assign(new Error(), { http: x.status });
      old.months[k] = C.parseMany(await x.text()); all.push(...old.months[k]);
    }
    if (!all.length) return status('Für ' + name + ' wurden keine Partien gefunden.');
    old.name = name; await put('user:' + name.toLowerCase(), old); ls.set('user', name);
    await setGames(name, all); S.months = months; ready(); enqueue(list().slice(0, 10)); render();
  } catch (e) {
    if (e.http) status(`Chess.com antwortet gerade nicht (Fehler ${e.http}). Versuch es in einer Minute noch einmal.`);
    else { ls.set('user', name); status('Chess.com ist von hier aus nicht direkt erreichbar. Lade die Partien per Import.'); show('import'); }
  } finally { btn.disabled = false; }
}
function ready() { status(S.demo ? 'Beispieldaten: Computerpartien, keine echten Spieler. Gib oben deinen Namen ein.' : `${S.me}: ${S.games.length} Partien geladen, ${S.games.filter(D).length} analysiert.`); }
async function importText(t, name) {
  const gs = C.parseMany(t); if (!gs.length) return 'Darin wurden keine Partien gefunden. Erwartet wird PGN oder die JSON-Antwort von Chess.com.';
  const c = {}; gs.forEach(g => [g.white, g.black].forEach(n => { const k = n.toLowerCase(); (c[k] = c[k] || { n: 0, name: n }).n++; }));
  let me = name && c[name.toLowerCase()] ? name : null;
  if (!me && name) return `In diesen Partien kommt „${name}“ nicht vor.`;
  if (!me) me = Object.values(c).sort((a, b) => b.n - a.n)[0].name;
  const k = 'user:' + me.toLowerCase(), old = (await get(k)) || { months: {} }, seen = new Set(gs.map(g => g.id));
  old.months.import = gs.concat((old.months.import || []).filter(g => !seen.has(g.id))); old.name = me; await put(k, old); ls.set('user', me); $('i-user').value = me;
  await setGames(me, Object.values(old.months).flat()); ready(); enqueue(list().slice(0, 10)); render(); return null;
}

/* ---------- Engine ---------- */
let pool = null;
const engineReady = () => typeof ENGINE_WASM !== 'undefined' ? Promise.resolve() : new Promise((r, j) => { const s = document.querySelector('script[src="engine.js"]'); if (!s) return j(new Error('engine')); s.addEventListener('load', r); s.addEventListener('error', j); });
async function getPool() {
  if (pool) return pool; await engineReady();
  const url = URL.createObjectURL(new Blob([`self.__w=Uint8Array.from(atob("${ENGINE_WASM}"),c=>c.charCodeAt(0));`, ENGINE_JS], { type: 'text/javascript' }));
  const n = C.clamp((navigator.hardwareConcurrency || 2) >> 1, 1, 3), mkw = () => new Promise((res, rej) => {
    const w = new Worker(url), o = { cb: null, out: [], w }; const to = setTimeout(() => rej(new Error('timeout')), 30000);
    w.onerror = e => { clearTimeout(to); rej(new Error(e.message)); if (o.fail) o.fail(new Error(e.message)); };
    w.onmessage = e => { const s = String(e.data); if (s === 'readyok') { clearTimeout(to); return res(o); } if (s.startsWith('info')) o.out.push(s); else if (s.startsWith('bestmove') && o.cb) o.cb(); };
    for (const c of ['uci', 'setoption name MultiPV value 2', 'isready']) w.postMessage(c);
  });
  return pool = await Promise.all(Array.from({ length: n }, mkw));
}
const evalPos = (o, fen, nodes) => new Promise((res, rej) => {
  o.out = []; o.fail = rej;
  o.cb = () => {
    const b = [null, null];
    for (const l of o.out) { const m = /multipv (\d) score (cp|mate) (-?\d+) (?!lower|upper).* pv (.*)/.exec(l); if (m && m[1] < 3) b[m[1] - 1] = [m[2] === 'cp' ? +m[3] : m[3] > 0 ? 100000 - m[3] : -100000 - m[3], m[4].trim()]; }
    b[0] ? res(b) : rej(new Error('leer'));
  };
  o.w.postMessage('position fen ' + fen); o.w.postMessage('go nodes ' + nodes);
});
const NODES = { fast: 25000, std: 70000, deep: 300000 };
async function analyse(g) {
  const p = await getPool(), rp = C.replay(g), n = rp.fens.length, raw = { e: Array(n), p: Array(n).fill(''), s: Array(n).fill(null) }; let next = 0, fin = 0;
  if (rp.end != null) { raw.e[n - 1] = rp.end; }
  const lim = rp.end != null ? n - 1 : n, nodes = NODES[ls.get('level')] || NODES.std;
  await Promise.all(p.map(async o => {
    while (next < lim) {
      const i = next++, b = await evalPos(o, rp.fens[i], nodes);
      raw.e[i] = b[0][0]; raw.p[i] = b[0][1].split(' ').slice(0, 12).join(' '); raw.s[i] = b[1] && b[1][0];
      fin++; $('prog').style.width = (S.done + fin / lim) / Math.max(1, S.total) * 100 + '%';
      if (S.busy === g && S.view === 'game' && S.game === g && $('ga')) $('ga').textContent = `Analyse läuft: ${Math.round(fin / lim * 100)} %`;
    }
  }));
  const a = { raw, d: C.derive(g, raw, rp) }; S.an.set(g.id, a); if (!S.demo) put('an:' + g.id, a);
}
function enqueue(gs, front) {
  gs = gs.filter(g => !D(g) && S.busy !== g); const fresh = gs.filter(g => !S.q.includes(g));
  if (!S.q.length && !S.busy) { S.total = S.done = 0; }
  S.total += fresh.length; S.q = front ? gs.concat(S.q.filter(g => !gs.includes(g))) : S.q.concat(fresh);
  if (!S.busy) work();
}
async function work() {
  while (S.q.length) {
    const g = S.busy = S.q.shift();
    if (S.view !== 'import') status(`Stockfish analysiert Partie ${S.done + 1} von ${S.total} …`);
    try { await analyse(g); } catch (e) {
      if (pool) pool.forEach(o => o.w.terminate()); pool = null; S.busy = null; S.q = []; $('prog').style.width = 0;
      status('Die Analyse-Engine konnte nicht arbeiten. Lade die Seite neu oder nimm einen anderen Browser.'); return;
    }
    S.busy = null; S.done++;
    if (!S.games.includes(g)) continue;
    if (S.view === 'game') { if (S.game === g) render(); } else if (S.view !== 'import') { const y = scrollY, a = document.activeElement && document.activeElement.id, open = [...document.querySelectorAll('details[open]')].map(x => x.id); if (a !== 'q') { render(); open.forEach(i => $(i) && ($(i).open = true)); scrollTo(0, y); } }
  }
  $('prog').style.width = 0; ready();
}

/* ---------- Diagramme ---------- */
const charts = []; let ro = null;
function chart(id, draw) { charts.push([id, draw]); return `<svg class="ch" id="${id}" role="img"></svg><div class="tip" id="${id}-t"></div>`; }
function drawAll() { if (ro) ro.disconnect(); ro = new ResizeObserver(es => es.forEach(e => e.target._d && e.target._d())); for (const [id, d] of charts) { const s = $(id); if (s) { s._d = () => d(s, s.clientWidth, s.clientHeight); ro.observe(s); } } }
/* series: [{v:[..],c,name,fill}], o:{lo,hi,lab(i),fmt,mid,go(i)} */
const lineChart = (series, o) => (svg, W, H) => {
  const all = series.flatMap(s => s.v).filter(x => x != null); if (!all.length || !W) return;
  let lo = o.lo ?? Math.min(...all), hi = o.hi ?? Math.max(...all); if (o.lo == null) { const p = Math.max(10, (hi - lo) * .12); lo = Math.floor((lo - p) / 10) * 10; hi = Math.ceil((hi + p) / 10) * 10; } if (hi === lo) hi = lo + 1;
  const L = 44, R = 10, T = 12, B = 24, n = Math.max(...series.map(s => s.v.length)), x = i => L + (n < 2 ? .5 : i / (n - 1)) * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (H - T - B), f = o.fmt || (v => Math.round(v));
  let h = [lo, (lo + hi) / 2, hi].map(v => `<path d="M${L} ${y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${f(v)}</text>`).join('');
  for (const s of series) {
    const p = s.v.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean), d = p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(''); if (!p.length) continue;
    if (s.fill) h += `<path d="${d}L${p[p.length - 1][0]} ${y(lo)}L${p[0][0]} ${y(lo)}Z" fill="${s.c}" opacity=".16"/>`;
    h += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 5"' : ''}/>`; const e = p[p.length - 1]; if (!s.dash) h += `<circle cx="${e[0]}" cy="${e[1]}" r="4.5" fill="${s.c}"/>`;
  }
  if (o.marks) h += o.marks.map(m => `<circle cx="${x(m.i)}" cy="${y(series[0].v[m.i])}" r="4.5" fill="${m.c}" stroke="var(--bg)"/>`).join('');
  h += `<text x="${L}" y="${H - 4}">${esc(o.lab(0))}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${esc(o.lab(n - 1))}</text><path class="cur" stroke="var(--ink)" d=""/>`;
  svg.innerHTML = h; const at = i => svg.querySelector('.cur').setAttribute('d', i == null ? '' : `M${x(i)} ${T}V${H - B}`); if (o.cur != null) at(o.cur());
  svg._at = at; const hit = e => { const r = svg.getBoundingClientRect(), i = C.clamp(Math.round((e.clientX - r.left - L) / (W - L - R) * (n - 1)), 0, n - 1); at(i); $(svg.id + '-t').textContent = o.lab(i) + ': ' + series.filter(s => s.v[i] != null).map(s => (s.name ? s.name + ' ' : '') + f(s.v[i])).join(', '); return i; };
  svg.onpointermove = hit; svg.onclick = e => { const i = hit(e); if (o.go) o.go(i); };
};
const stackChart = (rows, o) => (svg, W, H) => { /* rows:[{v:[..]}], o:{c,names,lab} */
  const n = rows.length; if (!n || !W) return; const mx = Math.max(2, ...rows.map(r => r.v.reduce((a, b) => a + b, 0))), L = 30, B = 24, T = 10, bw = (W - L) / n, y = v => (H - B - T) * v / mx;
  let h = [0, Math.ceil(mx / 2), mx].map(v => `<path d="M${L} ${H - B - y(v)}H${W}" stroke="var(--line)"/><text x="${L - 6}" y="${H - B - y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  rows.forEach((r, i) => { let b = H - B; r.v.forEach((v, k) => { const t = y(v); b -= t; h += `<rect x="${L + i * bw + bw * .1}" y="${b}" width="${Math.max(1, bw * .8)}" height="${t}" fill="${o.c[k]}"/>`; }); });
  h += `<text x="${L}" y="${H - 4}">${esc(o.lab(0))}</text><text x="${W}" y="${H - 4}" text-anchor="end">${esc(o.lab(n - 1))}</text>`; svg.innerHTML = h;
  const hit = e => { const r = svg.getBoundingClientRect(), i = C.clamp(Math.floor((e.clientX - r.left - L) / bw), 0, n - 1); $(svg.id + '-t').textContent = o.lab(i) + ': ' + rows[i].v.map((v, k) => v + ' ' + o.names[k]).join(', '); return i; }; svg.onpointermove = hit; svg.onclick = hit;
};
const key = a => `<div class="key">${a.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
const hbars = (rows, mx, fmt) => { mx = mx || Math.max(1, ...rows.map(r => r[1] || 0)); return rows.map(r => `<div class="hb"><span>${esc(r[0])}</span><i style="width:${(r[1] || 0) / mx * 100}%;${r[2] ? 'background:' + r[2] : ''}"></i><b>${r[1] == null ? '–' : fmt ? fmt(r[1]) : r[1]}</b></div>`).join(''); };

/* ---------- Bausteine ---------- */
const day = t => t ? new Date(t * 1000).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
const HOW = { time: 'auf Zeit', mate: 'durch Matt', resign: 'durch Aufgabe', abandon: 'durch Abbruch' };
const cl = s => s === 1 ? 'w' : s ? 'd' : 'l', le = s => s === 1 ? 'S' : s ? 'R' : 'N', word = s => s === 1 ? 'Sieg' : s ? 'Remis' : 'Niederlage';
const accOf = (g, k) => g.acc && g.acc[k] != null ? g.acc[k] : D(g) ? D(g).acc[k] : null;
const wdl = (w, d, l) => { const n = w + d + l || 1; return `<div class="bar"><i class="w" style="width:${w / n * 100}%"></i><i class="d" style="width:${d / n * 100}%"></i><i class="l" style="width:${l / n * 100}%"></i></div>`; };
const rowGame = g => { const m = M(g), a = accOf(g, m.w ? 0 : 1); return `<button class="game" data-g="${esc(g.id)}"><i class="${cl(m.score)}">${le(m.score)}</i><span><strong>${esc(m.opp)}${m.oppElo ? ' (' + m.oppElo + ')' : ''}</strong><small>${m.w ? 'Weiß' : 'Schwarz'}, ${esc(C.opening(g).fam)}</small><small>${word(m.score)} ${m.score === .5 ? '' : HOW[g.how] || ''}, ${day(g.end)}</small></span><span><b>${a == null ? '–' : dec(a)}</b><small>${a == null ? (S.q.includes(g) || S.busy === g ? 'wartet' : 'offen') : 'Accuracy'}</small></span></button>`; };
const anNote = L => { const n = L.filter(D).length, r = L.length - n; return r ? `<div class="note"><p><strong>${n} von ${L.length} Partien analysiert.</strong> Dieser Bereich nutzt nur analysierte Partien.</p><button class="go" data-an="20">${Math.min(20, r)} weitere analysieren</button></div>` : ''; };
const empty = t => `<p class="mut">${t}</p>`;
const plyBtn = (g, i, t, c) => `<button class="${c}" data-g="${esc(g.id)}" data-p="${i}">${t}</button>`;

/* ---------- Ansichten ---------- */
const V = {
  home() {
    const L = list(), as = [...L].reverse(), sc = f => { const a = L.filter(f), s = v => a.filter(g => M(g).score === v).length; return { n: a.length, w: s(1), d: s(.5), l: s(0) }; };
    if (!L.length) return empty('Keine Partien in dieser Auswahl.');
    const e = as.map(g => M(g).elo).filter(Boolean), diff = e.length ? e[e.length - 1] - e[0] : 0, sk = C.skills(L, S.me, D);
    const elos = as.filter(g => M(g).elo), W = [['Insgesamt', () => 1], ['Mit Weiß', g => M(g).w], ['Mit Schwarz', g => !M(g).w]];
    const bad = C.openings(L, S.me, D).filter(o => o.score < .5).sort((a, b) => (b.n >= 3) - (a.n >= 3) || a.score - b.score || b.n - a.n).slice(0, 5);
    const SK = [['opening', 'Eröffnung'], ['blunder', 'Blunder vermeiden'], ['tactics', 'Taktiken'], ['conversion', 'Conversion'], ['clock', 'Uhr']];
    return `<section><div class="elo"><b>${e.length ? e[e.length - 1] : '–'}</b><span><strong>Elo ${S.cls ? C.CLASSES[S.cls] : 'gemischt'}</strong><br><span class="${diff < 0 ? 'down' : 'up'}">${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${Math.abs(diff)} in ${L.length} Partien</span></span></div>${chart('c-elo', lineChart([{ v: e, c: 'var(--p)', fill: 1 }], { lab: i => elos[i] ? day(elos[i].end) : '' }))}</section>
    <section><h2>Ergebnisse</h2><p class="mut small">Neueste zuerst: S Sieg, R Remis, N Niederlage. Antippen öffnet die Partie.</p><div class="grid">${L.slice(0, 100).map(g => { const m = M(g); return `<button class="${cl(m.score)}" data-g="${esc(g.id)}" aria-label="${word(m.score)} gegen ${esc(m.opp)}">${le(m.score)}</button>`; }).join('')}</div></section>
    <div class="cols"><section><h2>Winrate</h2><div class="wr">${W.map(([t, f]) => { const s = sc(f); return `<div><span><span>${t}</span><b>${s.n ? pct(s.w / s.n) : '–'}</b></span>${wdl(s.w, s.d, s.l)}<small class="mut">${s.w} Siege, ${s.d} Remis, ${s.l} Niederlagen</small></div>`; }).join('')}</div></section>
    <section><h2>Elo nach Bereich</h2><p class="mut small">Schätzung: Vergleich mit deinen Gegnern in denselben Partien.</p><div class="rows">${SK.map(([k, t]) => { const x = sk.out[k]; return `<div class="sk"><span>${t}</span><b>${x.elo || '–'}</b><small>${x.elo ? x.note : `Braucht ${x.need} ${k === 'conversion' ? 'Gewinnstellungen' : k === 'clock' ? 'Partien mit Uhrzeiten' : 'analysierte Partien'}, bisher ${x.n}`}</small></div>`; }).join('')}</div></section></div>
    <section><h2>Hier scheiterst du am meisten</h2>${bad.length ? `<div class="rows">${bad.map(opRow).join('')}</div>` : empty('Keine Eröffnung mit negativer Bilanz in dieser Auswahl.')}</section>${anNote(L)}`;
  },
  games() {
    const L = list().filter(g => (!S.find || (M(g).opp + ' ' + C.opening(g).fam).toLowerCase().includes(S.find.toLowerCase())) && (!S.res || cl(M(g).score) === S.res));
    return `<h2>Spiele</h2><div style="display:flex;gap:8px;margin:12px 0"><input id="q" type="search" placeholder="Gegner oder Eröffnung" aria-label="Suchen" value="${esc(S.find)}" style="flex:1"><select id="s-res" aria-label="Ergebnis">${[['', 'Alle'], ['w', 'Siege'], ['l', 'Niederlagen'], ['d', 'Remis']].map(([v, t]) => `<option value="${v}" ${v === S.res ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div id="gl">${gameList(L)}</div>${anNote(list())}`;
  },
  tactics() {
    const L = list().filter(D), G = { m: {}, t: {} };
    for (const g of L) for (const t of D(g).tac) { const own = (t.c === 'w') === M(g).w, kind = own ? (t.found ? 'f' : 'm') : t.allowed ? 'a' : null; if (!kind) continue; const o = G[t.mate ? 'm' : 't']; (o[t.m] = o[t.m] || { f: [], m: [], a: [] })[kind].push([g, t]); }
    const sec = (title, sub, names, o, order) => { const ks = order || Object.keys(names); return `<section><h2>${title}</h2><p class="mut small">${sub}</p><div class="th"><span>Motiv</span><span>Gefunden</span><span>Verpasst</span><span>Zugelassen</span></div><div class="rows">${ks.map(k => { const x = o[k] || { f: [], m: [], a: [] }, all = ['f', 'm', 'a'].flatMap(c => x[c].map(y => [c, ...y])); return `<details class="tac" id="d-${title[0]}-${k}"><summary><span>${names[k][0]}</span>${['f', 'm', 'a'].map(c => `<b>${x[c].length}</b>`).join('')}</summary><p class="small mut">${names[k][1]}</p><div class="list">${all.slice(0, 60).map(([c, g, t]) => plyBtn(g, c === 'a' ? t.i : t.i + (c === 'f' ? 1 : 0), `${C.no(t.i)}${esc(C.deSan(t.san))} gegen ${esc(M(g).opp)}`, c)).join('') || empty('Noch keine Beispiele.')}</div></details>`; }).join('')}</div></section>`; };
    const { hanging, ...rest } = C.MOTIF;
    return `${anNote(list())}<div style="height:24px"></div>${sec('Hängendes Material', 'Ungedeckte oder zu billig gedeckte Figuren.', { hanging }, G.t)}${sec('Taktiken', 'Zugelassen heißt: Dein eigener Fehler hat dem Gegner die Chance gegeben.', rest, G.t)}${sec('Mattmuster', 'Matt in höchstens sechs Zügen, sortiert nach dem Schlussbild.', C.MATE, G.m)}${key([['var(--win)', 'gefunden'], ['#e0a100', 'verpasst'], ['var(--loss)', 'zugelassen']])}`;
  },
  reports() {
    const R = [['opening', 'Eröffnung'], ['blunder', 'Blunder'], ['tactic', 'Taktik'], ['conv', 'Conversion'], ['clock', 'Uhr']];
    return `<div class="seg">${R.map(([k, t]) => `<button data-rep="${k}" aria-pressed="${k === S.rep}">${t}</button>`).join('')}</div>${REP[S.rep](list(), [...list()].reverse().filter(D))}${S.rep === 'clock' ? '' : anNote(list())}`;
  },
  import() {
    const u = ls.get('user') || '', now = new Date(), ms = [0, 1, 2, 3, 4, 5].map(i => new Date(now.getFullYear(), now.getMonth() - i, 1));
    return `<h2>Partien importieren</h2><section><p>In der Claude-Ansicht darf diese Seite Chess.com nicht selbst abfragen. So kommen deine Partien trotzdem hinein:</p>
    <h3>1. Monat herunterladen</h3>${u ? `<p>Partien von <strong>${esc(u)}</strong>:</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px">${ms.map(d => `<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="${API}${encodeURIComponent(u.toLowerCase())}/games/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, 0)}/pgn">${d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</a>`).join('')}</div>` : '<p>Gib oben zuerst deinen Benutzernamen ein und tippe auf Laden. Dann erscheinen hier die Links.</p>'}
    <h3>2. Dateien auswählen</h3><p><input type="file" id="i-file" multiple aria-label="PGN-Dateien"></p><h3>Oder PGN einfügen</h3><p><textarea id="i-pgn" rows="5" aria-label="PGN-Text"></textarea></p><button class="go" id="b-paste">Text importieren</button><p id="imp-msg" role="alert" style="margin-top:12px"></p></section>
    <section><h3>Analysetiefe</h3><p><select id="s-lev" aria-label="Analysetiefe">${[['fast', 'Schnell'], ['std', 'Standard'], ['deep', 'Gründlich, dauert länger']].map(([k, t]) => `<option value="${k}" ${k === (ls.get('level') || 'std') ? 'selected' : ''}>${t}</option>`).join('')}</select></p><p class="small mut">Gilt für neue Analysen. Alles bleibt in diesem Browser gespeichert.</p></section>
    ${!S.demo && S.months ? '<section><button id="b-more">Ältere Partien von Chess.com laden</button></section>' : ''}<section class="small mut"><p>Zugnoten und Accuracy folgen den veröffentlichten Schwellen, sind aber nicht identisch mit denen von Chess.com. Diese App gehört nicht zu Chess.com.</p><p>Stockfish 10 (<a href="https://github.com/niklasf/stockfish.js">GPLv3, Quellcode</a>), chess.js (BSD), Eröffnungsnamen von Lichess (CC0), Figuren von Colin M.L. Burnett (GPLv2+).</p></section>`;
  },
  game: gameView
};
const gameList = L => (L.length ? L.slice(0, S.page).map(rowGame).join('') : empty('Keine passenden Partien.')) + (L.length > S.page ? `<p style="margin-top:14px"><button id="b-page">Mehr anzeigen (${L.length - S.page})</button></p>` : '');
const opRow = o => `<div class="op"><span><strong>${esc(o.fam)}</strong><strong>${pct(o.score)}</strong></span>${wdl(o.win, o.draw, o.loss)}<span class="small mut"><span>${o.w ? 'mit Weiß' : 'mit Schwarz'}, ${o.n} ${o.n === 1 ? 'Partie' : 'Partien'}: ${o.win} S, ${o.draw} R, ${o.loss} N</span><span>${o.acc == null ? '' : 'Acc. ' + dec(o.acc)}</span></span></div>`;

const REP = {
  opening(L, A) {
    const O = C.openings(L, S.me, D), by = w => O.filter(o => o.w === w).sort((a, b) => b.n - a.n).slice(0, 12), ev = A.map(g => M(g).w ? D(g).op : 100 - D(g).op), W = O.filter(o => o.n >= 3).sort((a, b) => a.score - b.score), lo = W[0], hi = W[W.length - 1];
    return `<h2>Opening Report</h2><p class="mut">Prozent heißt: Punkte pro Partie, Remis zählt halb.</p>${lo && hi && lo !== hi ? `<div class="big"><div><b>${pct(hi.score)}</b>${esc(hi.fam)}, ${hi.w ? 'Weiß' : 'Schwarz'}: deine beste</div><div><b>${pct(lo.score)}</b>${esc(lo.fam)}, ${lo.w ? 'Weiß' : 'Schwarz'}: deine schwächste</div></div>` : ''}
    ${ev.length ? `<section><h3>Gewinnchance nach Zug 10, je Partie</h3>${chart('c-op', lineChart([{ v: ev, c: 'var(--p)' }, { v: ev.map(() => 50), c: 'var(--mut)', dash: 1, name: 'ausgeglichen' }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => i < 0 ? '' : day(A[i].end), go: i => open_(A[i], 20) }))}</section>` : ''}
    <div class="cols">${[[true, 'Mit Weiß'], [false, 'Mit Schwarz']].map(([w, t]) => `<section><h3>${t}</h3><div class="rows">${by(w).map(opRow).join('') || empty('Keine Partien.')}</div></section>`).join('')}</div>`;
  },
  blunder(L, A) {
    if (!A.length) return '<h2>Blunder Report</h2>';
    const own = (g, f) => D(g).cls.map((c, i) => [c, i]).filter(([c, i]) => (i % 2 === 0) === M(g).w && f(c, i)), n = (g, k) => own(g, c => c === k).length, rows = A.slice(-40).map(g => ({ g, v: [n(g, 'blunder'), n(g, 'miss'), n(g, 'mistake')] }));
    const tot = k => A.reduce((s, g) => s + n(g, k), 0), P = { o: [0, 0], m: [0, 0], e: [0, 0] }, F = {}, worst = [];
    for (const g of A) { const d = D(g); own(g, () => 1).forEach(([c, i]) => { P[d.ph[i]][1]++; if (c === 'blunder') { P[d.ph[i]][0]++; const p = { N: 'Springer', B: 'Läufer', R: 'Turm', Q: 'Dame', K: 'König', O: 'König' }[g.san[i][0]] || 'Bauer'; F[p] = (F[p] || 0) + 1; worst.push([d.loss[i], g, i]); } }); }
    worst.sort((a, b) => b[0] - a[0]); const h = A.length >> 1, r = a => C.avg(a.map(g => n(g, 'blunder')));
    return `<h2>Blunder Report</h2><div class="big"><div><b>${dec(tot('blunder') / A.length)}</b>Blunder pro Partie</div><div><b>${dec(tot('mistake') / A.length)}</b>Fehler pro Partie</div><div><b>${dec(tot('miss') / A.length)}</b>Verpasste Chancen</div>${h >= 3 ? `<div><b>${dec(r(A.slice(-h)))}</b>Blunder in der neueren Hälfte, davor ${dec(r(A.slice(0, h)))}</div>` : ''}</div>
    <section><h3>Fehler je Partie, älteste links</h3>${chart('c-bl', stackChart(rows, { c: [COL.blunder, COL.miss, COL.mistake], names: ['Blunder', 'Verpasst', 'Fehler'], lab: i => `${day(rows[i].g.end)}, ${M(rows[i].g).opp}`.slice(0, 26) }))}${key([[COL.blunder, 'Blunder'], [COL.miss, 'Verpasst'], [COL.mistake, 'Fehler']])}</section>
    <div class="cols"><section><h3>Blunder auf 100 Züge, nach Phase</h3>${hbars([['Eröffnung', 'o'], ['Mittelspiel', 'm'], ['Endspiel', 'e']].map(([t, k]) => [t, P[k][1] ? P[k][0] / P[k][1] * 100 : null]), 0, dec)}</section><section><h3>Blunder nach gezogener Figur</h3>${hbars(Object.entries(F).sort((a, b) => b[1] - a[1]))}</section></div>
    <section class="tac"><h3>Deine teuersten Züge</h3><div class="list">${worst.slice(0, 12).map(([l, g, i]) => plyBtn(g, i + 1, `${C.no(i)}${esc(C.deSan(g.san[i]))} (−${Math.round(l * 100)} %) gegen ${esc(M(g).opp)}`, 'a')).join('')}</div></section>`;
  },
  tactic(L, A) {
    if (!A.length) return '<h2>Taktik Report</h2>';
    const c = g => { const o = [0, 0, 0]; for (const t of D(g).tac) (t.c === 'w') === M(g).w ? o[t.found ? 0 : 1]++ : t.allowed && o[2]++; return o; }, rows = A.slice(-40).map(g => ({ g, v: c(g) })), T = A.map(c).reduce((a, b) => a.map((x, i) => x + b[i]), [0, 0, 0]);
    const by = {}; for (const g of A) for (const t of D(g).tac) { const own = (t.c === 'w') === M(g).w, k = t.mate ? 'Mattmuster' : C.info(t)[0]; if (!own && !t.allowed) continue; const o = by[k] = by[k] || [0, 0, 0]; o[own ? (t.found ? 0 : 1) : 2]++; }
    const mx = Math.max(1, ...Object.values(by).map(v => v[0] + v[1] + v[2])), cs = ['var(--win)', '#e0a100', 'var(--loss)'];
    const cum = []; let f = 0, n = 0; for (const g of A) { const v = c(g); f += v[0]; n += v[0] + v[1]; cum.push(n ? f / n * 100 : null); }
    const bw = Object.entries(by).sort((a, b) => b[1][1] + b[1][2] - a[1][1] - a[1][2])[0];
    return `<h2>Taktik Report</h2><div class="big"><div><b>${T[0] + T[1] ? pct(T[0] / (T[0] + T[1])) : '–'}</b>deiner Chancen gefunden</div><div><b>${T[0]}</b>gefunden</div><div><b>${T[1]}</b>verpasst</div><div><b>${T[2]}</b>zugelassen</div></div>${bw && bw[1][1] + bw[1][2] ? `<p>Dein größtes Übungsfeld: <strong>${bw[0]}</strong> (${bw[1][1]} verpasst, ${bw[1][2]} zugelassen).</p>` : ''}
    <section><h3>Taktiken je Partie, älteste links</h3>${chart('c-ta', stackChart(rows, { c: cs, names: ['gefunden', 'verpasst', 'zugelassen'], lab: i => `${day(rows[i].g.end)}, ${M(rows[i].g).opp}`.slice(0, 26) }))}${key([[cs[0], 'gefunden'], [cs[1], 'verpasst'], [cs[2], 'zugelassen']])}</section>
    <section><h3>Trefferquote im Verlauf</h3>${chart('c-tq', lineChart([{ v: cum, c: 'var(--p)', fill: 1 }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => A[i] ? day(A[i].end) : '' }))}</section>
    <section><h3>Nach Motiv</h3>${Object.entries(by).sort((a, b) => b[1].reduce((x, y) => x + y) - a[1].reduce((x, y) => x + y)).map(([k, v]) => `<div class="hb"><span>${k}</span><div style="display:flex;height:20px">${v.map((x, i) => `<i style="width:${x / mx * 100}%;background:${cs[i]}"></i>`).join('')}</div><b>${v[0] + v[1] + v[2]}</b></div>`).join('')}</section>`;
  },
  conv(L, A) {
    const X = A.map(g => { const m = M(g), k = m.w ? 0 : 1, d = D(g); return { g, m, up: d.adv[k], dn: d.adv[1 - k] }; }), up = X.filter(x => x.up != null), dn = X.filter(x => x.dn != null), s = (a, v) => a.filter(x => x.m.score === v).length, lost = up.filter(x => x.m.score < 1), saved = dn.filter(x => x.m.score > 0);
    const cum = []; let p = 0; up.forEach((x, i) => { p += x.m.score; cum.push(p / (i + 1) * 100); });
    return `<h2>Conversion Report</h2><p class="mut">Gewinnstellung heißt: mindestens 80 % Gewinnchance über zwei Halbzüge.</p>${up.length ? `<div class="big"><div><b>${pct(s(up, 1) / up.length)}</b>deiner Gewinnstellungen gewonnen</div><div><b>${up.length}</b>Partien mit Gewinnstellung</div><div><b>${lost.length}</b>davon nicht gewonnen</div><div><b>${saved.length} von ${dn.length}</b>Verluststellungen gerettet</div></div>
    <div class="cols"><section><h3>Aus Gewinnstellungen</h3>${wdl(s(up, 1), s(up, .5), s(up, 0))}<p class="small mut">${s(up, 1)} Siege, ${s(up, .5)} Remis, ${s(up, 0)} Niederlagen</p></section><section><h3>Aus Verluststellungen</h3>${wdl(s(dn, 1), s(dn, .5), s(dn, 0))}<p class="small mut">${s(dn, 1)} Siege, ${s(dn, .5)} Remis, ${s(dn, 0)} Niederlagen</p></section></div>
    <section><h3>Ausbeute im Verlauf</h3>${chart('c-co', lineChart([{ v: cum, c: 'var(--p)', fill: 1 }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => up[i] ? day(up[i].g.end) : '' }))}</section>` : empty('Noch keine Gewinnstellung in den analysierten Partien.')}
    <div class="cols"><section><h3>Aus der Hand gegeben</h3>${lost.reverse().slice(0, 10).map(x => rowGame(x.g)).join('') || empty('Keine. Stark.')}</section><section><h3>Noch gerettet</h3>${saved.reverse().slice(0, 10).map(x => rowGame(x.g)).join('') || empty('Noch keine.')}</section></div>`;
  },
  clock(L) {
    const X = L.map(g => { const m = M(g); return { g, m, a: C.clockInfo(g, m.w), b: C.clockInfo(g, !m.w) }; }).filter(x => x.a && x.b); if (!X.length) return '<h2>Clock Report</h2>' + empty('In diesen Partien stehen keine Uhrzeiten.');
    const cur = k => { const o = []; for (let i = 0; i < 60; i++) { const v = X.map(x => x[k].left[i]).filter(y => y != null); if (v.length < Math.max(1, X.length * .15)) break; o.push(C.avg(v) * 100); } return o; }, a = cur('a'), b = cur('b');
    const tl = X.filter(x => x.g.how === 'time' && x.m.score === 0).length, tw = X.filter(x => x.g.how === 'time' && x.m.score === 1).length, ph = [[0, 10], [10, 25], [25, 999]].map(([p, q]) => C.avg(X.flatMap(x => x.a.used.slice(p, q))));
    const press = [[0, 0], [0, 0], [0, 0]]; for (const x of X) { const d = D(x.g); if (!d) continue; x.a.left.forEach((l, i) => { const p = i * 2 + (x.m.w ? 0 : 1), z = press[l < .1 ? 0 : l < .3 ? 1 : 2]; if (p < d.cls.length) { z[1]++; if (d.cls[p] === 'blunder' || d.cls[p] === 'mistake' || d.cls[p] === 'miss') z[0]++; } }); }
    const sec = v => dec(v) + ' s', low = X.filter(x => x.a.left.some(y => y < .1)), W = low.filter(x => x.m.score === 1).length;
    return `<h2>Clock Report</h2><div class="big"><div><b>${tl}</b>auf Zeit verloren</div><div><b>${tw}</b>auf Zeit gewonnen</div><div><b>${low.length ? pct(W / low.length) : '–'}</b>Siege, wenn du in Zeitnot kamst (${low.length} Partien)</div></div>
    <section><h3>Restzeit je Zug, im Schnitt</h3>${chart('c-cl', lineChart([{ v: a, c: 'var(--p)', name: 'Du' }, { v: b, c: '#dd7a1c', name: 'Gegner' }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => 'Zug ' + (i + 1) }))}${key([['var(--p)', 'Du'], ['#dd7a1c', 'Gegner']])}</section>
    <div class="cols"><section><h3>Bedenkzeit pro Zug</h3>${hbars([['Zug 1 bis 10', ph[0]], ['Zug 11 bis 25', ph[1]], ['ab Zug 26', ph[2]]], 0, sec)}</section><section><h3>Fehlerquote nach Restzeit</h3>${press.some(z => z[1]) ? hbars([['unter 10 %', 0], ['10 bis 30 %', 1], ['über 30 %', 2]].map(([t, i]) => [t, press[i][1] ? press[i][0] / press[i][1] * 100 : null]), 0, v => Math.round(v) + '%') : empty('Erscheint, sobald Partien analysiert sind.')}</section></div>`;
  }
};

/* ---------- Partieansicht ---------- */
let RP = null;
function open_(g, ply) { if (!g) return; if (S.view !== 'game') { S.from = S.view; S.y = scrollY; } S.game = g; S.ply = Math.min(ply ?? 0, g.san.length); S.flip = !M(g).w; S.view = 'game'; RP = C.replay(g); render(); scrollTo(0, 0); if (!D(g)) enqueue([g], true); }
function gameView() {
  const g = S.game, d = D(g), m = M(g), a = S.an.get(g.id), n = c => [0, 1].map(k => d.cls.filter((x, i) => x === c && i % 2 === k).length), pl = k => `<div class="pl"><span>${esc(k ? g.black : g.white)}${(k ? g.be : g.we) ? ' (' + (k ? g.be : g.we) + ')' : ''}</span><span>Accuracy ${dec(accOf(g, k))}</span></div>`, tp = S.flip ? 0 : 1, ex = d && C.explain(g, d, a.raw, S.me), op = C.opening(g);
  return `<p><button id="b-back">‹ Zurück</button></p><h2>${word(m.score)} ${m.score === .5 ? '' : HOW[g.how] || ''} gegen ${esc(m.opp)}</h2><p class="mut">${esc(op.fam)}${op.vari ? ': ' + esc(op.vari) : ''}, ${day(g.end)}${g.url ? `, <a href="${esc(g.url)}" target="_blank" rel="noopener">auf Chess.com ansehen</a>` : ''}</p>
  <div class="review"><div>${pl(tp)}<div class="bw"><div class="ev ${S.flip ? 'flip' : ''}"><i id="ev"></i></div><svg id="bd" viewBox="0 0 360 360" role="img" aria-label="Schachbrett"></svg></div>${pl(1 - tp)}
  <div class="ctl"><button data-s="-999" aria-label="Anfang">«</button><button data-s="-1" aria-label="Zug zurück">‹</button><button data-s="1" aria-label="Zug vor">›</button><button data-s="999" aria-label="Ende">»</button><button id="b-flip" aria-label="Brett drehen">⇅</button></div><div class="say" id="say"></div></div>
  <div>${d ? `<section class="note"><h3>Fürs nächste Mal</h3><p><strong>${esc(ex.focus)}</strong></p>${ex.moves.map(x => `<div class="les"><p>${esc(x.txt)}</p><button data-ply="${x.i + 1}">Stellung ansehen</button></div>`).join('')}${ex.gen.map(t => `<p>${esc(t)}</p>`).join('')}</section>
  <section><h3>Verlauf der Gewinnchance (Weiß)</h3>${chart('c-ev', lineChart([{ v: d.ww, c: 'var(--p)', fill: 1 }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => i ? C.no(i - 1) + C.deSan(g.san[i - 1]) : 'Start', cur: () => S.ply, go: i => step(i), marks: d.cls.map((c, i) => ({ i: i + 1, c: COL[c], k: c })).filter(x => ['blunder', 'miss', 'brilliant', 'great'].includes(x.k)) }))}</section>
  <section><h3>Zugnoten</h3><div class="cnt"><b>Weiß</b><span></span><b>Schw.</b>${Object.keys(C.CLS).map(c => { const [x, y] = n(c); return `<b class="${x ? '' : 'z'}">${x}</b><span>${mk(c)} ${C.CLS[c][0]}</span><b class="${y ? '' : 'z'}">${y}</b>`; }).join('')}</div></section>` : `<section class="note"><h3 id="ga">Analyse startet …</h3><p>Stockfish prüft gerade jeden Zug auf deinem Gerät. Du kannst die Partie schon durchklicken.</p></section>`}
  <section><h3>Züge</h3><div class="mv" id="mv">${g.san.map((s, i) => `${i % 2 ? '' : `<span>${(i >> 1) + 1}.</span>`}<button data-ply="${i + 1}" id="p${i + 1}">${d ? mk(d.cls[i]) : ''}${esc(C.deSan(s))}</button>`).join('')}</div></section></div></div>`;
}
function step(i) { S.ply = C.clamp(i, 0, RP.mv.length); drawBoard(); }
function drawBoard() {
  const g = S.game, d = D(g), a = S.an.get(g.id), i = S.ply, fen = RP.fens[i], X = f => (S.flip ? 7 - f : f) * 45, Y = r => (S.flip ? r : 7 - r) * 45, at = s => [s.charCodeAt(0) - 97, +s[1] - 1], lm = RP.mv[i - 1]; let h = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const lt = (r + f) % 2, nm = 'abcdefgh'[f] + (r + 1), hl = lm && (lm.from === nm || lm.to === nm); h += `<rect x="${X(f)}" y="${Y(r)}" width="45" height="45" fill="${hl ? (lt ? '#f7dc7b' : '#d6ab3a') : lt ? '#eee3f2' : '#8b68a0'}"/>`; if (Y(r) === 315) h += `<text x="${X(f) + 42}" y="357" font-size="9" text-anchor="end" fill="${lt ? '#6d3f86' : '#fff'}">${nm[0]}</text>`; if (X(f) === 0) h += `<text x="2" y="${Y(r) + 10}" font-size="9" fill="${lt ? '#6d3f86' : '#fff'}">${nm[1]}</text>`; }
  let r = 7, f = 0; for (const c of fen.split(' ')[0]) { if (c === '/') { r--; f = 0; } else if (c < '9') f += +c; else { h += `<g transform="translate(${X(f)} ${Y(r)})">${PIECES[(c < 'a' ? 'w' : 'b') + c.toUpperCase()]}</g>`; f++; } }
  const cl_ = d && i ? d.cls[i - 1] : null;
  if (cl_ && !['best', 'book', 'forced', 'brilliant', 'great'].includes(cl_) && a.raw.p[i - 1]) { const u = a.raw.p[i - 1].split(' ')[0], [f1, r1] = at(u), [f2, r2] = at(u.slice(2)), x1 = X(f1) + 22.5, y1 = Y(r1) + 22.5, x2 = X(f2) + 22.5, y2 = Y(r2) + 22.5, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, bx = x2 - ux * 14, by = y2 - uy * 14; h += `<g fill="#1d7a42" stroke="#1d7a42" opacity=".82"><path d="M${x1} ${y1}L${bx} ${by}" stroke-width="7"/><path stroke="none" d="M${x2} ${y2}L${bx - uy * 11} ${by + ux * 11}L${bx + uy * 11} ${by - ux * 11}Z"/></g>`; }
  if (cl_) { const [ff, rr] = at(lm.to), x = Math.min(X(ff) + 40, 350), y = Math.max(Y(rr) + 5, 10); h += `<circle cx="${x}" cy="${y}" r="10" fill="${COL[cl_]}" stroke="#fff"/><text x="${x}" y="${y + 4}" font-size="11" font-weight="800" text-anchor="middle" fill="#fff">${C.CLS[cl_][1]}</text>`; }
  $('bd').innerHTML = h; $('ev').style.height = (d ? d.ww[i] : 50) + '%';
  let t = 'Ausgangsstellung. Tippe auf ›, um den ersten Zug zu sehen.';
  if (i) {
    const s = C.no(i - 1) + C.deSan(g.san[i - 1]);
    if (!d) t = `<b>${esc(s)}</b>`; else {
      const best = C.pvSan(RP.fens[i - 1], a.raw.p[i - 1], 4).map(C.deSan), e = a.raw.e[i] * (i % 2 ? -1 : 1), ev = RP.end === -100000 && i === RP.mv.length ? 'Matt' : Math.abs(e) > 90000 ? 'Matt in ' + (100000 - Math.abs(e)) : (e > 0 ? '+' : e < 0 ? '−' : '') + dec(Math.abs(e) / 100, 2), tc = d.tac.find(x => x.i === i - 1 && x.found), al = d.tac.find(x => x.i === i && x.allowed);
      t = `<b>${mk(cl_)} ${esc(s)}: ${C.CLS[cl_][0]}</b>Bewertung ${ev}. ${tc ? `Motiv: ${C.info(tc)[0]}. ` : ''}${al ? `Erlaubt: ${C.info(al)[0]} mit ${esc(C.deSan(al.san))}. ` : ''}${['best', 'book', 'forced', 'brilliant', 'great'].includes(cl_) || !best.length ? '' : `Besser: ${esc(best.join(' '))}`}`;
    }
  }
  $('say').innerHTML = t; const o = document.querySelector('.mv .on'), b = $('p' + i), box = $('mv'); if (o) o.classList.remove('on'); if (b) { b.classList.add('on'); box.scrollTop = b.offsetTop - 120; } else box.scrollTop = 0;
  const c = $('c-ev'); if (c && c._at) c._at(i);
}

/* ---------- Steuerung ---------- */
const NAV = [['home', 'Übersicht'], ['games', 'Spiele'], ['tactics', 'Taktiken'], ['reports', 'Berichte']];
function render() { charts.length = 0; const cur = S.view === 'game' ? S.from : S.view; $('nav').innerHTML = NAV.map(([k, t]) => `<button data-v="${k}" ${k === cur ? 'aria-current="page"' : ''}>${t}</button>`).join(''); main.innerHTML = V[S.view](); drawAll(); if (S.view === 'game') drawBoard(); }
function show(v) { S.view = v; S.page = 40; render(); scrollTo(0, 0); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (x.v) show(x.v); else if (x.g) open_(S.games.find(g => g.id === x.g), x.p ? +x.p : 0); else if (x.rep) { S.rep = x.rep; render(); }
  else if (x.an) { enqueue(list().filter(g => !D(g)).slice(0, +x.an)); b.disabled = true; b.textContent = 'Läuft im Hintergrund'; }
  else if (x.s) step(S.ply + +x.s); else if (x.ply) { step(+x.ply); if (b.closest('.les')) $('bd').scrollIntoView({ block: 'center' }); }
  else if (b.id === 'b-flip') { S.flip = !S.flip; const p = S.ply; render(); step(p); } else if (b.id === 'b-back') { S.view = S.from; render(); scrollTo(0, S.y || 0); }
  else if (b.id === 'b-imp') show('import'); else if (b.id === 'b-page') { S.page += 40; const y = scrollY; render(); scrollTo(0, y); }
  else if (b.id === 'b-more') loadUser(S.me, S.months * 4); else if (b.id === 'b-paste') doImport([$('i-pgn').value]);
});
async function doImport(ts) { const u = $('i-user').value.trim(), r = await importText(ts.join('\n\n'), u); if (r && $('imp-msg')) $('imp-msg').textContent = r; }
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 's-cls') { S.cls = t.value; if (S.view === 'game') S.view = S.from; render(); } else if (t.id === 's-n') { S.n = +t.value; if (S.view === 'game') S.view = S.from; render(); } else if (t.id === 's-res') { S.res = t.value; render(); } else if (t.id === 's-lev') ls.set('level', t.value);
  else if (t.id === 'i-file') { const tx = await Promise.all([...t.files].map(f => f.text())); const js = tx.map(x => { try { return JSON.parse(x).games || []; } catch (e) { return null; } }); if (js.every(Boolean) && js.length) doImport([JSON.stringify({ games: js.flat() })]); else doImport(tx); }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { S.find = e.target.value; const v = document.createElement('div'); v.innerHTML = V.games(); $('gl').innerHTML = v.querySelector('#gl').innerHTML; } });
document.addEventListener('keydown', e => { if (S.view === 'game' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'ArrowLeft') step(S.ply - 1); if (e.key === 'ArrowRight') step(S.ply + 1); } });
$('f-user').addEventListener('submit', e => { e.preventDefault(); $('i-user').blur(); loadUser($('i-user').value, 3); });

(async () => {
  const u = ls.get('user'), old = u ? await get('user:' + u.toLowerCase()) : null; if (u) $('i-user').value = u;
  if (old) { await setGames(old.name || u, Object.values(old.months).flat()); S.months = Math.max(3, Object.keys(old.months).filter(k => k !== 'import').length); }
  else { const gs = C.parseMany(DEMO.pgn); gs.forEach((g, i) => S.an.set(g.id, { raw: DEMO.raw[i], d: C.derive(g, DEMO.raw[i]) })); await setGames('Demo-Konto', gs, true); }
  ready(); render(); if (old) enqueue(list().slice(0, 10));
})();
}
