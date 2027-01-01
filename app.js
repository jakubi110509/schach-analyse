/* Oberfläche: Daten laden, Analyse-Warteschlange, Ansichten. Schachlogik: core.js, Zeichnungen: art.js */
{
const C = Core, I = Art.icon, $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => x == null ? '–' : Math.round(x * 100) + ' %', dec = (x, n = 1) => x == null ? '–' : x.toFixed(n).replace('.', ',');
const ls = { get(k) { try { return localStorage.getItem('sa.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('sa.' + k, v); } catch (e) {} } };
C.loadBook(OPENINGS, BOOKPOS);

/* ---------- Speicher ---------- */
const mem = new Map();
const dbp = new Promise(r => { try { const q = indexedDB.open('schach-analyse', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } });
const kv = async (mode, fn) => { const d = await dbp; if (!d) return null; return new Promise(r => { try { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => r(q && q.result); t.onerror = t.onabort = () => r(null); } catch (e) { r(null); } }); };
const put = (k, v) => { mem.set(k, v); return kv('readwrite', s => s.put(v, k)); };
const get = async k => mem.has(k) ? mem.get(k) : kv('readonly', s => s.get(k));


/* ---------- Zustand ---------- */
const S = { me: '', games: [], an: new Map(), demo: false, view: 'home', rep: 'over', cls: '', days: 90, page: 40, game: null, tab: 'report', ply: 0, flip: false, from: 'home', q: [], busy: null, paused: false, total: 0, done: 0, find: '', res: '', mode: 'est', all: false, long: false, best: false,
  tc: { side: 'found', cat: 't', m: '', p: '', r: '', i: 0 }, day: null, tr: null, brain: null, op: null, of: { side: '', sh: '', q: '', n: 12, fam: '' } };
const D = g => { const a = S.an.get(g.id); return a ? a.d : null; };
const M = g => C.mine(g, S.me), K = g => M(g).w ? 0 : 1;
const status = t => { S.st = t; if ($('status')) $('status').textContent = t; };
const now = () => S.demo && S.games.length ? S.games[0].end : Date.now() / 1000;
const inCls = () => S.games.filter(g => !S.cls || g.cls === S.cls);
const list = () => { const t = now() - S.days * 86400; return inCls().filter(g => !S.days || g.end >= t); };
const before = () => { const t = now() - S.days * 86400; return S.days ? inCls().filter(g => g.end < t && g.end >= t - S.days * 86400) : []; };
async function setGames(me, games, demo) {
  S.me = me; S.demo = !!demo;
  const seen = new Set();
  S.games = games.filter(g => C.mine(g, me) && !seen.has(g.id) && seen.add(g.id)).sort((a, b) => b.end - a.end);
  S.q = []; S.total = S.done = 0; S.game = null; S.v = null; S.tr = null; S.day = null; S.tc.i = 0;
  const d = await dbp;
  if (d && !demo) {
    const ids = new Set(S.games.map(g => g.id)), stale = [];
    await new Promise(r => { try { const q = d.transaction('kv').objectStore('kv').openCursor(IDBKeyRange.bound('an:', 'an:\uffff')); q.onsuccess = () => { const c = q.result; if (!c) return r(); const id = c.key.slice(3); if (ids.has(id)) S.an.set(id, c.value); c.continue(); }; q.onerror = () => r(); } catch (e) { r(); } });
    for (const g of S.games) { const a = S.an.get(g.id); if (a && a.d.v !== C.VERSION) stale.push([g, a]); }
    for (let i = 0; i < stale.length; i++) { const [g, a] = stale[i]; if (i % 4 === 0) { status(`Aktualisiere gespeicherte Analysen: ${i + 1} von ${stale.length} …`); await new Promise(r => setTimeout(r)); } a.d = C.derive(g, a.raw); kv('readwrite', s => s.put(a, 'an:' + g.id)); }
  }
  const cnt = {}; S.games.forEach(g => cnt[g.cls] = (cnt[g.cls] || 0) + 1);
  S.kinds = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(k => [k, cnt[k]]); S.cls = S.kinds.length ? S.kinds[0][0] : '';
  S.days = 90; if (!list().length) S.days = 0;
  if (S.view === 'game' || S.view === 'settings') S.view = 'home';
}

/* ---------- Chess.com ---------- */
const API = 'https://api.chess.com/pub/player/';
const mkey = (t = new Date()) => t.getUTCFullYear() + '/' + String(t.getUTCMonth() + 1).padStart(2, 0);
/* Ein Monat gilt erst zwei Tage nach seinem Ende als fertig: Chess.com trägt die letzten Partien verzögert nach */
const isClosed = k => { const [y, m] = k.split('/').map(Number); return Date.now() > Date.UTC(y, m, 3); };
const byGame = (...ls_) => { const m = new Map(); for (const g of ls_.flat()) m.set(g.id, g); return [...m.values()]; };
/* Anfrage mit Zeitlimit: Das iPhone hält Anfragen an, wenn man die App verlässt, sie würden sonst ewig hängen */
async function ask(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); try { const r = await fetch(u, { cache: 'no-store', signal: c.signal }), x = await r.text(); return { ok: r.ok, status: r.status, text: async () => x }; } finally { clearTimeout(t); } }
async function fetchMonth(name, k, have) {
  const url = API + name.toLowerCase() + '/games/' + k, get_ = u => ask(u).catch(() => null), parse = async x => x && x.ok ? C.parseMany(await x.text()) : null;
  if (isClosed(k)) { let x = await get_(url); if (!x || (!x.ok && x.status !== 429)) x = await get_(url + '/pgn'); if (!x) throw new Error(); if (!x.ok) throw Object.assign(new Error(), { http: x.status }); return parse(x); }
  /* Laufender Monat: Beide Antworten sind bei Chess.com getrennt zwischengespeichert, mal ist die eine neuer, mal die andere */
  const p = await get_(url + '/pgn'), a = await parse(p), j = await get_(url), b = await parse(j);
  if (!a && !b) { const x = p || j; if (!x) throw new Error(); if (x.status === 404) return have || []; throw Object.assign(new Error(), { http: x.status }); }
  return byGame(have || [], a || [], b || []);
}
/* Nachladen: beim Öffnen, bei der Rückkehr und solange die App offen ist (quiet), ohne die offene Ansicht zu stören.
   Chess.com liefert nach einer Partie noch mehrere Minuten die alte Antwort, einmal fragen reicht deshalb nicht. */
let lastPull = 0, hold = 0, since = Date.now();
const hm = () => new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
async function pull(quiet) {
  if (S.demo || !S.me || S.loading || Date.now() - lastPull < 15000) return; S.loading = true; lastPull = Date.now(); const me = S.me;
  try {
    if (!quiet) status('Suche neue Partien …'); const key = 'user:' + me.toLowerCase(), old = (await get(key)) || { months: {} }, t = new Date(), prev = mkey(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 1, 1))); old.closed = old.closed || {};
    for (const k of [prev, mkey()]) if (!isClosed(k) || old.closed[k] !== 2) { old.months[k] = await fetchMonth(me, k, old.months[k]); old.closed[k] = isClosed(k) ? 2 : 0; }
    await put(key, old); if (S.me !== me || S.demo) return;
    const ids = new Set(S.games.map(g => g.id)), neu = byGame(Object.values(old.months).flat()).filter(g => !ids.has(g.id) && C.mine(g, me)).sort((a, b) => b.end - a.end);
    if (neu.length) {
      S.games = S.games.concat(neu).sort((a, b) => b.end - a.end); const cnt = {}; S.games.forEach(g => cnt[g.cls] = (cnt[g.cls] || 0) + 1); S.kinds = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(k => [k, cnt[k]]);
      enqueue(neu.slice(0, auto())); render();
    }
    if (neu.length) { S.neu = `${neu.length} neue ${neu.length === 1 ? 'Partie' : 'Partien'} geladen.`; since = Date.now(); }
    status(`${S.neu || 'Noch keine neue Partie bei Chess.com.'} Stand ${hm()} Uhr.`);
  } catch (e) { hold = Date.now() + 120000; lastPull = e.http ? hold : 0; if (!quiet) status(e.http ? `Chess.com antwortet gerade nicht (Fehler ${e.http}). Du siehst die gespeicherten Partien.` : 'Chess.com ist gerade nicht erreichbar. Du siehst die gespeicherten Partien.'); } finally { S.loading = false; }
}
const back = () => { since = Date.now(); S.neu = ''; fresh(); pull(); };
/* Neue Version der App: Der Browser hebt alte Dateien bis zu zehn Minuten auf. Deshalb hier selbst nachsehen und einmal neu laden, aber nie mitten in einer Partie oder Übung. */
const BUILD = (document.querySelector('meta[name=build]') || {}).content || '';
async function fresh() {
  if (!BUILD || !/^http/.test(location.protocol)) return;
  try {
    const t = await (await fetch(location.pathname, { cache: 'reload' })).text(), m = /<meta name="build" content="(\w+)"/.exec(t); if (!m || m[1] === BUILD) return;
    if (!['home', 'games', 'coach', 'settings'].includes(S.view) || /INPUT|SELECT/.test((document.activeElement || {}).tagName) || sessionStorage.getItem('sa.neu') === m[1]) return;
    sessionStorage.setItem('sa.neu', m[1]); location.reload();
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); });
addEventListener('pageshow', e => { if (e.persisted) back(); });
setInterval(() => { if (!document.hidden && Date.now() > hold && Date.now() - lastPull >= (Date.now() - since < 600000 ? 45000 : 180000)) pull(true); }, 5000);
async function loadUser(name, months) {
  name = name.trim().replace(/^@/, ''); if (!/^[\w-]{2,40}$/.test(name)) return status('Bitte gib einen gültigen Benutzernamen ein.');
  if (S.man) return; S.man = true; while (S.loading) await new Promise(r => setTimeout(r, 100)); S.loading = true;
  try {
    status('Suche ' + name + ' auf Chess.com …');
    const r = await ask(API + name.toLowerCase() + '/games/archives');
    if (r.status === 404) return status('Diesen Benutzernamen gibt es auf Chess.com nicht.');
    if (!r.ok) throw Object.assign(new Error(), { http: r.status });
    const ks = JSON.parse(await r.text()).archives.map(u => u.slice(-7)), old = (await get('user:' + name.toLowerCase())) || { months: {} }; if (!ks.includes(mkey())) ks.push(mkey());
    const arch = ks.slice(-months); old.closed = old.closed || {};
    for (let i = 0; i < arch.length; i++) {
      status(`Lade Monat ${i + 1} von ${arch.length} …`); const k = arch[i];
      if (old.months[k] && old.closed[k] === 2) continue;
      old.months[k] = await fetchMonth(name, k, old.months[k]); old.closed[k] = isClosed(k) ? 2 : 0;
    }
    const all = Object.values(old.months).flat(); if (!all.length) return status('Für ' + name + ' wurden keine Partien gefunden.');
    old.name = name; await put('user:' + name.toLowerCase(), old); ls.set('user', name); put('me', name);
    const keep = S.me.toLowerCase() === name.toLowerCase() && { cls: S.cls, days: S.days }; await setGames(name, all); if (keep) Object.assign(S, keep);
    S.months = months; lastPull = Date.now(); ready(); enqueue(list().slice(0, auto())); render();
  } catch (e) {
    if (e.http) status(`Chess.com antwortet gerade nicht (Fehler ${e.http}). Versuch es in einer Minute noch einmal.`);
    else { ls.set('user', name); put('me', name); show('settings'); status('Chess.com ist von hier aus nicht direkt erreichbar. Lade die Partien per Import.'); }
  } finally { S.loading = S.man = false; }
}
function ready() { status(S.demo ? 'Beispieldaten: Computerpartien, keine echten Spieler.' : `${S.games.length} Partien geladen, ${S.games.filter(D).length} analysiert.`); }
async function importText(t, name) {
  const gs = C.parseMany(t); if (!gs.length) return 'Darin wurden keine Partien gefunden. Erwartet wird PGN oder die JSON-Antwort von Chess.com.';
  const c = {}; gs.forEach(g => [g.white, g.black].forEach(n => { const k = n.toLowerCase(); (c[k] = c[k] || { n: 0, name: n }).n++; }));
  let me = name && c[name.toLowerCase()] ? name : null;
  if (!me && name) return `In diesen Partien kommt „${name}“ nicht vor.`;
  if (!me) me = Object.values(c).sort((a, b) => b.n - a.n)[0].name;
  const k = 'user:' + me.toLowerCase(), old = (await get(k)) || { months: {} }, seen = new Set(gs.map(g => g.id));
  old.months.import = gs.concat((old.months.import || []).filter(g => !seen.has(g.id))); old.name = me; await put(k, old); ls.set('user', me); put('me', me);
  await setGames(me, Object.values(old.months).flat()); ready(); enqueue(list().slice(0, auto())); render(); scrollTo(0, 0); return null;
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
    for (const c of ['uci', 'setoption name MultiPV value 2', 'setoption name Contempt value 0', 'isready']) w.postMessage(c);
  });
  return pool = await Promise.all(Array.from({ length: n }, mkw));
}
/* Aufträge je Worker nacheinander, damit Training und Hintergrundanalyse sich nicht stören */
/* Solange Figuren gleiten, beginnt die Engine keine neue Stellung: Die Rechenkerne gehören dann der Anzeige */
const idle = async () => { while (film || performance.now() < still) await new Promise(r => setTimeout(r, 120)); };
const evalPos = (o, fen, nodes) => { const run = () => idle().then(() => rawEval(o, fen, nodes)), r = (o.chain || Promise.resolve()).then(run, run); o.chain = r; return r; };
const rawEval = (o, fen, nodes) => new Promise((res, rej) => {
  o.out = []; o.fail = rej;
  o.cb = () => {
    const b = [null, null];
    for (const l of o.out) { const m = /multipv (\d) score (cp|mate) (-?\d+) (?!lower|upper).* pv (.*)/.exec(l); if (m && m[1] < 3) b[m[1] - 1] = [m[2] === 'cp' ? +m[3] : m[3] > 0 ? 100000 - m[3] : -100000 - m[3], m[4].trim()]; }
    b[0] ? res(b) : rej(new Error('leer'));
  };
  o.w.postMessage('position fen ' + fen); o.w.postMessage('go nodes ' + nodes);
});
const NODES = { fast: 25000, std: 70000, deep: 300000 }, FINE = { fast: 70000, std: 200000 };
async function analyse(g) {
  const p = await getPool(), rp = C.replay(g), n = rp.fens.length, raw = { e: Array(n), p: Array(n).fill(''), s: Array(n).fill(null), v: 2 };
  if (rp.end != null) raw.e[n - 1] = rp.end;
  const lim = rp.end != null ? n - 1 : n, nodes = NODES[ls.get('level')] || NODES.std;
  const fine = FINE[ls.get('level') || 'std'], run = (L, nodes, from, to) => { let next = 0, fin = 0; return Promise.all(p.map(async o => {
    while (next < L.length) {
      const i = L[next++], b = await evalPos(o, rp.fens[i], nodes);
      raw.e[i] = b[0][0]; raw.p[i] = b[0][1].split(' ').slice(0, 12).join(' '); raw.s[i] = b[1] && b[1][0];
      const f = from + (to - from) * ++fin / L.length; $('prog').style.width = (S.done + f) / Math.max(1, S.total) * 100 + '%';
      if (S.busy === g && S.view === 'game' && S.game === g && $('ga')) $('ga').textContent = `Analyse läuft: ${Math.round(f * 100)} %`;
    }
  })); };
  await run([...Array(lim).keys()], nodes, 0, fine ? .55 : 1);
  if (fine) { const L = C.shaky(C.derive(g, raw, rp)).filter(i => i < lim); if (L.length) await run(L, fine, .55, 1); }
  const a = { raw, d: C.derive(g, raw, rp) }; S.an.set(g.id, a); if (!S.demo) put('an:' + g.id, a);
}
function enqueue(gs, front) {
  gs = gs.filter(g => !D(g) && S.busy !== g); const fresh = gs.filter(g => !S.q.includes(g)); if (!gs.length) return;
  if (!S.q.length && !S.busy) { S.total = S.done = 0; S.t0 = Date.now(); }
  S.total += fresh.length; S.q = front ? gs.concat(S.q.filter(g => !gs.includes(g))) : S.q.concat(fresh);
  if (front) S.paused = false;
  if (!S.busy && !S.paused) work(); strip();
}
function strip() {
  const on = S.q.length || S.busy; $('strip').hidden = !on; document.body.classList.toggle('working', !!on); if (!on) return;
  const left = S.total - S.done, per = S.done ? (Date.now() - S.t0) / S.done / 1000 : 0, t = per * left;
  $('st-t').textContent = S.paused ? `Pausiert, ${left} offen` : `Partie ${Math.min(S.done + 1, S.total)} von ${S.total}${t ? `, noch etwa ${t < 90 ? Math.ceil(t / 5) * 5 + ' s' : Math.round(t / 60) + ' min'}` : ''}`;
  $('b-pause').textContent = S.paused ? 'Weiter' : 'Pause';
}
async function work() {
  if (S.running) return; S.running = true;
  while (S.q.length && !S.paused) {
    const g = S.busy = S.q.shift(), t1 = Date.now(); strip();
    try { await analyse(g); } catch (e) {
      if (pool) pool.forEach(o => o.w.terminate()); pool = null; S.busy = null; S.q = []; S.running = false; strip();
      status('Die Analyse-Engine konnte nicht arbeiten. Lade die Seite neu oder nimm einen anderen Browser.'); if ($('ga')) $('ga').textContent = S.st; return;
    }
    S.busy = null; S.done++; const sec = (Date.now() - t1) / 1000, old = +ls.get('per'); if (sec < 300) ls.set('per', (old ? old * .7 + sec * .3 : sec).toFixed(1)); if (!S.games.includes(g)) continue; ready();
    if (S.view === 'game') { if (S.game === g) render(); } else if (S.view === 'home' || S.view === 'coach' || S.view === 'games') { const a = document.activeElement; if (!a || !/INPUT|SELECT/.test(a.tagName) || a.type === 'checkbox') refresh(); }
  }
  S.running = false; strip();
}
const refresh = () => render();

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
const day = (t, y) => t ? new Date(t * 1000).toLocaleDateString('de-DE', y ? { day: 'numeric', month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }) : '';
const HOW = { time: 'auf Zeit', mate: 'durch Matt', resign: 'durch Aufgabe', abandon: 'durch Abbruch' };
const cl = s => s === 1 ? 'w' : s ? 'd' : 'l', le = s => s === 1 ? 'S' : s ? 'R' : 'N', word = s => s === 1 ? 'Sieg' : s ? 'Remis' : 'Niederlage';
const accOf = (g, k) => g.acc && g.acc[k] != null ? g.acc[k] : D(g) ? D(g).acc[k] : null;
const wdl = (w, d, l) => { const n = w + d + l || 1; return `<div class="bar"><i class="w" style="width:${w / n * 100}%"></i><i class="d" style="width:${d / n * 100}%"></i><i class="l" style="width:${l / n * 100}%"></i></div>`; };
/* Farbe je nach Accuracy, überall gleich */
const ACC = [[90, '#38bdf8', 'ab 90'], [80, '#22c97a', '80–90'], [70, '#f5d142', '70–80'], [60, '#ff9838', '60–70'], [0, '#ff6464', 'unter 60']], accCol = a => ACC.find(x => Math.round(a * 10) / 10 >= x[0])[1];
const accKey = `<p class="leg">${ACC.map(x => `<span style="--q:${x[1]}">${x[2]}</span>`).join('')}</p>`;
const rowGame = g => { const m = M(g), a = accOf(g, m.w ? 0 : 1); return `<button class="game" data-g="${esc(g.id)}"><i class="${cl(m.score)}">${le(m.score)}</i><span><strong>${esc(m.opp)}${m.oppElo ? ' (' + m.oppElo + ')' : ''}</strong><small>${m.w ? 'Weiß' : 'Schwarz'}, ${esc(C.opening(g).fam)}</small><small>${word(m.score)} ${m.score === .5 ? '' : HOW[g.how] || ''}, ${day(g.end)}</small></span><span><b ${a == null ? '' : `class="acc" style="--q:${accCol(a)}"`}>${a == null ? '–' : dec(a)}</b><small>${a == null ? (S.q.includes(g) || S.busy === g ? 'wartet' : 'offen') : 'Accuracy'}</small></span></button>`; };
const open4 = L => L.filter(g => !D(g) && S.busy !== g && !S.q.includes(g));
const want = r => { const v = ls.get('count') || '10'; return v === 'all' ? r : C.clamp(+v || 10, 1, Math.max(1, r)); }, auto = () => { const v = ls.get('auto'); return v == null ? 10 : +v; };
const dur = n => { const p = +ls.get('per'); if (!p) return ''; const t = p * n; return `dauert etwa ${t < 90 ? Math.max(5, Math.ceil(t / 5) * 5) + ' Sekunden' : Math.round(t / 60) + ' Minuten'}`; };
const goTxt = n => n === 1 ? '1 Partie analysieren' : n + ' Partien analysieren';
const anNote = L => {
  const n = L.filter(D).length, r = open4(L).length, q = L.length - n - r; if (n === L.length) return ''; const w = want(r), v = ls.get('count') || '10';
  return `<div class="card" id="ancard"><h3>Partien analysieren</h3><p>${n} von ${L.length} sind fertig${q ? `, ${q} in Arbeit` : ''}. Taktik, Blunder und Conversion zählen nur analysierte Partien.</p>${r ? `<div class="picks">${[5, 10, 20, 50].filter(x => x < r).map(x => `<button data-cnt="${x}" aria-pressed="${v === String(x)}">${x}</button>`).join('')}<button data-cnt="all" aria-pressed="${v === 'all' || w === r}">Alle ${r}</button></div><div class="step"><button data-inc="-1" aria-label="Eine weniger" ${w > 1 ? '' : 'disabled'}>−</button><input id="i-cnt" type="number" inputmode="numeric" min="1" max="${r}" value="${w}" aria-label="Anzahl der Partien"><button data-inc="1" aria-label="Eine mehr" ${w < r ? '' : 'disabled'}>+</button></div><button class="go wide" id="b-an">${goTxt(w)}</button><p class="mut small" id="an-t">Neueste zuerst${dur(w) ? ', ' + dur(w) : ''}.</p>` : ''}</div>`;
};
const empty = t => `<p class="mut">${t}</p>`;
const plyBtn = (g, i, t, c) => `<button class="chip ${c}" data-g="${esc(g.id)}" data-p="${i}">${t}</button>`;
const opRow = o => `<div class="op"><span><strong>${esc(o.fam)}</strong><strong>${pct(o.score)}</strong></span>${wdl(o.win, o.draw, o.loss)}<span class="small mut"><span>${o.w ? 'mit Weiß' : 'mit Schwarz'}, ${o.n} ${o.n === 1 ? 'Partie' : 'Partien'}: ${o.win} S, ${o.draw} R, ${o.loss} N</span><span>${o.acc == null ? '' : 'Acc. ' + dec(o.acc)}</span></span>${(l => l ? `<button class="lb" data-ol="${l.id}" data-oc="${o.w ? 'w' : 'b'}">Lernen: ${esc(l.name)}</button>` : '')(o.games && o.games[0] && Book.pick(C.opening(o.games[0]).name))}</div>`;
const delta = (x, u = '') => x == null ? '' : `<span class="delta ${x < 0 ? 'neg' : ''}">${x > 0 ? '▲ +' : x < 0 ? '▼ −' : '±'}${Math.abs(x)}${u}</span>`;
const talk = (h, x = '', c = '') => `<div class="talk ${c}">${Art.owl}<div class="bubble">${h}${x}</div></div>`;
const winr = L => L.length ? L.filter(g => M(g).score === 1).length / L.length : null;
const est = g => D(g) && D(g).gr[K(g)], eloDiff = L => { const e = L.map(g => M(g).elo).filter(Boolean); return e.length > 1 ? e[0] - e[e.length - 1] : null; };
const sel = (id, label, opts, v) => `<select id="${id}" aria-label="${label}">${opts.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const filters = () => `<div class="filters">${sel('s-cls', 'Bedenkzeit', (S.kinds || []).map(([k, n]) => [k, `${C.CLASSES[k] || k} (${n})`]).concat((S.kinds || []).length > 1 ? [['', 'Alle Arten']] : []), S.cls)}${sel('s-days', 'Zeitraum', [[30, 'Letzte 30 Tage'], [90, 'Letzte 90 Tage'], [365, 'Letztes Jahr'], [0, 'Alles']], S.days)}</div>`;
const boardSvg = (id, fen, o) => `<svg ${id ? `id="${id}"` : ''} class="board" viewBox="0 0 360 360" role="img" aria-label="Schachbrett">${Art.board(fen, o)}</svg>`;
const theme = () => ls.get('theme') || 'blue';

/* ---------- Taktiksammlung ---------- */
const TINT = { fork: '#4d8df5', pin: '#a35cf0', skewer: '#fbb91f', hanging: '#4d8df5', discovered: '#17a08f', double: '#d9482f' };
const PIECE = { N: 'Springer', B: 'Läufer', R: 'Turm', Q: 'Dame', K: 'König', O: 'König' }, pieceOf = s => PIECE[s[0]] || 'Bauer';
function collect(L) { /* cat: b brillant, s listig, t Taktik, h hängend, m Matt */
  const F = { b: [], s: [], t: [], h: [], m: [] }, A = { b: [], s: [], t: [], h: [], m: [] }, peer = { t: [0, 0], h: [0, 0], m: [0, 0] };
  for (const g of L) {
    const d = D(g); if (!d) continue; const w = M(g).w;
    d.cls.forEach((c, i) => { if (c !== 'brilliant' && c !== 'sneaky') return; ((i % 2 === 0) === w ? F : A)[c[0]].push({ g, i, san: g.san[i], name: C.CLS[c][0], ok: true, cls: c }); });
    for (const t of d.tac) { const k = t.mate ? 'm' : t.m === 'hanging' ? 'h' : 't', own = (t.c === 'w') === w, o = { g, i: t.i, san: t.san, name: C.info(t)[0], ok: t.found, t, m: (t.mate ? 'M' : 'T') + t.m }; if (own) F[k].push(o); else { peer[k][1]++; if (t.found) peer[k][0]++; if (t.allowed) A[k].push(o); } }
  }
  return { F, A, peer };
}
function tacticsCard(L) {
  const T = S.tc, X = collect(L), P = T.side === 'found' ? X.F : X.A, cats = [['b', 'Brillant', Art.seal('brilliant')], ['s', 'Listig', Art.seal('sneaky')], ['t', 'Taktiken', I.puzzle], ['h', 'Hängend', I.hang], ['m', 'Matts', I.mate]], base = P[T.cat], has = 'thm'.includes(T.cat);
  const items = base.filter(x => (!T.m || x.m === T.m) && (!T.p || pieceOf(x.san) === T.p) && (!T.r || (T.r === 'y') === x.ok)), ok = items.filter(x => x.ok).length, n = items.length, pg = 4; if (T.i >= n) T.i = 0;
  const ms = [...new Map(base.filter(x => x.m).map(x => [x.m, x.name]))], cards = items.slice(T.i, T.i + pg), good = T.side === 'found', pr = X.peer[T.cat], ps = good && pr && pr[1] >= 5 ? pr[0] / pr[1] : null;
  return `<section class="card" id="tcard"><div class="hd"><h3>Taktiksammlung</h3><div class="pager"><button data-tp="-1" aria-label="Zurück" ${T.i ? '' : 'disabled'}>‹</button><span class="mono">${n ? `${T.i + 1}–${Math.min(T.i + pg, n)} von ${n}` : '0'}</span><button data-tp="1" aria-label="Weiter" ${T.i + pg < n ? '' : 'disabled'}>›</button></div></div>
  <div class="filters three">${sel('t-m', 'Motiv', [['', 'Motiv'], ...ms], T.m)}${sel('t-p', 'Figur', [['', 'Figur'], ...[...new Set(base.map(x => pieceOf(x.san)))].map(x => [x, x])], T.p)}${sel('t-r', 'Ergebnis', good ? [['', 'Ergebnis'], ['y', 'Gefunden'], ['n', 'Verpasst']] : [['', 'Ergebnis'], ['y', 'Bestraft'], ['n', 'Nicht bestraft']], T.r)}</div>
  <div class="toggle"><button data-ts="found" aria-pressed="${good}">Gefunden</button><button data-ts="allowed" aria-pressed="${!good}">Zugelassen</button></div>
  <div class="cats">${cats.map(([k, t, ic]) => { const a = P[k], f = a.filter(x => x.ok).length; return `<button data-tk="${k}" aria-pressed="${k === T.cat}">${ic}<span>${t}</span><b class="mono">${a.length}</b>${'thm'.includes(k) ? `<i class="mini"><i style="width:${a.length ? (good ? f : a.length - f) / a.length * 100 : 0}%"></i></i>` : ''}</button>`; }).join('')}</div>
  ${has && n ? `<div class="split"><span class="up"><b class="mono">${pct((good ? ok : n - ok) / n)}</b> ${good ? 'gefunden' : 'vom Gegner übersehen'}</span><span class="down">${good ? 'verpasst' : 'bestraft'} <b class="mono">${pct((good ? n - ok : ok) / n)}</b></span></div><div class="fm"><i style="width:${(good ? ok : n - ok) / n * 100}%"></i>${ps == null ? '' : `<em style="left:${ps * 100}%"></em>`}</div><div class="split mut small"><span>${good ? ok : n - ok}</span>${ps == null ? '' : `<span>Deine Gegner: ${pct(ps)} gefunden</span>`}<span>${good ? n - ok : ok}</span></div>` : ''}
  <div class="minis">${cards.map(x => miniCard(x, good)).join('') || empty(L.some(D) ? 'Hier ist noch nichts dabei.' : 'Erscheint, sobald Partien analysiert sind.')}</div></section>`;
}
function miniCard(x, good = true) {
  const pic = C.picture(x.g, { i: x.i, san: x.san }), c = x.t ? TINT[x.t.m] || (x.t.mate ? '#fbb91f' : '#17a08f') : Art.COL[x.cls], pos = good ? x.ok : !x.ok;
  return `<button class="minib ${pos ? 'ok' : 'no'}" data-g="${esc(x.g.id)}" data-p="${x.i + (x.ok ? 1 : 0)}">${boardSvg('', pic.fen, { mini: 1, theme: 'grey', flip: !M(x.g).w, hl: { [pic.from]: c, [pic.to]: c }, arrows: pic.arrows.map(a => [...a, c]) })}<span><i>${pos ? '✓' : '×'}</i>${esc(x.name)}</span><small><b>${esc(C.deSan(x.san))}</b><span class="mono">${day(x.g.end)}</span></small></button>`;
}

/* ---------- Coach: Übersicht ---------- */
function gauge(v, mark) {
  const a = x => (150 + 240 * C.clamp(x, 0, 3000) / 3000) * Math.PI / 180, pt = (x, r) => `${(100 + r * Math.cos(a(x))).toFixed(1)} ${(92 + r * Math.sin(a(x))).toFixed(1)}`, arc = (f, t) => `M${pt(f, 66)}A66 66 0 ${(t - f) / 3000 * 240 > 180 ? 1 : 0} 1 ${pt(t, 66)}`;
  return `<svg class="gauge" viewBox="0 -10 200 160" role="img" aria-label="${v || 'keine'} Elo"><path d="${arc(0, 3000)}" stroke="#0e0e0e" stroke-width="13" fill="none" stroke-linecap="round"/>${v ? `<path d="${arc(0, v)}" stroke="var(--acc)" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M${pt(v, 56)}L${pt(v, 76)}" stroke="#fff" stroke-width="5"/>` : ''}${mark ? `<path d="M${pt(mark, 59)}L${pt(mark, 73)}" stroke="#fff" stroke-width="2.5"/>` : ''}${[0, 1000, 1500, 2000, 3000].map(t => `<text x="${pt(t, 88).split(' ')[0]}" y="${+pt(t, 88).split(' ')[1] + 3}" text-anchor="middle">${t}</text>`).join('')}<text class="v" x="100" y="103" text-anchor="middle">${v || '–'}</text></svg>`;
}
function overview() {
  const L = list(); if (!L.length) return empty('Keine Partien in diesem Zeitraum.');
  const B = before(), as = [...L].reverse(), e = L.map(g => M(g).elo).filter(Boolean), ests = L.map(est).filter(Boolean), ev = ests.length ? Math.round(C.avg(ests)) : null, rating = e[0] || null, accs = L.map(g => accOf(g, K(g))).filter(x => x != null), wr = winr(L), bw = B.length >= 5 ? Math.round((wr - winr(B)) * 100) : null;
  const above = L.map(g => M(g).oppElo).filter(Boolean), isEst = S.mode === 'est' && ev; let cg, v;
  if (isEst) { cg = as.filter(est); const all = cg.map(est); v = all.map((_, i) => Math.round(C.avg(all.slice(Math.max(0, i - 4), i + 1)))); } else { cg = as.filter(g => M(g).elo); v = cg.map(g => M(g).elo); }
  const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v)), six = L.slice(0, 60).reverse(); let bestRun = 0, end = -1, run = 0; six.forEach((g, i) => { run = M(g).score === 1 ? run + 1 : 0; if (run > bestRun) { bestRun = run; end = i; } });
  const cnt = v_ => six.filter(g => M(g).score === v_).length, sk = C.skills(L, S.me, D), SK = [['opening', 'Eröffnung', I.book, 'opening'], ['blunder', 'Blunder', I.king, 'blunder'], ['tactics', 'Taktiken', I.puzzle, 'tactic'], ['conversion', 'Conversion', I.crown, 'conv'], ['clock', 'Uhr', I.clock, 'clock']], vals = SK.map(([k]) => sk.out[k].elo).filter(Boolean), top = Math.max(rating || 0, ...vals) + 150, bot = Math.max(0, Math.min(rating || 3000, ...vals) - 250), hgt = x => C.clamp((x - bot) / (top - bot) * 100, 4, 100);
  const W = [['Insgesamt', () => 1], ['Mit Weiß', g => M(g).w], ['Mit Schwarz', g => !M(g).w]], bad = C.openings(L, S.me, D).filter(o => o.score < .5).sort((a, b) => (b.n >= 3) - (a.n >= 3) || a.score - b.score || b.n - a.n).slice(0, 5);
  return `<section class="card"><div class="hd"><h3>So spielst du</h3><div class="seg2"><button data-mode="est" aria-pressed="${!!isEst}">Geschätzte Elo</button><button data-mode="rat" aria-pressed="${!isEst}">Rating</button></div></div>
  <div class="play"><div>${gauge(isEst ? ev : rating, isEst ? rating : ev)}<p class="mut small">${isEst ? 'Geschätzt aus der Güte deiner Züge. Der dünne Strich ist dein Rating.' : 'Dein Chess.com-Rating. Der dünne Strich ist die geschätzte Elo.'}</p></div>
  <div class="facts"><div><span>Winrate</span>${wdl(L.filter(g => M(g).score === 1).length, L.filter(g => M(g).score === .5).length, L.filter(g => !M(g).score).length)}<b class="mono">${pct(wr)}</b>${delta(bw, ' %')}</div><div><span>Accuracy</span><b class="mono">${dec(C.avg(accs))}</b></div><div><span>Rating</span><b class="mono">${rating || '–'}</b>${delta(eloDiff(L))}${above.length >= 5 ? `<small class="mut">höher als ${C.rank(rating, above)} % deiner Gegner</small>` : ''}</div></div></div>
  <div class="well">${v.length ? chart('c-elo', lineChart([{ v, c: 'var(--acc)', fill: 1 }], { lab: i => cg[i] ? day(cg[i].end) : '', marks: [...new Set([hi, lo])].map(i => ({ i, c: '#fff' })), go: i => open_(cg[i], 0) })) : ''}<p class="mut small mono">Hoch ${v[hi] ?? '–'}, Tief ${v[lo] ?? '–'}${isEst ? ', Mittel aus 5 Partien' : ''}</p></div></section>
  <section class="card"><h3>Deine letzten ${six.length} Partien</h3><div class="key"><span><i class="w"></i><b class="mono">${cnt(1)}</b> gewonnen</span><span><i class="d"></i><b class="mono">${cnt(.5)}</b> remis</span><span><i class="l"></i><b class="mono">${cnt(0)}</b> verloren</span><span class="fl">${I.flame}<b class="mono">${bestRun}</b> beste Serie</span></div><div class="grid">${six.map((g, i) => { const m = M(g); return `<button class="${cl(m.score)} ${i <= end && i > end - bestRun && bestRun > 1 ? 'run' : ''} ${i === six.length - 1 ? 'last' : ''}" data-g="${esc(g.id)}" aria-label="${word(m.score)} gegen ${esc(m.opp)}, ${day(g.end)}"></button>`; }).join('')}</div><p class="mut small">Neueste unten rechts. Antippen öffnet die Partie.</p></section>
  <section class="card"><h3>Winrate</h3><div class="wr">${W.map(([t, f]) => { const a = L.filter(f), s = x => a.filter(g => M(g).score === x).length; return `<div><span><span>${t}</span><b class="mono">${pct(winr(a))}</b></span>${wdl(s(1), s(.5), s(0))}<small class="mut">${s(1)} Siege, ${s(.5)} Remis, ${s(0)} Niederlagen</small></div>`; }).join('')}</div></section>
  <section class="card"><h3>Deine Elos</h3><p>Rating <b class="mono big1">${rating || '–'}</b> ${delta(eloDiff(L))}</p><div class="elos">${rating ? `<hr style="bottom:${hgt(rating)}%">` : ''}${SK.map(([k, , , r]) => { const x = sk.out[k]; return `<button data-rep="${r}" aria-label="${k}"><b class="mono">${x.elo || '–'}</b><i style="height:${x.elo ? hgt(x.elo) : 0}%"></i></button>`; }).join('')}</div><div class="elol">${SK.map(([, t, ic]) => `<span>${ic}${t}</span>`).join('')}</div><p class="mut small">Schätzung im Vergleich mit deinen Gegnern. Die weiße Linie ist dein Rating.${vals.length < 5 ? ' Fehlende Werte brauchen mehr analysierte Partien.' : ''}</p></section>
  ${activity()}${tacticsCard(L)}
  <section class="card"><h3>Hier scheiterst du am meisten</h3>${bad.length ? `<div class="rows">${bad.map(opRow).join('')}</div>` : empty('Keine Eröffnung mit negativer Bilanz in diesem Zeitraum.')}</section>${anNote(L)}`;
}
function activity() {
  const key_ = t => { const d = new Date(t * 1000); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }, by = {}, A = inCls(); A.forEach(g => (by[key_(g.end)] = by[key_(g.end)] || []).push(g));
  const t = new Date(now() * 1000), start = new Date(t.getFullYear(), t.getMonth(), t.getDate() - (t.getDay() + 6) % 7 - 84), cells = [], mon = []; let n = 0, an = 0;
  for (let w = 0; w < 13; w++) { const f = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7), m = f.toLocaleDateString('de-DE', { month: 'short' }); mon.push(w && m === mon.last ? '' : m); mon.last = m; for (let d = 0; d < 7; d++) { const x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d), k = x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate(), gs = by[k] || [], a = gs.filter(D).length; n += gs.length; an += a; cells.push(x > t ? '<span></span>' : `<button data-day="${k}" class="q${gs.length > 5 ? 4 : gs.length > 3 ? 3 : gs.length > 1 ? 2 : gs.length}" aria-pressed="${S.day === k}" aria-label="${x.toLocaleDateString('de-DE')}: ${gs.length} Partien">${a ? '<i></i>' : ''}</button>`); } }
  const g = S.day ? by[S.day] || [] : null, dt = S.day ? new Date(S.day / 10000 | 0, (S.day / 100 | 0) % 100 - 1, S.day % 100) : null;
  return `<section class="card" id="act"><h3>Aktivität</h3><div class="key"><span><i style="background:var(--acc)"></i><b class="mono">${n}</b> Partien in 13 Wochen</span><span><i class="w" style="border-radius:50%"></i><b class="mono">${an}</b> hier analysiert</span></div><div class="mon mono">${mon.map(m => `<span>${m}</span>`).join('')}</div><div class="heat">${cells.join('')}</div><p class="small" role="status">${g ? `<span class="mono">${day(dt / 1000)}</span> ${g.length ? `${g.length} ${g.length === 1 ? 'Partie' : 'Partien'}: ${g.filter(x => M(x).score === 1).length} Siege, ${g.filter(x => !M(x).score).length} Niederlagen` : 'keine Partie'}` : 'Tippe auf einen Tag.'}</p></section>`;
}

/* ---------- Ansichten ---------- */
const REPS = [['over', 'Übersicht', I.bars], ['goal', 'Elo-Ziel', I.target], ['blunder', 'Blunder', I.king], ['tactic', 'Taktiken', I.puzzle], ['opening', 'Eröffnung', I.book], ['conv', 'Conversion', I.crown], ['clock', 'Uhr', I.clock]];
const blunders = L => L.filter(D).reduce((s, g) => s + D(g).cls.filter((c, i) => c === 'blunder' && i % 2 === K(g)).length, 0);
const V = {
  home() {
    const L = list(), last = S.games[0], e = L.map(g => M(g).elo).find(Boolean), pz = puzzles('err').length;
    return `<h1>Schach-Analyse</h1>${talk(S.demo ? '<p>Gib deinen Chess.com-Namen ein, dann sehe ich mir deine Partien an.</p>' : `<p>Hallo ${esc(S.me)}! ${last ? `Deine letzte Partie war ${M(last).score === 1 ? 'ein Sieg' : M(last).score ? 'ein Remis' : 'eine Niederlage'} gegen ${esc(M(last).opp)}.` : ''}</p>`)}
    <form class="user" id="f-user"><input id="i-user" aria-label="Chess.com-Benutzername" placeholder="Chess.com-Benutzername" value="${esc(S.demo ? S.typed || ls.get('user') || '' : S.me)}" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"><button class="go">Laden</button></form><p id="status" class="small mut" role="status">${esc(S.st || '')}</p>
    <div class="tiles"><div><small>Rating</small><b class="mono">${e || '–'}</b>${delta(eloDiff(L))}</div><div><small>Winrate</small><b class="mono">${pct(winr(L))}</b></div><div><small>Partien</small><b class="mono">${L.length}</b></div></div>
    ${goalCard()}${last ? `<button class="go wide" data-g="${esc(last.id)}">Letzte Partie ansehen</button>` : ''}<button class="wide" data-v="train">${I.train} Aus deinen Fehlern lernen <span class="pill mono">${pz}</span></button>
    <section class="card"><div class="hd"><h3>Neueste Partien</h3><button data-v="games">Alle</button></div>${S.games.slice(0, 5).map(rowGame).join('')}</section>`;
  },
  coach() {
    const L = list(), R = S.rep, opp = L.map(g => M(g).oppElo).filter(Boolean).sort((a, b) => a - b), q = f => Math.round(opp[Math.floor((opp.length - 1) * f)] / 100) * 100;
    return `<div class="tabs" id="tabs">${REPS.map(([k, t, ic]) => `<button data-rep="${k}" aria-pressed="${k === R}">${ic}${t}${k === 'blunder' && blunders(L) ? `<span class="mut mono">${blunders(L)}</span>` : ''}</button>`).join('')}</div>
    <div class="who"><span class="ava">${esc((S.me[0] || '?').toUpperCase())}</span><div><h2>${esc(S.me)}</h2><p class="mut small">${L.length} Partien${opp.length ? `, Gegner ${q(.1)} bis ${q(.9)}` : ''}</p></div><button id="b-share" class="share">Teilen</button></div>${R === 'goal' ? `<div class="filters" style="grid-template-columns:1fr">${sel('s-cls', 'Bedenkzeit', (S.kinds || []).map(([k, n]) => [k, `${C.CLASSES[k] || k} (${n})`]), goalCls())}</div>` : filters()}<button class="wide" id="b-upd">Report aktualisieren</button><p id="status" class="small mut" role="status">${esc(S.st || '')}</p>
    ${R === 'over' ? overview() : R === 'goal' ? goalView() : REP[R](L, [...L].reverse().filter(D)) + (R === 'tactic' ? tacticsCard(L) : '') + (R === 'clock' ? '' : anNote(L))}`;
  },
  games() {
    const L = list().filter(g => (!S.find || (M(g).opp + ' ' + C.opening(g).fam).toLowerCase().includes(S.find.toLowerCase())) && (!S.res || cl(M(g).score) === S.res));
    const last = S.games[0], hid = last && !S.demo && S.cls && last.cls !== S.cls && last.end > now() - 172800;
    return `<h1>Partien</h1>${filters()}${hid ? `<button class="wide" id="b-all">Neue ${esc(C.CLASSES[last.cls] || last.cls)}-Partie anzeigen</button>` : ''}${anNote(list())}<div class="filters"><input id="q" type="search" placeholder="Gegner oder Eröffnung" aria-label="Suchen" value="${esc(S.find)}">${sel('s-res', 'Ergebnis', [['', 'Alle'], ['w', 'Siege'], ['l', 'Niederlagen'], ['d', 'Remis']], S.res)}</div><section class="card"><p class="mut small" style="margin:0">Farbe nach Accuracy:</p>${accKey}<div id="gl">${gameList(L)}</div></section>`;
  },
  settings() {
    const u = S.demo ? S.typed || ls.get('user') || '' : S.me, t = new Date(), ms = [0, 1, 2, 3, 4, 5].map(i => new Date(t.getFullYear(), t.getMonth() - i, 1));
    return `<p><button id="b-back">‹ Zurück</button></p><h1>Einstellungen</h1><p id="status" class="small mut" role="status">${esc(S.st || '')}</p><section class="card"><h3>Analyse und Brett</h3><label>Analysetiefe ${sel('s-lev', 'Analysetiefe', [['fast', 'Schnell'], ['std', 'Standard'], ['deep', 'Gründlich, dauert länger']], ls.get('level') || 'std')}</label><label>Automatisch beim Laden analysieren ${sel('s-auto', 'Automatisch analysieren', [[0, 'Keine'], [5, 'Die 5 neuesten'], [10, 'Die 10 neuesten'], [20, 'Die 20 neuesten'], [50, 'Die 50 neuesten']], auto())}</label><label>Brettfarbe ${sel('s-th', 'Brettfarbe', [['blue', 'Blau'], ['grey', 'Grau'], ['green', 'Grün'], ['wood', 'Holz']], theme())}</label><label>Haptik ${sel('s-hap', 'Haptik', [['1', 'An'], ['0', 'Aus']], hapOn() ? '1' : '0')}</label><p class="small mut">Die Tiefe gilt für neue Analysen. Alles bleibt in diesem Browser gespeichert.</p>${S.demo ? '' : '<button class="wide" id="b-more">Ältere Partien von Chess.com laden</button>'}</section>
    <section class="card"><h3>Partien importieren</h3><p>Falls das Laden über den Namen nicht klappt, zum Beispiel in der Claude-Ansicht:</p>${u ? `<p>1. Monat von <strong>${esc(u)}</strong> herunterladen</p><div class="months">${ms.map(d => `<a class="btn" target="_blank" rel="noopener" href="${API}${encodeURIComponent(u.toLowerCase())}/games/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, 0)}/pgn">${d.toLocaleDateString('de-DE', { month: 'short', year: 'numeric' })}</a>`).join('')}</div>` : '<p>Gib zuerst auf der Startseite deinen Namen ein und tippe auf Laden.</p>'}<p>2. Dateien auswählen</p><p><input type="file" id="i-file" multiple aria-label="PGN-Dateien"></p><p>Oder PGN einfügen</p><p><textarea id="i-pgn" rows="4" aria-label="PGN-Text"></textarea></p><button class="go wide" id="b-paste">Text importieren</button><p id="imp-msg" role="alert"></p></section>
    <section class="small mut"><p>Zugnoten, Accuracy und geschätzte Elo sind eigene Berechnungen und weichen von Chess.com ab. Diese App gehört weder zu Chess.com noch zu Chessigma.${BUILD ? ` Version ${BUILD}.` : ''}</p><p>Stockfish 10 (<a href="https://github.com/niklasf/stockfish.js">GPLv3, Quellcode</a>), chess.js (BSD), Eröffnungsnamen von Lichess (CC0), Figuren von Colin M.L. Burnett (GPLv2+), Schriften Onest, Syne und JetBrains Mono (OFL).</p></section>`;
  },
  game: gameView, train: trainView, brain: brainView, open: openView
};
/* ---------- Elo-Ziel ---------- */
const js = (k, d) => { try { return JSON.parse(ls.get(k)) || d; } catch (e) { return d; } }, today = () => { const t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); };
const goalCls = () => S.cls || ((S.kinds || [])[0] || [''])[0], goalKey = () => S.me.toLowerCase() + '|' + goalCls(), goalGames = () => S.games.filter(g => g.cls === goalCls());
const toGoal = () => { S.view = 'coach'; S.rep = 'goal'; render(); scrollTo(0, 0); };
/* Heute erledigte Aufgaben je Art, dazu die Trainingstage für die Serie */
function tick(k) { const t = js('day', {}), d = today(); if (t.d !== d) { t.d = d; t.n = {}; } t.n[k] = (t.n[k] || 0) + 1; ls.set('day', JSON.stringify(t)); const D_ = js('days', []); if (!D_.includes(d)) { D_.push(d); ls.set('days', JSON.stringify(D_.slice(-400))); } }
const doneToday = k => { const t = js('day', {}); return t.d === today() && t.n[k] || 0; };
function streak() { const s = new Set(js('days', [])), t = new Date(); let n = 0; const k = () => t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); if (!s.has(k())) t.setDate(t.getDate() - 1); while (s.has(k())) { n++; t.setDate(t.getDate() - 1); } return n; }
let gc = null; function goal() { const G = goalGames(), a = G.slice(0, 60), k = goalKey() + a.map(g => g.id + (D(g) ? 1 : 0)).join(); if (!gc || gc.k !== k) gc = { k, v: Goal.build(G, S.me, D) }; return gc.v; }
const saved = () => js('goals', {})[goalKey()], setGoal = v => { const o = js('goals', {}); o[goalKey()] = v; ls.set('goals', JSON.stringify(o)); };
function weakOpening() { const m = new Map(); for (const g of goalGames().slice(0, 60)) { const o = Book.pick(C.opening(g).name); if (!o) continue; const w = M(g).w, k = o.id + w, e = m.get(k) || { o, w, n: 0, s: 0 }; e.n++; e.s += M(g).score; m.set(k, e); } return [...m.values()].filter(e => e.n >= 2).sort((a, b) => (b.n - b.s) * (1 - b.s / b.n) - (a.n - a.s) * (1 - a.s / a.n))[0] || null; }
function tasks(focus) {
  const n = [8, 5, 4], T = []; focus.forEach((k, i) => { const a = Goal.AREA[k], own = puzzles(a.kind).length, kind = own ? a.kind : 'err', c = Math.min(n[i], own || puzzles('err').length), e = T.find(t => t.kind === kind); if (!c) return; if (e) return; T.push({ kind, n: c, t: a.t, s: { blu: 'Stellungen, in denen dir ein Blunder passiert ist', tac: 'verpasste Taktiken aus deinen Partien', conv: 'Gewinnstellungen, die du aus der Hand gegeben hast', end: 'Endspielfehler aus deinen Partien', opn: 'Eröffnungsfehler aus deinen Partien', rush: 'Aufgaben mit 20 Sekunden Bedenkzeit', err: 'Fehler aus deinen Partien' }[kind] }); });
  const w = focus.includes('opening') && weakOpening(); if (w) T.push({ kind: 'drill', n: 1, t: 'Eröffnung üben', s: `${w.o.name}, eine Variante`, w }); return T;
}
const p1 = x => dec(x, 1), gfmt = (k, v) => v == null ? '–' : k === 'blunder' ? p1(v) : k === 'endgame' || k === 'small' ? p1(v) : Math.round(v) + ' %';
function goalFacts(k, G) {
  const X = goalGames().slice(0, 60).filter(D), L = [], n = G.ids[k].length; if (n) L.push(`${p1(G.lost[k])} Punkte in ${X.length} Partien gingen vor allem dadurch verloren.`); else L.push('Hier liegst du unter dem Niveau deines Ziels, auch wenn es noch keine Partie allein entschieden hat.');
  const top = f => { const m = {}; for (const g of X) for (const t of D(g).tac) if (f(t, M(g).w ? 'w' : 'b')) { const q = t.mate ? 'Matt' : C.MOTIF[t.m][0]; m[q] = m[q] || { n: 0, t }; m[q].n++; } return Object.entries(m).filter(x => x[0] !== C.MOTIF.combo[0]).sort((a, b) => b[1].n - a[1].n)[0]; };
  if (k === 'blunder') { const t = top((t, c) => t.c !== c && t.allowed); if (t) L.push(`Am häufigsten lässt du das zu: ${t[0]} (${t[1].n}-mal).`); const ph = { o: 0, m: 0, e: 0 }; for (const g of X) D(g).cls.forEach((c, i) => { if (c === 'blunder' && i % 2 === K(g)) ph[D(g).ph[i]]++; }); const b = Object.entries(ph).sort((a, b) => b[1] - a[1])[0]; if (b[1] > 1) L.push(`Die meisten Blunder passieren ${{ o: 'in der Eröffnung', m: 'im Mittelspiel', e: 'im Endspiel' }[b[0]]}.`); }
  if (k === 'tactics') { const t = top((t, c) => t.c === c && !t.found); if (t) L.push(`Am häufigsten verpasst: ${t[0]} (${t[1].n}-mal). ${t[1].t.mate ? 'Prüfe jedes Schach bis zum Ende.' : C.MOTIF[t[1].t.m][1]}`); }
  if (k === 'clock') { const z = X.filter(g => g.how === 'time' && !M(g).score).length; L.push(`${z} ${z === 1 ? 'Partie' : 'Partien'} auf Zeit verloren.`); }
  if (k === 'opening') { const w = weakOpening(); if (w) L.push(`Am schwierigsten: ${w.o.name} mit ${w.w ? 'Weiß' : 'Schwarz'} (${p1(w.s)} Punkte aus ${w.n} Partien).`); }
  if (k === 'conversion') { const c = X.filter(g => D(g).adv[K(g)] != null); L.push(`Du hattest ${c.length} klare Gewinnstellungen und hast ${c.filter(g => M(g).score === 1).length} davon gewonnen.`); }
  if (k === 'endgame') { const e = X.map(g => [D(g).phase[K(g)][2], D(g).phase[1 - K(g)][2]]).filter(x => x[0] != null && x[1] != null); if (e.length) L.push(`Accuracy im Endspiel: du ${p1(C.avg(e.map(x => x[0])))}, deine Gegner ${p1(C.avg(e.map(x => x[1])))}.`); }
  return L;
}
function goalCard() {
  if (!S.games.length || !goalCls()) return ''; const s = saved(), G = goal(); if (!G.rating) return ''; const to = s ? s.to : G.to, T = G.focus ? tasks(s ? s.focus : G.focus) : [], d = T.filter(t => doneToday(t.kind) >= t.n).length;
  return `<button class="goalc" data-rep="goal"><span class="goalh"><b class="mono">${G.rating}</b> → <b class="mono to">${to}</b></span>${G.focus ? `Dein Schwerpunkt: <strong>${Goal.AREA[(s ? s.focus : G.focus)[0]].t}</strong><br><small>${s ? `Heute ${d} von ${T.length} Übungen fertig` : 'Trainingsplan ansehen'} ›</small>` : `<small>Noch ${G.need - G.n} analysierte Partien bis zu deinem Plan ›</small>`}</button>`;
}
function goalView() {
  const G = goal(), s = saved(), L = goalGames(); if (!G.rating) return empty('Für diese Bedenkzeit kenne ich dein Rating noch nicht. Lade zuerst Partien.');
  const to = s ? s.to : G.to, from = s ? s.from : Math.min(G.rating, to - 100), hit = s && G.rating >= s.to, bar = C.clamp((G.rating - from) / (to - from) * 100, 0, 100);
  const head = `<section class="card"><h3>${hit ? 'Ziel erreicht!' : 'Dein nächstes Ziel'}</h3><div class="goalh"><b class="mono">${G.rating}</b> → <b class="mono to">${to}</b><span class="mut">${hit ? 'geschafft' : `noch ${to - G.rating} Punkte`}</span></div><div class="gbar"><i style="width:${bar}%"></i></div>`;
  if (!G.focus) return `${head}<p>Für einen ehrlichen Plan brauche ich mindestens ${G.need} analysierte Partien in dieser Bedenkzeit. Bisher sind es ${G.n}.</p>${G.total < G.need ? '<p class="mut">Spiele noch ein paar Partien oder wähle oben eine andere Bedenkzeit.</p>' : ''}</section>${anNote(L)}`;
  const F = s && !hit ? s.focus : G.focus, T = tasks(F), all = T.length && T.every(t => doneToday(t.kind) >= t.n), sr = streak(), since = s ? L.filter(g => g.end * 1000 > s.t) : [], sa = since.filter(D), nm = sa.length >= 5 ? Goal.metrics(sa.map(g => ({ g, m: M(g), d: D(g) }))) : null;
  const per10 = Math.round(G.gap * 100) / 10, max = Math.max(...Object.values(G.lost), 1);
  return `${head}<p>${G.gap > .005 ? `Gegen deine letzten Gegner (Ø ${Math.round(G.opp)}) holst du <strong>${p1(G.have * 10)}</strong> Punkte aus 10 Partien. Ein Spieler mit ${G.to} holt gegen sie etwa <strong>${p1(G.want * 10)}</strong>. Dir fehlen also rund ${p1(per10)}.` : `Gegen deine letzten Gegner (Ø ${Math.round(G.opp)}) holst du ${p1(G.have * 10)} Punkte aus 10 Partien. Das reicht schon für ${G.to}. Spiele so weiter, dann zieht dein Rating nach.`}</p>${!s ? `<button class="go wide" id="b-gs">Ziel ${G.to} starten</button>` : hit ? `<button class="go wide" id="b-gs">Nächstes Ziel: ${G.to}</button>` : `<p class="mut small">Gestartet am ${day(s.t / 1000, 1)} mit ${s.from}. Seitdem ${since.length} ${since.length === 1 ? 'Partie' : 'Partien'}${sr ? `, Trainingsserie: ${sr} ${sr === 1 ? 'Tag' : 'Tage'}` : ''}.</p>`}</section>
  <section class="card"><h3>${all ? 'Für heute fertig!' : 'Heute trainieren'}</h3><p class="mut small">Alle Aufgaben stammen aus deinen eigenen Partien.</p>${T.map(t => { const n = Math.min(doneToday(t.kind), t.n), ok = n >= t.n; return `<div class="task ${ok ? 'ok' : ''}"><i>${ok ? '✓' : ''}</i><span><strong>${t.t}</strong><small>${n} von ${t.n}: ${esc(t.s)}</small></span><button ${ok ? '' : 'class="go"'} ${t.w ? `data-ol="${t.w.o.id}" data-oc="${t.w.w ? 'w' : 'b'}"` : `data-gt2="${t.kind}" data-n="${ok ? t.n : t.n - n}"`}>${ok ? 'Nochmal' : n ? 'Weiter' : 'Start'}</button></div>`; }).join('') || empty('Noch keine passenden Aufgaben.')}</section>
  <section class="card"><h3>Achte in der nächsten Partie darauf</h3>${F.slice(0, 2).map(k => `<p>${Goal.AREA[k].rule}</p>`).join('')}</section>
  <h2>Daran musst du arbeiten</h2>${F.map((k, i) => { const a = Goal.AREA[k], v = s && s.now ? s.now[k] : G.M[k], z = s && s.aim ? s.aim[k] : G.aim[k], c = nm && nm[k]; return `<section class="card"><h3>${i + 1}. ${a.t}</h3>${goalFacts(k, G).map(t => `<p>${esc(t)}</p>`).join('')}${v != null && z != null ? `<div class="now"><span><small>${s ? 'Beim Start' : 'Jetzt'}</small><b class="mono">${gfmt(k, v)}</b></span><span>→</span><span><small>Richtwert</small><b class="mono up">${gfmt(k, z)}</b></span></div><p class="mut small">${a.unit}${s ? c != null ? `. Seit dem Start: <strong class="${(a.up ? c >= v : c <= v) ? 'up' : 'down'}">${gfmt(k, c)}</strong>` : `. Den Vergleich zeige ich nach 5 neuen analysierten Partien (bisher ${sa.length})` : ''}.</p>` : ''}<button data-rep="${{ blunder: 'blunder', tactics: 'tactic', conversion: 'conv', endgame: 'blunder', opening: 'opening', clock: 'clock' }[k]}">Report ansehen</button></section>`; }).join('')}
  <section class="card"><h3>Hier verlierst du Punkte</h3><p>${p1(G.all)} verlorene Punkte aus ${G.n} analysierten Partien, nach Hauptursache:</p>${Object.entries(G.lost).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hb"><span>${Goal.AREA[k].s}</span><i style="width:${v / max * 100}%"></i><b class="mono">${p1(v)}</b></div>`).join('')}<p class="mut small">Eine Niederlage zählt 1, ein Remis 0,5. Jede Partie bekommt genau eine Hauptursache, das ist eine Vereinfachung.</p></section>
  ${s && !hit ? `<section class="card"><h3>Plan anpassen</h3><p>${sa.length >= 15 ? `Du hast ${sa.length} neue analysierte Partien. Jetzt lohnt sich ein neuer Plan.` : 'Bleib bei einem Plan am besten 15 bis 20 Partien lang, sonst siehst du keinen Effekt.'}</p><button class="${sa.length >= 15 ? 'go ' : ''}wide" id="b-gn">Schwächen neu auswerten</button></section>` : ''}${anNote(L)}<p class="mut small">Richtwerte sind Schätzungen aus deinen Partien. Sie zeigen die Richtung, garantieren aber kein Rating.</p>`;
}
function startGoal(neu) { const G = goal(), s = saved(); if (!G.focus) return; setGoal({ from: neu && s ? s.from : G.rating, to: neu && s ? s.to : G.to, t: Date.now(), focus: G.focus, now: G.M, aim: G.aim }); render(); scrollTo(0, 0); }
const gameList = L => (L.length ? L.slice(0, S.page).map(rowGame).join('') : empty('Keine passenden Partien.')) + (L.length > S.page ? `<p><button class="wide" id="b-page">Mehr anzeigen (${L.length - S.page})</button></p>` : '');
const REP = {
  opening(L, A) {
    const O = C.openings(L, S.me, D), by = w => O.filter(o => o.w === w).sort((a, b) => b.n - a.n).slice(0, 12), ev = A.map(g => M(g).w ? D(g).op : 100 - D(g).op), W = O.filter(o => o.n >= 3).sort((a, b) => a.score - b.score), lo = W[0], hi = W[W.length - 1];
    return `<h2>Eröffnungen</h2><p class="mut">Prozent heißt: Punkte pro Partie, Remis zählt halb.</p>${lo && hi && lo !== hi ? `<div class="big"><div><b>${pct(hi.score)}</b>${esc(hi.fam)}, ${hi.w ? 'Weiß' : 'Schwarz'}: deine beste</div><div><b>${pct(lo.score)}</b>${esc(lo.fam)}, ${lo.w ? 'Weiß' : 'Schwarz'}: deine schwächste</div></div>` : ''}
    ${ev.length ? `<section class="card"><h3>Gewinnchance nach Zug 10, je Partie</h3>${chart('c-op', lineChart([{ v: ev, c: 'var(--acc)' }, { v: ev.map(() => 50), c: 'var(--mut)', dash: 1, name: 'ausgeglichen' }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => i < 0 ? '' : day(A[i].end), go: i => open_(A[i], 20) }))}</section>` : ''}
    <div class="cols">${[[true, 'Mit Weiß'], [false, 'Mit Schwarz']].map(([w, t]) => `<section class="card"><h3>${t}</h3><div class="rows">${by(w).map(opRow).join('') || empty('Keine Partien.')}</div></section>`).join('')}</div>`;
  },
  blunder(L, A) {
    if (!A.length) return '<h2>Blunder</h2>';
    const own = (g, f) => D(g).cls.map((c, i) => [c, i]).filter(([c, i]) => (i % 2 === 0) === M(g).w && f(c, i)), n = (g, k) => own(g, c => c === k).length, rows = A.slice(-40).map(g => ({ g, v: [n(g, 'blunder'), n(g, 'miss'), n(g, 'mistake')] }));
    const tot = k => A.reduce((s, g) => s + n(g, k), 0), P = { o: [0, 0], m: [0, 0], e: [0, 0] }, F = {}, worst = [];
    for (const g of A) { const d = D(g); own(g, () => 1).forEach(([c, i]) => { P[d.ph[i]][1]++; if (c === 'blunder') { P[d.ph[i]][0]++; const p = { N: 'Springer', B: 'Läufer', R: 'Turm', Q: 'Dame', K: 'König', O: 'König' }[g.san[i][0]] || 'Bauer'; F[p] = (F[p] || 0) + 1; worst.push([d.loss[i], g, i]); } }); }
    worst.sort((a, b) => b[0] - a[0]); const h = A.length >> 1, r = a => C.avg(a.map(g => n(g, 'blunder')));
    return `<h2>Blunder</h2><div class="big"><div><b>${dec(tot('blunder') / A.length)}</b>Blunder pro Partie</div><div><b>${dec(tot('mistake') / A.length)}</b>Fehler pro Partie</div><div><b>${dec(tot('miss') / A.length)}</b>Verpasste Chancen</div>${h >= 3 ? `<div><b>${dec(r(A.slice(-h)))}</b>Blunder in der neueren Hälfte, davor ${dec(r(A.slice(0, h)))}</div>` : ''}</div>
    <section class="card"><h3>Fehler je Partie, älteste links</h3>${chart('c-bl', stackChart(rows, { c: [Art.COL.blunder, Art.COL.miss, Art.COL.mistake], names: ['Blunder', 'Verpasst', 'Fehler'], lab: i => `${day(rows[i].g.end)}, ${M(rows[i].g).opp}`.slice(0, 26) }))}${key([[Art.COL.blunder, 'Blunder'], [Art.COL.miss, 'Verpasst'], [Art.COL.mistake, 'Fehler']])}</section>
    <div class="cols"><section class="card"><h3>Blunder auf 100 Züge, nach Phase</h3>${hbars([['Eröffnung', 'o'], ['Mittelspiel', 'm'], ['Endspiel', 'e']].map(([t, k]) => [t, P[k][1] ? P[k][0] / P[k][1] * 100 : null]), 0, dec)}</section><section class="card"><h3>Blunder nach gezogener Figur</h3>${hbars(Object.entries(F).sort((a, b) => b[1] - a[1]))}</section></div>
    <section class="card tac"><h3>Deine teuersten Züge</h3><div class="list">${worst.slice(0, 12).map(([l, g, i]) => plyBtn(g, i + 1, `${C.no(i)}${esc(C.deSan(g.san[i]))} (−${Math.round(l * 100)} %) gegen ${esc(M(g).opp)}`, 'a')).join('')}</div></section>`;
  },
  tactic(L, A) {
    if (!A.length) return '<h2>Taktiken</h2>';
    const c = g => { const o = [0, 0, 0]; for (const t of D(g).tac) (t.c === 'w') === M(g).w ? o[t.found ? 0 : 1]++ : t.allowed && o[2]++; return o; }, rows = A.slice(-40).map(g => ({ g, v: c(g) })), T = A.map(c).reduce((a, b) => a.map((x, i) => x + b[i]), [0, 0, 0]);
    const by = {}; for (const g of A) for (const t of D(g).tac) { const own = (t.c === 'w') === M(g).w, k = t.mate ? 'Mattmuster' : C.info(t)[0]; if (!own && !t.allowed) continue; const o = by[k] = by[k] || [0, 0, 0]; o[own ? (t.found ? 0 : 1) : 2]++; }
    const mx = Math.max(1, ...Object.values(by).map(v => v[0] + v[1] + v[2])), cs = ['var(--win)', '#fbb91f', 'var(--loss)'];
    const cum = []; let f = 0, n = 0; for (const g of A) { const v = c(g); f += v[0]; n += v[0] + v[1]; cum.push(n ? f / n * 100 : null); }
    const bw = Object.entries(by).sort((a, b) => b[1][1] + b[1][2] - a[1][1] - a[1][2])[0];
    return `<h2>Taktiken</h2><div class="big"><div><b>${T[0] + T[1] ? pct(T[0] / (T[0] + T[1])) : '–'}</b>deiner Chancen gefunden</div><div><b>${T[0]}</b>gefunden</div><div><b>${T[1]}</b>verpasst</div><div><b>${T[2]}</b>zugelassen</div></div>${bw && bw[1][1] + bw[1][2] ? `<p>Dein größtes Übungsfeld: <strong>${bw[0]}</strong> (${bw[1][1]} verpasst, ${bw[1][2]} zugelassen).</p>` : ''}
    <section class="card"><h3>Taktiken je Partie, älteste links</h3>${chart('c-ta', stackChart(rows, { c: cs, names: ['gefunden', 'verpasst', 'zugelassen'], lab: i => `${day(rows[i].g.end)}, ${M(rows[i].g).opp}`.slice(0, 26) }))}${key([[cs[0], 'gefunden'], [cs[1], 'verpasst'], [cs[2], 'zugelassen']])}</section>
    <section class="card"><h3>Trefferquote im Verlauf</h3>${chart('c-tq', lineChart([{ v: cum, c: 'var(--acc)', fill: 1 }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => A[i] ? day(A[i].end) : '' }))}</section>
    <section class="card"><h3>Nach Motiv</h3>${Object.entries(by).sort((a, b) => b[1].reduce((x, y) => x + y) - a[1].reduce((x, y) => x + y)).map(([k, v]) => `<div class="hb"><span>${k}</span><div style="display:flex;height:20px">${v.map((x, i) => `<i style="width:${x / mx * 100}%;background:${cs[i]}"></i>`).join('')}</div><b>${v[0] + v[1] + v[2]}</b></div>`).join('')}</section>`;
  },
  conv(L, A) {
    const X = A.map(g => { const m = M(g), k = m.w ? 0 : 1, d = D(g); return { g, m, up: d.adv[k], dn: d.adv[1 - k] }; }), up = X.filter(x => x.up != null), dn = X.filter(x => x.dn != null), s = (a, v) => a.filter(x => x.m.score === v).length, lost = up.filter(x => x.m.score < 1), saved = dn.filter(x => x.m.score > 0);
    const cum = []; let p = 0; up.forEach((x, i) => { p += x.m.score; cum.push(p / (i + 1) * 100); });
    return `<h2>Conversion</h2><p class="mut">Gewinnstellung heißt: so viel Vorteil wie etwa vier Bauern, über zwei Halbzüge.</p>${up.length ? `<div class="big"><div><b>${pct(s(up, 1) / up.length)}</b>deiner Gewinnstellungen gewonnen</div><div><b>${up.length}</b>Partien mit Gewinnstellung</div><div><b>${lost.length}</b>davon nicht gewonnen</div><div><b>${saved.length} von ${dn.length}</b>Verluststellungen gerettet</div></div>
    <div class="cols"><section class="card"><h3>Aus Gewinnstellungen</h3>${wdl(s(up, 1), s(up, .5), s(up, 0))}<p class="small mut">${s(up, 1)} Siege, ${s(up, .5)} Remis, ${s(up, 0)} Niederlagen</p></section><section class="card"><h3>Aus Verluststellungen</h3>${wdl(s(dn, 1), s(dn, .5), s(dn, 0))}<p class="small mut">${s(dn, 1)} Siege, ${s(dn, .5)} Remis, ${s(dn, 0)} Niederlagen</p></section></div>
    <section class="card"><h3>Ausbeute im Verlauf</h3>${chart('c-co', lineChart([{ v: cum, c: 'var(--acc)', fill: 1 }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => up[i] ? day(up[i].g.end) : '' }))}</section>` : empty('Noch keine Gewinnstellung in den analysierten Partien.')}
    <div class="cols"><section class="card"><h3>Aus der Hand gegeben</h3>${lost.reverse().slice(0, 10).map(x => rowGame(x.g)).join('') || empty('Keine. Stark.')}</section><section class="card"><h3>Noch gerettet</h3>${saved.reverse().slice(0, 10).map(x => rowGame(x.g)).join('') || empty('Noch keine.')}</section></div>`;
  },
  clock(L) {
    const X = L.map(g => { const m = M(g); return { g, m, a: C.clockInfo(g, m.w), b: C.clockInfo(g, !m.w) }; }).filter(x => x.a && x.b); if (!X.length) return '<h2>Uhr</h2>' + empty('In diesen Partien stehen keine Uhrzeiten.');
    const cur = k => { const o = []; for (let i = 0; i < 60; i++) { const v = X.map(x => x[k].left[i]).filter(y => y != null); if (v.length < Math.max(1, X.length * .15)) break; o.push(C.avg(v) * 100); } return o; }, a = cur('a'), b = cur('b');
    const tl = X.filter(x => x.g.how === 'time' && x.m.score === 0).length, tw = X.filter(x => x.g.how === 'time' && x.m.score === 1).length, ph = [[0, 10], [10, 25], [25, 999]].map(([p, q]) => C.avg(X.flatMap(x => x.a.used.slice(p, q))));
    const press = [[0, 0], [0, 0], [0, 0]]; for (const x of X) { const d = D(x.g); if (!d) continue; x.a.left.forEach((l, i) => { const p = i * 2 + (x.m.w ? 0 : 1), z = press[l < .1 ? 0 : l < .3 ? 1 : 2]; if (p < d.cls.length) { z[1]++; if (d.cls[p] === 'blunder' || d.cls[p] === 'mistake' || d.cls[p] === 'miss') z[0]++; } }); }
    const sec = v => dec(v) + ' s', low = X.filter(x => x.a.left.some(y => y < .1)), W = low.filter(x => x.m.score === 1).length;
    return `<h2>Uhr</h2><div class="big"><div><b>${tl}</b>auf Zeit verloren</div><div><b>${tw}</b>auf Zeit gewonnen</div><div><b>${low.length ? pct(W / low.length) : '–'}</b>Siege, wenn du in Zeitnot kamst (${low.length} Partien)</div></div>
    <section class="card"><h3>Restzeit je Zug, im Schnitt</h3>${chart('c-cl', lineChart([{ v: a, c: 'var(--acc)', name: 'Du' }, { v: b, c: '#8fb7dd', name: 'Gegner' }], { lo: 0, hi: 100, fmt: v => Math.round(v) + '%', lab: i => 'Zug ' + (i + 1) }))}${key([['var(--acc)', 'Du'], ['#8fb7dd', 'Gegner']])}</section>
    <div class="cols"><section class="card"><h3>Bedenkzeit pro Zug</h3>${hbars([['Zug 1 bis 10', ph[0]], ['Zug 11 bis 25', ph[1]], ['ab Zug 26', ph[2]]], 0, sec)}</section><section class="card"><h3>Fehlerquote nach Restzeit</h3>${press.some(z => z[1]) ? hbars([['unter 10 %', 0], ['10 bis 30 %', 1], ['über 30 %', 2]].map(([t, i]) => [t, press[i][1] ? press[i][0] / press[i][1] * 100 : null]), 0, v => Math.round(v) + '%') : empty('Erscheint, sobald Partien analysiert sind.')}</section></div>`;
  }
};


/* ---------- Partieansicht ---------- */
let RP = null;
function open_(g, ply) { if (!g) return; halt(); S.v = null; if (S.view !== 'game') { S.from = S.view; S.y = scrollY; } S.game = g; S.ply = Math.min(ply || 0, g.san.length); S.tab = ply ? 'analysis' : 'report'; S.flip = !M(g).w; S.view = 'game'; S.long = S.best = S.all = false; RP = C.replay(g); render(); scrollTo(0, 0); if (!D(g)) enqueue([g], true); }
const evStr = (e, sgn = 1) => Math.abs(e) > 90000 ? (e > 0 ? '' : '−') + 'M' + (100000 - Math.abs(e)) : (e > 0 && sgn ? '+' : e < 0 ? '−' : '') + dec(Math.abs(e) / 100, sgn ? 2 : 1);
const evTxt = (a, i, sgn = 1) => RP.end === -100000 && i === RP.mv.length ? 'Matt' : evStr(a.raw.e[i] * (i % 2 ? -1 : 1), sgn);
const waiting = () => `<section class="card"><h3 id="ga">Analyse startet …</h3><p class="mut">Stockfish prüft jeden Zug auf deinem Gerät. Du kannst die Partie unter „Analyse“ schon durchklicken.</p></section>`;
function gameView() {
  const g = S.game, m = M(g), vs = k => `<span class="${k ? 'bl' : 'wh'}"><i class="ava s">${esc((k ? g.black : g.white)[0].toUpperCase())}</i><b>${esc(k ? g.black : g.white)}</b>${g.res === (k ? 0 : 1) ? I.crown : ''}</span>`;
  return `<div class="vsbar"><button id="b-back" aria-label="Zurück">‹</button><div class="vs">${vs(0)}<em>VS</em>${vs(1)}</div><button data-v="settings" aria-label="Einstellungen">⚙︎</button></div>${{ report: tabReport, analysis: tabAnalysis, insights: tabInsights }[S.tab](g, D(g), m)}`;
}
function tabReport(g, d, m) {
  const op = C.opening(g), head = `<p class="mut small mid">${word(m.score)} ${m.score === .5 ? '' : HOW[g.how] || ''}, ${esc(op.fam)}${op.vari ? ': ' + esc(op.vari) : ''}, ${day(g.end, 1)}</p>`; if (!d) return talk('<p>Ich sehe mir die Partie gerade an.</p>') + head + waiting();
  const n = (c, k) => d.cls.filter((x, i) => x === c && i % 2 === k).length, box = (a, t, b, c = []) => `<b class="box mono" ${c[0] ? `style="color:${c[0]}"` : ''}>${a}</b><span class="mut">${t}</span><b class="box mono" ${c[1] ? `style="color:${c[1]}"` : ''}>${b}</b>`, rows = c => [0, 1, 2].map(j => j === 1 ? `<span class="nt">${Art.seal(c)}${C.CLS[c][0]}</span>` : `<b class="mono" style="${n(c, j / 2) ? `color:color-mix(in srgb,${Art.COL[c]} 75%,#fff)` : 'color:#777'}">${n(c, j / 2)}</b>`).join(''), er = puzzles('err', g).length;
  return talk(`<p>Das Wichtigste aus dieser Partie: ${esc(Why.three(g, d, S.an.get(g.id).raw, RP, m)[0].t)}</p>`) + head + `<div class="evalbox">${`<svg class="ch evc" id="c-ev" role="img" aria-label="Bewertungsverlauf"></svg>`}</div>
  <div class="score"><span class="pn">${esc(g.white)}<small class="mut">${g.we || ''}</small></span><span></span><span class="pn">${esc(g.black)}<small class="mut">${g.be || ''}</small></span>${box(dec(accOf(g, 0)), 'Accuracy', dec(accOf(g, 1)), [0, 1].map(k => accOf(g, k) == null ? null : accCol(accOf(g, k))))}${['brilliant', 'great', 'sneaky', 'best', 'inaccuracy', 'mistake', 'miss', 'blunder'].map(rows).join('')}${S.all ? ['excellent', 'good', 'book', 'forced'].map(rows).join('') : ''}</div><button class="more" id="b-all" aria-label="${S.all ? 'Weniger' : 'Mehr'} Zugnoten">${S.all ? '▴' : '▾'}</button>
  <div class="score">${box(d.gr[0] || '–', 'Partie-Elo', d.gr[1] || '–')}${['Eröffnung', 'Mittelspiel', 'Endspiel'].map((t, i) => `<b class="mono">${dec(d.phase[0][i])}</b><span class="mut">${t}</span><b class="mono">${dec(d.phase[1][i])}</b>`).join('')}</div>
  <button class="go wide" data-gt="analysis">Durchgehen</button><button class="wide" id="b-learn" ${er ? '' : 'disabled'}>${I.target} Aus Fehlern lernen <span class="pill mono">${er}</span></button>
  ${threeCard(g, d, m)}${g.url ? `<p class="mid"><a href="${esc(g.url)}" target="_blank" rel="noopener">Auf Chess.com ansehen</a></p>` : ''}`;
}
function evalChart(g, d) {
  return (svg, W, H) => {
    if (!W) return; const v = d.ww, x = i => i / (v.length - 1) * W, y = p => H - p / 100 * H, key_ = ['blunder', 'miss', 'brilliant', 'great', 'sneaky'];
    svg.innerHTML = `<path d="M0 ${H}${v.map((p, i) => `L${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('')}L${W} ${H}Z" fill="#f4f4f2"/><path d="M0 ${H / 2}H${W}" stroke="#8c8c8c"/>${d.cls.map((c, i) => key_.includes(c) ? `<g transform="translate(${C.clamp(x(i + 1) - 9, 0, W - 18)} ${C.clamp(y(v[i + 1]) - 9, 0, H - 18)}) scale(.75)">${Art.sealG(c)}</g>` : '').join('')}<path d="M${C.clamp(x(S.ply), 1.5, W - 1.5)} 0V${H}" stroke="var(--acc)" stroke-width="3"/>`;
    svg.onclick = e => { const r = svg.getBoundingClientRect(); goPly(C.clamp(Math.round((e.clientX - r.left) / W * (v.length - 1)), 0, v.length - 1)); };
  };
}
/* So viele ganze Sätze, wie in die feste Sprechblase passen; der Rest steht unter „Erklären“ */
const room = () => innerWidth < 380 ? 90 : 112;
const fit = (t, n) => { const a = t.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) || [t]; let o = a[0]; for (let i = 1; i < a.length && (o + a[i]).trim().length <= n; i++) o += a[i]; return o.trim(); };
function tabAnalysis(g, d) {
  if (S.v) return vView();
  const i = S.ply, a = S.an.get(g.id), c = d && i ? d.cls[i - 1] : null, lm = RP.mv[i - 1], san = i ? C.deSan(g.san[i - 1]) : ''; let b, long = '', fen = RP.fens[i], ln = [], step = null, txt = '', vis = null; const me = M(g).w ? 'w' : 'b', op = me === 'w' ? 'b' : 'w', side = mine => mine ? [me, 'me'] : [op, 'op'];
  if (!i) b = `<h3>Partie-Review</h3><div class="tx"><p>${d ? 'So lief die Partie. Tippe unterwegs eine Figur an, um andere Züge zu spielen.' : '<span id="ga">Die Analyse läuft noch.</span>'}</p></div><button class="go wide" data-s="1">Los geht’s</button>`;
  else if (!d) b = `<h3>${esc(san)}</h3><div class="tx"><p id="ga">Analyse läuft …</p></div>`;
  else if (S.best && (ln = Why.line(d, a.raw, RP, i - 1, M(g).w ? 'w' : 'b')).length) {
    const k = C.clamp(S.bk || 0, 0, ln.length - 1), x = ln[k]; fen = x.fen; step = x;
    b = `<div class="mvh">${x.done ? '' : Art.seal('best')}<b class="mono">${x.done ? 'Ergebnis' : esc(C.deSan(x.san))}</b><span>${x.done ? '' : k ? x.mine ? 'Du' : 'Gegner' : 'Bester Zug'}</span><em class="mono">${k + 1}/${ln.length}</em></div><div class="tx"><p>${Viz.rich(txt = fit(Why.say(x.idea, 2), room()), {}, side(x.mine))}</p></div><div class="two"><button class="dark" id="b-best" aria-pressed="true">Zurück</button><button class="go" id="b-ln">${x.done ? 'Von vorn' : 'Weiter ›'}</button></div>`;
  }
  else if (S.run) b = `<div class="mvh">${Art.seal(c)}<b class="mono">${esc(san)}</b><span>${C.CLS[c][0]}</span><em class="mono">${evTxt(a, i)}</em></div><div class="tx"></div><div class="two"><button class="dark" id="b-best" ${a.raw.p[i - 1] ? '' : 'disabled'} aria-pressed="false">${I.crown}Bester</button><button class="go" id="b-long" aria-expanded="false">Erklären</button></div>`;
  else {
    const y = Why.explain(g, d, a.raw, RP, i - 1, M(g).w ? 'w' : 'b', c === 'book' ? Book.own(RP.fens[i]) : null), bad = C.BAD.includes(c), com = C.comment(g, d, a.raw, RP, i - 1, S.me), sh = bad && y.reply && !/erlaub|übersieh/.test(com) ? (lm.color === me ? `Dein Gegner antwortet stark mit ${y.reply}.` : `Du kannst stark mit ${y.reply} antworten.`) : com;
    const own = lm.color === me, who = { [y.reply]: side(!own), [y.best]: side(own), [san]: side(own) }, hf = fit(y.hint, room() - 12 - (sh + y.best).length), hint = (sh + y.best + hf).length < room() - 12 ? hf : '', better = bad && !y.isB && y.best;
    vis = bad ? { text: sh, fen, arrows: [...(y.reply && sh.includes(y.reply) ? [[y.replyU.slice(0, 2), y.replyU.slice(2, 4), Viz.COL[own ? 'op' : 'me']]] : []), ...(better ? [[y.bestU.slice(0, 2), y.bestU.slice(2, 4), Viz.COL[own ? 'me' : 'op']]] : [])] } : { text: txt = fit(y.did, room()), fen: RP.fens[i - 1], uci: lm.lan };
    long = S.long ? `<div class="long" id="long">${Viz.legend}${y.secs.map(([t, x, v]) => `<div class="sec ${v ? '' : 'no'}"><h4>${Viz.rich(t, who, side(own))}</h4>${v ? boardSvg('', v.fen, Viz.opts(v, { mini: 1, flip: S.flip, theme: theme() })) : ''}${Array.isArray(x) ? `<ul>${x.map(q => `<li>${Viz.rich(q, who, side(own))}</li>`).join('')}</ul>` : `<p>${Viz.rich(x, who, side(own))}</p>`}</div>`).join('')}</div>` : '';
    b = `<div class="mvh">${Art.seal(c)}<b class="mono">${esc(san)}</b><span>${C.CLS[c][0]}</span><em class="mono">${evTxt(a, i)}</em></div><div class="tx"><p>${bad ? `${Viz.rich(sh, who, side(own))}${better ? ` <strong>Besser:</strong> ${Viz.rich('Besser: ' + y.best, who).slice(8)}. ${Viz.rich(hint, who, side(own))}` : ''}` : Viz.rich(txt, who, side(own))}</p></div><div class="two"><button class="dark" id="b-best" ${a.raw.p[i - 1] ? '' : 'disabled'} aria-pressed="false">${I.crown}Bester</button><button class="go" id="b-long" aria-expanded="${S.long}">${S.long ? 'Schließen' : 'Erklären'}</button></div>${long}`;
  }
  let o = { flip: S.flip, theme: theme() }; if (step) { if (step.done) o.hl = { [step.last[0]]: '#5f9d2f', [step.last[1]]: '#5f9d2f' }; else o = Viz.opts({ fen: step.fen, uci: step.uci, mine: step.mine, text: txt }, o); } else if (lm) { const col = c ? Art.COL[c] : '#fbb91f'; o.hl = { [lm.from]: col, [lm.to]: col }; if (c && !S.run) o.badge = [lm.to, c]; if (vis) { const k = Viz.marks(vis.text, vis.fen, vis.uci); o.rings = k.rings; o.hl = Object.assign(k.hl, o.hl); o.arrows = [...(vis.arrows || []), ...k.arrows]; } }
  const w = d ? d.ww[i] : 50, strip_ = g.san.map((s, j) => `<button id="p${j + 1}" data-ply="${j + 1}" ${j + 1 === i ? 'aria-current="true"' : ''}>${esc(C.deSan(s))}${d ? Art.seal(d.cls[j]) : ''}</button>`).join('');
  return `${talk(b, '', 'fix')}<div class="evh"><i style="width:${w}%"></i><hr><b class="mono">${d ? evTxt(a, i, 0) : ''}</b></div>${boardSvg('bd', fen, o)}<div class="ctl"><button data-s="-1" aria-label="Zug zurück" ${i ? '' : 'disabled'}>‹</button><div class="strip" id="mv">${strip_}</div><button data-s="1" aria-label="Zug vor" ${i < RP.mv.length ? '' : 'disabled'}>›</button><button class="go" id="b-next" ${i < RP.mv.length ? 'aria-label="Bis zum nächsten Schlüsselmoment vorspielen"' : ''}>${i < RP.mv.length ? 'Weiter' : 'Fertig'}</button></div><div class="two"><button id="b-flip">Brett drehen</button><button id="b-key" ${d && keyAt(-1) ? '' : 'disabled'}>Voriger Schlüsselmoment</button></div>`;
}
/* Nächster (1) oder voriger (-1) Schlüsselmoment ab der aktuellen Stellung, null wenn es keinen gibt */
const KEYS = ['brilliant', 'great', 'sneaky', 'inaccuracy', 'mistake', 'miss', 'blunder'];
function keyAt(s) { const c = D(S.game).cls; for (let p = S.ply + s; p > 0 && p <= c.length; p += s) if (KEYS.includes(c[p - 1])) return p; return null; }
/* Drei Punkte als Liste: nur einer ist offen, mit einem Brett und dem Umschalter „Dein Zug / Besser“ */
const threeCard = (g, d, m) => {
  const me = [m.w ? 'w' : 'b', 'me'], op = [m.w ? 'b' : 'w', 'op'], t = S.th && S.th.id === g.id ? S.th : S.th = { id: g.id, o: 0, b: 0 };
  return `<section class="card" id="three"><h3>3 Punkte zum Verbessern</h3><div class="pts">${Why.three(g, d, S.an.get(g.id).raw, RP, m).map((x, n) => {
    const who = {}; if (x.who) { for (const [q, c] of x.who.san) who[q] = c === me[0] ? me : op; Object.assign(who, { [x.who.reply]: op, [x.who.best]: me, [x.who.played]: me }); }
    const R = q => Viz.rich(q, who, me), on = t.o === n, V_ = x.v || [], v = V_[V_.length > 1 ? t.b : 0];
    return `<div class="pt"><button class="ph" data-th="${n}" aria-expanded="${on}"><i>${n + 1}</i><span><b>${esc(x.t)}</b>${x.i == null ? '' : `<small class="mut">Zug ${(x.i >> 1) + 1}${x.cost > 0 ? ` · Gewinnchance −${x.cost} %` : ''}</small>`}</span><u>${on ? '−' : '+'}</u></button>${on ? `<div class="pb">${V_.length > 1 ? `<div class="sw"><button data-tb="0" aria-pressed="${!t.b}" style="--q:var(--loss)">Dein Zug</button><button data-tb="1" aria-pressed="${!!t.b}" style="--q:var(--win)">Besser</button></div>` : ''}${v ? `<button class="bb" data-ply="${v.ply}" ${v.b ? 'data-pb="1"' : ''} style="--q:${v.bad ? 'var(--loss)' : v.b ? 'var(--win)' : 'var(--line)'}" aria-label="Stellung in der Analyse öffnen">${boardSvg('', v.fen, Viz.opts(v, { mini: 1, theme: theme(), flip: !m.w }))}</button>` : ''}<div class="px"><p ${v && v.b ? 'aria-hidden="true"' : ''}>${R(x.x)}</p>${V_.length > 1 ? `<p ${v.b ? '' : 'aria-hidden="true"'}>${R(`Besser war ${V_[1].move}.${V_[1].text ? ' ' + V_[1].text : ''}`)}</p>` : ''}</div>${x.r ? `<p class="mk"><b>${x.rl || 'Merke dir'}</b>${R(x.r)}</p>` : ''}</div>` : ''}</div>`;
  }).join('')}</div></section>`;
};
function tabInsights(g, d, m) {
  if (!d) return talk('<p>Einen Moment noch.</p>') + waiting();
  const k = K(g), A = S.games.filter(x => x.cls === g.cls && D(x)), f = fn => A.map(x => fn(x, 1 - K(x))), bl = (x, j) => -D(x).cls.filter((c, i) => i % 2 === j && c === 'blunder').length / D(x).cls.length, PH = j => (x, s) => D(x).phase[s][j];
  const rows = [['Accuracy', I.pen, (x, j) => D(x).acc[j]], ['Eröffnung', I.book, PH(0)], ['Mittelspiel', I.knight, PH(1)], ['Endspiel', I.pawn, PH(2)], ['Blunder', I.king, bl]].map(([t, ic, fn]) => [t, ic, C.rank(fn(g, k), f(fn))]), has = rows.filter(r => r[2] != null), w = [...has].sort((a, b) => a[2] - b[2])[0], hi = [...has].sort((a, b) => b[2] - a[2])[0];
  const mine_ = d.tac.filter(t => (t.c === 'w') === m.w).map(t => ({ g, i: t.i, san: t.san, name: C.info(t)[0], ok: t.found, t })), al = d.tac.filter(t => (t.c === 'w') !== m.w && t.allowed).map(t => ({ g, i: t.i, san: t.san, name: C.info(t)[0], ok: t.found, t }));
  const lab = v => v >= 50 ? `Top ${Math.max(1, 100 - v)} %` : `untere ${Math.max(1, v)} %`, opp = A.map(x => M(x).oppElo).filter(Boolean).sort((a, b) => a - b), N = { Accuracy: 'Deine Genauigkeit', Eröffnung: 'Die Eröffnung', Mittelspiel: 'Das Mittelspiel', Endspiel: 'Das Endspiel', Blunder: 'Die Zahl der Blunder' };
  return talk(`<p>${w && hi !== w ? `${N[hi[0]]} war deine Stärke. ${w[2] < 50 ? `${N[w[0]]} hat dich am meisten gekostet.` : 'Rundum über dem Schnitt.'}` : 'Das steckt in dieser Partie.'}</p>`) + threeCard(g, d, m) + `<section class="flat"><div class="sh">${I.target}<div><h3>Aus dieser Partie</h3><p class="mut">Taktiken: ${mine_.filter(x => x.ok).length} gefunden, ${mine_.filter(x => !x.ok).length} verpasst, ${al.length} zugelassen</p></div></div><div class="minis">${mine_.map(x => miniCard(x)).join('')}</div>${al.length ? `<h3>Zugelassen</h3><div class="minis">${al.map(x => miniCard(x, false)).join('')}</div>` : ''}</section>
  <section class="flat"><div class="sh">${I.gauge}<h3>Wo du in dieser Partie stehst</h3><span class="mut mono small">vs. ${opp.length ? opp[0] + '–' + opp[opp.length - 1] : 'Gegner'}</span></div>${has.length ? rows.map(([t, ic, v]) => { const c = v == null ? '' : v >= 50 ? 'var(--win)' : v >= 20 ? '#f59e0b' : 'var(--loss)'; return `<div class="stand">${ic}<span>${t}</span><div>${v == null ? '' : `<i style="left:${Math.min(50, v)}%;width:${Math.abs(v - 50)}%;background:${c}"></i><u style="left:${C.clamp(v, 4, 96)}%"></u>`}</div><b style="color:${c || '#888'}">${v == null ? 'zu wenig Daten' : lab(v)}</b></div>`; }).join('') : empty('Braucht mindestens 5 analysierte Partien.')}<p class="mut small">Vergleich mit deinen Gegnern aus ${A.length} analysierten Partien.</p></section>`;
}
/* „Weiter“: bis zum nächsten Schlüsselmoment, aber höchstens etwa drei Züge je Seite. Die Züge dazwischen werden auf dem Brett vorgespielt. */
const hop = () => { const e = RP.mv.length, k = D(S.game) ? keyAt(1) ?? e : S.ply + 1; return k - S.ply <= 8 ? k : S.ply + 6; };
/* Die Züge laufen auf einer eigenen Ebene über dem Brett. Der ganze Ablauf wird vorab geplant, zwischen den Zügen muss die Seite nichts mehr tun. */
const STEP = 240, GLIDE = 340, LAND = 250, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let film = null, still = 0;
function cut() { if (!film) return; film.t.forEach(clearTimeout); film.el.remove(); film = null; still = performance.now() + 400; document.body.classList.remove('roll'); }
function roll(a, z, end) {
  cut(); const bd = $('bd'), q = bd.getBoundingClientRect(), w = q.width / 8, el = document.createElement('div'), F = film = { el, t: [], t0: performance.now() }, cls = D(S.game) && D(S.game).cls, back = z < a, n = Math.abs(z - a);
  const pos = k => { const f = k.charCodeAt(0) - 97, r = k[1] - 1; return `translate3d(${(S.flip ? 7 - f : f) * w}px,${(S.flip ? r : 7 - r) * w}px,0)`; }, rook = m => { if (!/^O-O/.test(m.san)) return []; const r = m.to[1]; return /^O-O-O/.test(m.san) ? [['a' + r, 'd' + r]] : [['h' + r, 'f' + r]]; }, col = k => cls && cls[k] ? Art.COL[cls[k]] : '#fbb91f';
  const put = (k, html, css = '') => { const e = document.createElement('div'); e.style.cssText = `width:${w}px;height:${w}px;transform:${pos(k)};${css}`; e.innerHTML = html; el.append(e); return e; }, at = {}, hide = new Set(), fen = RP.fens[back ? z : a], ch = new ChessLib.Chess(fen), pc = (k, c, css) => put(k, `<svg viewBox="0 0 45 45">${PIECES[c]}</svg>`, css), vis = (e, o, ms) => e.animate([{ opacity: o }, { opacity: o }], { delay: ms, duration: 1, fill: 'forwards' });
  el.className = 'fly'; el.style.cssText = `left:${q.left + scrollX}px;top:${q.top + scrollY}px;width:${q.width}px;height:${q.height}px`; document.body.classList.add('roll');
  const glide = (e, x, y, ms) => { e.style.zIndex = 2; return e.animate([{ transform: pos(x) }, { transform: pos(y) }], { delay: ms, duration: GLIDE, easing: 'cubic-bezier(.42,.05,.5,.97)', fill: 'forwards' }); }, take = k => { if (!at[k]) { const c = ch.get(k); at[k] = pc(k, c.color + c.type.toUpperCase()); hide.add(k); } return at[k]; }, tap = ms => F.t.push(setTimeout(tick, ms)); let last, hl = {};
  if (back) { const m = RP.mv[z]; for (const [x, y] of [[m.from, m.to], ...rook(m)]) { last = glide(take(x), y, x, 0); take(x).style.transform = pos(y); } if (z) hl = { [RP.mv[z - 1].from]: col(z - 1), [RP.mv[z - 1].to]: col(z - 1) }; tap(LAND); }
  else for (let k = 0; k < n; k++) {
    const m = RP.mv[a + k], ms = k * STEP, c = col(a + k), x = m.captured ? /e/.test(m.flags || '') ? m.to[0] + m.from[1] : m.to : '';
    if (n === 1) hl = { [m.from]: c, [m.to]: c }; else for (const s of [m.from, m.to]) { const h = put(s, '', `background:${c};opacity:0`); vis(h, .62, ms); if (k < n - 1) vis(h, 0, ms + STEP); }
    if (x) { vis(take(x), 0, ms + LAND); delete at[x]; }
    for (const [f, t] of [[m.from, m.to], ...rook(m)]) { const e = take(f); last = glide(e, f, t, ms); delete at[f]; at[t] = e; }
    if (m.promotion) { vis(at[m.to], 0, ms + GLIDE); const e = at[m.to] = pc(m.to, m.color + m.promotion.toUpperCase(), 'opacity:0'); vis(e, 1, ms + GLIDE); }
    tap(ms + LAND);
  }
  el.insertAdjacentHTML('afterbegin', `<svg class="bg" viewBox="0 0 360 360">${Art.board(fen, { flip: S.flip, theme: theme(), hl, hide: [...hide] })}</svg>`); document.body.append(el);
  last.onfinish = () => { if (film === F) end(); };
}
/* „Weiter“: Blase, Leiste und Balken stehen sofort am Ziel, der Text kommt nach dem letzten Zug */
function playTo(to) {
  const from = S.ply; if (calm() || !$('bd').animate) return goPly(to); if (to - from < 2) return stepTo(to);
  const R = S.run = { from, to }; S.best = S.long = false; S.ply = to; document.body.classList.add('roll'); render(); R.on = true;
  roll(from, to, () => { S.run = null; render(); cut(); });
}
/* Ein einzelner Zug vor oder zurück: alles ist sofort da, nur die Figur gleitet */
function stepTo(to) {
  const from = S.ply, go = S.tab === 'analysis' && !S.v && !S.best && $('bd') && $('bd').animate && !calm(); goPly(to);
  if (go && Math.abs(S.ply - from) === 1) roll(from, S.ply, cut);
}
/* Beendet das Vorspielen beim zuletzt gezeigten Zug */
function halt() { const R = S.run; if (R) { S.run = null; S.ply = Math.min(R.to, R.from + 1 + Math.floor((performance.now() - film.t0) / STEP)); } cut(); }
function goPly(i) { halt(); S.v = null; S.ply = C.clamp(i, 0, RP.mv.length); S.best = S.long = false; const same = S.tab === 'analysis'; S.tab = 'analysis'; render(); if (!same) scrollTo(0, 0); }

/* ---------- Eigene Züge ausprobieren ----------
   S.v: st = Stellungen der Variante (fen, uci, san, color; e und p aus Sicht der Seite am Zug), k = gezeigte Stellung. Beide Seiten zieht der Nutzer, ein Pfeil zeigt immer den besten Zug (grün: eigener, rot: Gegner) */
const meC = () => M(S.game).w ? 'w' : 'b', turn = n => n.fen.split(' ')[1], vChance = n => { const w = C.wp(n.e); return Math.round(C.chance(turn(n) === meC() ? w : 1 - w) * 100); };
function vStart(s) {
  const i = S.ply, a = S.an.get(S.game.id), root = k => ({ fen: RP.fens[k], ply: k, prev: RP.mv[k - 1], lp: a && k ? a.d.loss[k - 1] : 0, e: a ? a.raw.e[k] : null, s: a ? a.raw.s[k] : null, p: a ? a.raw.p[k] || '' : '' }); let n = root(i), q = s;
  if (S.best && a) { const ln = Why.line(a.d, a.raw, RP, i - 1, meC()), x = ln[C.clamp(S.bk || 0, 0, ln.length - 1)]; if (x) n = { fen: x.fen, e: null, p: '' }; }
  let p = new ChessLib.Chess(n.fen).get(s); if (!p) return;
  /* Figur der Seite, die gerade gezogen hat: diesen Zug zurücknehmen und anders spielen */
  if (p.color !== turn(n)) { const m = RP.mv[i - 1]; if (S.best || !m || m.color !== p.color) return; n = root(i - 1); if (s === m.to) q = m.from; p = new ChessLib.Chess(n.fen).get(q); if (!p || p.color !== turn(n)) return; }
  S.v = { st: [n], k: 0, sel: q }; S.best = S.long = false; render(); vThink(S.v);
}
function vTap(s) {
  const V = S.v; if (!V) return vStart(s); const n = V.st[V.k], c = new ChessLib.Chess(n.fen); if (n.over) return;
  const p = c.get(s);
  if (p && p.color === c.turn()) V.sel = V.sel === s ? null : s;
  else if (V.sel) { const L = c.moves({ square: V.sel, verbose: true }).filter(m => m.to === s), m = L.find(x => !x.promotion || x.promotion === 'q'); V.sel = null; if (m) return vPlay(V, m.lan); }
  if (!V.sel && V.st.length === 1) S.v = null; render();
}
function vPlay(V, uci) {
  const c = new ChessLib.Chess(V.st[V.k].fen), m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const from = V.st[V.k], same = from.ply != null && RP.mv[from.ply] && RP.mv[from.ply].lan === m.lan, n = { fen: c.fen(), uci: m.lan, san: m.san, color: m.color, m, e: null, p: '', over: c.isCheckmate() ? 'matt' : c.isDraw() ? 'remis' : '' }, a = S.an.get(S.game.id);
  if (same) { n.ply = from.ply + 1; if (a && a.raw.e[n.ply] != null) { n.e = a.raw.e[n.ply]; n.s = a.raw.s[n.ply]; n.p = a.raw.p[n.ply] || ''; } } /* derselbe Zug wie in der Partie: gleiche Bewertung */
  V.st = V.st.slice(0, V.k + 1).concat(n); V.k++; V.sel = null; render(); vThink(V);
}
const vEval = n => n.e != null ? null : n.over ? (n.e = n.over === 'matt' ? -100000 : 0) : n.job = n.job || getPool().then(p => evalPos(p[0], n.fen, 150000)).then(b => { n.e = b[0][0]; n.s = b[1] && b[1][0]; n.p = b[0][1].split(' ').slice(0, 8).join(' '); }).finally(() => { n.job = null; });
async function vThink(V) {
  const n = V.st[V.k]; try { V.err = ''; if (V.k) await vEval(V.st[V.k - 1]); await vEval(n); } catch (e) { V.err = 'Stockfish antwortet gerade nicht. Tippe auf „Zug zurück“ und versuche es noch einmal.'; }
  if (S.v === V && S.view === 'game') render();
}
function vBack(V) { V.k = Math.max(0, V.k - 1); V.st.length = V.k + 1; V.sel = null; V.err = ''; }
/* Urteil über einen selbst gespielten Zug: dieselben Regeln wie in der Partie */
function vGrade(n, b) {
  if (n.e == null || b.e == null) return null; if (n.cl) return n.cl;
  const r = C.classify({ m: n.m, f0: b.fen, f1: n.fen, e: b.e, s: b.s, p: b.p, e1: n.e, s1: n.s, p1: n.p, legal: new ChessLib.Chess(b.fen).moves().length, prev: b.m || b.prev, lp: b.lp || 0, last: !!n.over });
  n.lp = r.L; return n.cl = r.c;
}
function vView() {
  const V = S.v, me = meC(), n = V.st[V.k], b = V.st[V.k - 1], c = V.k ? vGrade(n, b) : null, de = q => C.deSan(q), side = k => [k, k === me ? 'me' : 'op'], opp = turn(n) !== me && !n.over, bestOf = q => q.p ? de(C.pvSan(q.fen, q.p, 1)[0] || '') : '', nx = n.over ? '' : bestOf(n);
  const o = { flip: S.flip, theme: theme(), hl: {}, arrows: [] }, who = {}; let h, t;
  const hint = nx ? ` ${opp ? 'Bester Zug für den Gegner' : 'Dein bester Zug'}: ${nx}.` : n.over || V.err ? '' : ' Ich suche den besten Zug …'; if (nx) who[nx] = side(turn(n));
  if (!V.k) { h = '<h3>Eigene Züge spielen</h3>'; t = (V.sel ? 'Tippe auf ein markiertes Feld.' : 'Tippe eine Figur an und dann ihr Zielfeld.') + hint; }
  else {
    const bs = C.BAD.includes(c) ? bestOf(b) : '', mine = n.color === me, p0 = c && vChance(b), p1_ = c && vChance(n); who[de(n.san)] = side(n.color); if (bs) who[bs] = side(n.color);
    h = `<div class="mvh">${c ? Art.seal(c) : ''}<b class="mono">${esc(de(n.san))}</b><span>${c ? C.CLS[c][0] : ''}</span>${n.e == null ? '' : `<em class="mono">${n.over === 'matt' ? 'Matt' : evStr(turn(n) === 'w' ? n.e : -n.e)}</em>`}</div>`;
    t = V.err || (!c ? 'Ich prüfe den Zug …' : `${p0 === p1_ ? `Deine Gewinnchance bleibt bei ${p1_} %.` : ['best', 'great', 'brilliant', 'book', 'forced'].includes(c) ? `Deine Gewinnchance: ${p1_} %.` : `Deine Gewinnchance: ${p0} → ${p1_} %.`}${bs ? ` Besser war ${bs}.` : ''}${hint}`);
    if (n.over) t += n.over === 'remis' ? ' Remis.' : mine ? ' Schachmatt, du gewinnst!' : ' Schachmatt, dein Gegner gewinnt.';
    o.hl[n.uci.slice(0, 2)] = o.hl[n.uci.slice(2, 4)] = c ? Art.COL[c] : '#fbb91f'; if (c) o.badge = [n.uci.slice(2, 4), c];
  }
  if (V.k && innerWidth < 380) t = t.replace(/Deine Gewinnchance/g, 'Gewinnchance').replace('Bester Zug für den Gegner', 'Gegner am besten');
  if (V.sel) { o.hl[V.sel] = '#fbb91f'; o.dots = new ChessLib.Chess(n.fen).moves({ square: V.sel, verbose: true }).map(m => m.to); }
  if (nx) o.arrows.push([n.p.slice(0, 2), n.p.slice(2, 4), Viz.COL[opp ? 'op' : 'me']]);
  const y = n.e != null ? n : V.st.slice(0, V.k + 1).reverse().find(q => q.e != null) || n, w = y.e == null ? 50 : (turn(y) === 'w' ? C.wp(y.e) : 1 - C.wp(y.e)) * 100;
  return `${talk(`${h}<div class="tx"><p>${Viz.rich(t, who, [me, 'me'])}</p></div><div class="two"><button class="dark" id="b-vu" ${V.k ? '' : 'disabled'}>Zug zurück</button><button class="go" id="b-vt" ${nx ? '' : 'disabled'}>Bester Zug</button></div>`, '', 'fix')}<div class="evh"><i style="width:${w}%"></i><hr><b class="mono">${y.e == null ? '' : y.over === 'matt' ? 'Matt' : evStr(turn(y) === 'w' ? y.e : -y.e, 0)}</b></div>${boardSvg('bd', n.fen, o)}<div class="ctl"><button data-vs="-1" aria-label="Zug zurück" ${V.k ? '' : 'disabled'}>‹</button><div class="strip" id="mv">${V.st.slice(1).map((q, j) => `<button ${j + 1 === V.k ? `id="p${S.ply}" aria-current="true"` : ''} data-vk="${j + 1}">${esc(de(q.san))}${(g => g ? Art.seal(g) : '')(vGrade(q, V.st[j]))}</button>`).join('') || '<span class="mut small">Deine Züge</span>'}</div><button data-vs="1" aria-label="Zug vor" ${V.k < V.st.length - 1 ? '' : 'disabled'}>›</button><button class="go" id="b-vq">Zur Partie</button></div><button class="wide" id="b-flip">Brett drehen</button>`;
}

/* ---------- Training ---------- */
const solved = () => { try { return new Set(JSON.parse(ls.get('solved') || '[]')); } catch (e) { return new Set(); } };
const ERR = { err: () => 1, rush: () => 1, blu: (d, i, k) => d.cls[i] === 'blunder', conv: (d, i, k) => (k ? 100 - d.ww[i] : d.ww[i]) >= 80, end: (d, i) => d.ph[i] === 'e', opn: (d, i) => i < 24 };
function puzzles(kind, only) {
  const out = [];
  for (const g of only ? [only] : S.games.slice(0, 200)) {
    const a = S.an.get(g.id); if (!a) continue; const k = K(g);
    if (ERR[kind]) a.d.cls.forEach((c, i) => { if (i % 2 === k && ['mistake', 'miss', 'blunder'].includes(c) && a.raw.p[i] && ERR[kind](a.d, i, k)) out.push({ g, i, c }); });
    else a.d.tac.forEach(t => { if ((t.c === 'w') === (k === 0) && !t.found && (kind === 'mate') === !!t.mate) out.push({ g, i: t.i, t }); });
  }
  return out;
}
function startTrain(kind, only, goal) {
  const s = solved(), all = puzzles(kind, only), un = x => !s.has(x.g.id + '#' + x.i), fresh = goal ? [...all.filter(un), ...all.filter(x => !un(x))].slice(0, goal) : all.filter(x => only || un(x)); S.tr = { kind, only, goal, list: fresh, left: fresh.length, n: 0, ok: 0 }; loadPz(); S.view = 'train'; render(); scrollTo(0, 0);
}
function loadPz() { const T = S.tr, x = T.list[T.n]; T.state = 'play'; T.sel = null; T.hint = 0; T.msg = ''; T.fail = false; if (!x) return; T.x = x; T.fen = C.replay(x.g).fens[x.i]; T.pv = S.an.get(x.g.id).raw.p[x.i]; T.chess = new ChessLib.Chess(T.fen); T.last = null; T.cnt = false; clearInterval(S.rt); if (T.kind === 'rush') { T.end = Date.now() + 20000; S.rt = setInterval(() => { if (S.tr !== T || T.x !== x || T.state === 'done') return clearInterval(S.rt); const l = Math.ceil((T.end - Date.now()) / 1000); if ($('rt')) $('rt').textContent = Math.max(0, l) + ' s'; if (l <= 0) { clearInterval(S.rt); T.fail = true; T.msg = 'Die 20 Sekunden sind um. Löse die Aufgabe trotzdem noch.'; if (S.view === 'train') render(); } }, 250); } }
function trainView() {
  const T = S.tr; if (T && T.state === 'done' && !T.cnt) { T.cnt = true; if (!T.gave) tick(T.kind); }
  if (!T) {
    const k = [['err', 'Aus Fehlern lernen', 'Finde den besseren Zug an der Stelle, an der du danebenlagst.', I.target], ['tac', 'Verpasste Taktiken', 'Gabeln, Fesselungen und hängendes Material aus deinen Partien.', I.puzzle], ['mate', 'Verpasste Matts', 'Hier hattest du ein Matt in höchstens sechs Zügen.', I.mate]], s = solved();
    const od = opDue().length; return `<h1>Training</h1>${talk('<p>Die besten Aufgaben kommen aus deinen eigenen Partien.</p>')}<button class="mode" data-v="open">${I.book}<span><b>Eröffnungstrainer</b><small class="mut">Ideen, Züge und Pläne fürs Mittelspiel.${od ? ` ${od} zum Wiederholen.` : ''}</small></span><span class="pill mono">${od || Book.L.length}</span></button>${k.map(([a, t, x, ic]) => { const P = puzzles(a), n = P.filter(p => !s.has(p.g.id + '#' + p.i)).length; return `<button class="mode" data-tr="${a}" ${n ? '' : 'disabled'}>${ic}<span><b>${t}</b><small class="mut">${x}</small></span><span class="pill mono">${n}</span></button>`; }).join('')}<p class="mut small">Gelöste Aufgaben verschwinden aus der Zahl.</p>${s.size ? '<button id="b-reset">Gelöste zurücksetzen</button>' : ''}${anNote(list())}`;
  }
  const back = `<p><button id="b-tq">‹ Beenden</button></p>`, x = T.list[T.n]; if (!x) return `${back}${talk(`<h3>Fertig!</h3><p>${T.ok} von ${T.list.length} auf Anhieb gelöst.</p><button class="go wide" id="b-tq2">Zurück</button>`)}`;
  const w = T.fen.split(' ')[1] === 'w', best = C.deSan(C.pvSan(T.fen, T.pv, 1)[0] || ''), o = { flip: !w, theme: theme() };
  const why = T.state === 'done' ? Why.say(Why.idea(T.fen, T.pv.split(' ')[0], T.pv.split(' '), S.an.get(x.g.id).raw.e[x.i], null, S.an.get(x.g.id).raw.s[x.i]), 2) : '';
  if (T.state === 'done') { o.hl = { [T.last[0]]: '#5f9d2f', [T.last[1]]: '#5f9d2f' }; o.badge = [T.last[1], 'best']; const k = Viz.marks(why, T.fen, T.pv.split(' ')[0]); if (T.last[1] === T.pv.slice(2, 4)) Object.assign(o, { rings: k.rings, arrows: k.arrows, hl: Object.assign(k.hl, o.hl) }); }
  else { o.hl = {}; if (T.last) o.hl[T.last[0]] = o.hl[T.last[1]] = '#dd6650'; if (T.hint) o.hl[T.pv.slice(0, 2)] = '#fbb91f'; if (T.sel) { o.hl[T.sel] = '#fbb91f'; o.dots = T.chess.moves({ square: T.sel, verbose: true }).map(m => m.to); } }
  return `${back}${talk(`<h3>${T.state === 'done' ? (T.gave ? 'Lösung' : 'Richtig!') : T.state === 'check' ? 'Ich prüfe …' : (w ? 'Weiß' : 'Schwarz') + ' am Zug'}${T.kind === 'rush' && T.state !== 'done' ? ` <span class="mono" id="rt">${Math.max(0, Math.ceil((T.end - Date.now()) / 1000))} s</span>` : ''}</h3><div class="tx"><p>${Viz.rich(T.state === 'done' ? `${T.gave || T.msg ? T.msg || `Der beste Zug ist ${best}.` : `${best} ist der beste Zug.`} ${fit(why, room() - 30)}` : T.msg || `In der Partie kam ${C.deSan(x.g.san[x.i])}. Finde etwas Besseres.`, { [best]: [w ? 'w' : 'b', 'me'] }, [w ? 'w' : 'b', T.state === 'done' ? 'me' : 'op'])}</p></div>`, '', 'fix tr')}${boardSvg('tb', T.chess.fen(), o)}<div class="two">${T.state === 'done' ? `<button data-g="${esc(x.g.id)}" data-p="${x.i + 1}">Zur Partie</button><button class="go" id="b-tn">Weiter</button>` : `<button id="b-th">Tipp</button><button id="b-ts">Lösung</button>`}</div><p class="mut small mid mono">${T.goal ? 'Trainingsplan, Aufgabe' : 'Aufgabe'} ${T.n + 1} von ${T.list.length}, ${T.ok} gelöst</p>`;
}
async function trainMove(from, to) {
  const T = S.tr, legal = T.chess.moves({ square: from, verbose: true }).filter(m => m.to === to), mv = legal.find(m => m.lan === T.pv.split(' ')[0]) || legal.find(m => !m.promotion || m.promotion === 'q'); if (!mv) return false;
  T.chess.move(mv.san); T.sel = null; T.last = [from, to]; let good = mv.lan === T.pv.split(' ')[0];
  if (!good) {
    T.state = 'check'; render(); const raw = S.an.get(T.x.g.id).raw;
    try { let v; if (T.chess.isCheckmate()) v = 1; else if (T.chess.isDraw()) v = .5; else { const p = await getPool(), b = await evalPos(p[0], T.chess.fen(), 70000); v = 1 - C.wp(b[0][0]); } good = C.wp(raw.e[T.x.i]) - v <= .03 && (raw.e[T.x.i] < 90000 || v === 1); if (good) T.msg = `${C.deSan(mv.san)} ist genauso gut.`; } catch (e) { good = false; }
    if (S.tr !== T || T.state !== 'check') return true;
  }
  if (good) { T.state = 'done'; T.gave = false; if (!T.fail && !T.hint) T.ok++; const s = solved(); s.add(T.x.g.id + '#' + T.x.i); ls.set('solved', JSON.stringify([...s])); }
  else { T.state = 'play'; T.fail = true; T.msg = `${C.deSan(mv.san)} ist nicht gut genug. Versuch es noch einmal.`; if (S.view === 'train') render(); setTimeout(() => { if (S.tr === T && T.state === 'play' && T.last) { T.chess = new ChessLib.Chess(T.fen); T.last = null; if (S.view === 'train') render(); } }, 700); return true; }
  if (S.view === 'train') render(); return true;
}

/* ---------- Eröffnungstrainer ---------- */
const opGet = () => { try { return JSON.parse(ls.get('op') || '{}'); } catch (e) { return {}; } };
const opDue = () => Object.entries(opGet()).filter(([k, v]) => v.t <= Date.now() && Book.byId(k)).map(x => x[0]);
const deName = n => { const i = n.indexOf(':'); return i < 0 ? C.famDe(n) : C.famDe(n.slice(0, i)) + n.slice(i); };
const vsWhat = o => o.side === 'w' ? 'Für Weiß' : o.lines[0].san[0] === 'e4' ? 'Gegen 1. e4' : 'Gegen 1. d4';
const known = (o, P) => o.lines.filter(l => P[l.id] && P[l.id].b).length;
const lesRow = (o, P) => { const k = known(o, P), f = o.endFen = o.endFen || Book.replay(o.lines[0].san).fens.pop(); return `<button class="les1" data-ol="${o.id}"><svg class="board" viewBox="0 0 360 360" aria-hidden="true">${Art.board(f, { mini: 1, flip: o.side === 'b', theme: theme() })}</svg><span><strong>${esc(o.name)}</strong><small>${vsWhat(o)}, ${esc(o.style.toLowerCase())}</small><small class="${k ? 'up' : ''}">${k ? `${k} von ${o.lines.length} Varianten gekonnt` : o.lines.length === 1 ? '1 Variante' : o.lines.length + ' Varianten'}</small></span></button>`; };
const libRow = (v, P) => `<button class="vrow" data-ov="${esc(v.id)}"><span>${esc(deName(v.name))}<small class="mono">${esc(v.san.slice(0, 10).map(C.deSan).join(' '))}${v.san.length > 10 ? ' …' : ''}</small></span><em class="${P[v.id] && P[v.id].b ? 'up' : ''}">${P[v.id] && P[v.id].b ? 'gekonnt' : Math.ceil(v.san.length / 2) + (v.san.length > 2 ? ' Züge' : ' Zug')}</em></button>`;
function opList() {
  const F = S.of, P = opGet(), q = F.q.trim().toLowerCase(), W = q.split(/\s+/).filter(Boolean), hit = t => W.every(w => t.includes(w));
  const A = F.fam ? [] : Book.L.filter(o => (!F.side || (F.side === 'w' ? o.side === 'w' : o.side === 'b' && o.lines[0].san[0] === F.side)) && (!F.sh || (F.sh === '1' ? o.sharp < 3 : F.sh === '3' ? o.sharp === 3 : o.sharp > 3)) && (!q || hit((o.name + ' ' + o.fams.join(' ') + ' ' + o.style + ' ' + o.lines.map(l => l.name).join(' ')).toLowerCase())));
  const V = q || F.fam ? Book.LIB.filter(v => (!F.fam || (v.les && v.les.id === F.fam)) && (!q || hit((v.name + ' ' + deName(v.name)).toLowerCase()))) : [], n = F.n;
  return `${A.slice(0, n).map(o => lesRow(o, P)).join('')}${V.length ? `<section class="card"><h3>${V.length === 1 ? '1 Variante' : V.length + ' Varianten'} in der Sammlung</h3>${V.slice(0, n).map(v => libRow(v, P)).join('')}</section>` : ''}${!A.length && !V.length ? empty('Nichts gefunden. Die Variantennamen sind englisch, zum Beispiel „Fried Liver“.') : ''}${A.length > n || V.length > n ? '<button class="wide" id="b-omore">Mehr anzeigen</button>' : ''}`;
}
function myOpenings() {
  const m = new Map(); for (const g of list()) { const o = Book.pick(C.opening(g).name); if (!o) continue; const w = M(g).w, k = o.id + (w ? 'w' : 'b'), e = m.get(k) || { o, w, n: 0, s: 0 }; e.n++; e.s += M(g).score; m.set(k, e); }
  return [...m.values()].sort((a, b) => b.n - a.n).slice(0, 5);
}
function openView() {
  const O = S.op; if (O) return O.tab === 'drill' ? opDrill(O) : opLesson(O);
  const F = S.of, due = opDue().length, my = F.q || F.fam ? [] : myOpenings(), fam = F.fam && Book.L.find(o => o.id === F.fam);
  if (fam) return `<div class="ohd"><button data-ol="${fam.id}" aria-label="Zurück zur Lektion">‹</button><div><h2>${esc(fam.name)}</h2><small>Alle Varianten der Familie</small></div></div><input id="oq" type="search" placeholder="Variante suchen" aria-label="Variante suchen" value="${esc(F.q)}"><br><br><div id="ol">${opList()}</div>`;
  return `<div class="ohd"><button data-v="train" aria-label="Zurück zum Training">‹</button><h1 style="margin:0">Eröffnungen</h1></div>${talk('<p>Verstehe zuerst die Idee, dann bleiben die Züge von allein hängen.</p>')}${due ? `<button class="go wide" id="b-odue">${due === 1 ? '1 Variante' : due + ' Varianten'} wiederholen</button>` : ''}
  ${my.length ? `<section class="card"><h3>${S.demo ? 'Aus den Beispielpartien' : 'Das spielst du'}</h3>${my.map(e => `<button class="vrow" data-ol="${e.o.id}" data-oc="${e.w ? 'w' : 'b'}"><span>${esc(e.o.name)}<small>Mit ${e.w ? 'Weiß' : 'Schwarz'}, ${e.n === 1 ? '1 Partie' : e.n + ' Partien'}, ${pct(e.s / e.n)} Punkte</small></span><em>Lernen ›</em></button>`).join('')}</section>` : ''}
  <input id="oq" type="search" placeholder="Eröffnung oder Variante suchen" aria-label="Eröffnung suchen" value="${esc(F.q)}"><br><br><div class="filters">${sel('o-side', 'Seite', [['', 'Alle Seiten'], ['w', 'Für Weiß'], ['e4', 'Gegen 1. e4'], ['d4', 'Gegen 1. d4']], F.side)}${sel('o-sh', 'Stil', [['', 'Jeder Stil'], ['1', 'Ruhig, solide'], ['3', 'Ausgewogen'], ['5', 'Scharf']], F.sh)}</div><div id="ol">${opList()}</div><p class="mut small">${Book.L.length} ausführliche Lektionen. Über die Suche findest du dazu ${Book.LIB.length.toLocaleString('de-DE')} benannte Varianten.</p>`;
}
function openLesson(id, me, line) { const o = Book.L.find(x => x.id === id); S.op = { les: o, line: line || o.lines[0], me: me || o.side, tab: 'idea', ply: 0, plan: 0, flip: (me || o.side) === 'b' }; opLoad(); S.of.fam = ''; S.view = 'open'; render(); scrollTo(0, 0); }
function opLoad() { const O = S.op; O.rp = Book.replay(O.line.san); O.ply = 0; O.dr = null; }
const opHead = O => `<div class="ohd"><button id="b-oq" aria-label="Zurück zur Liste">‹</button><div><h2>${esc(O.lib ? deName(O.line.name) : O.les.name)}</h2><small>${O.lib ? (O.les ? `Aus der Familie ${esc(O.les.name)}` : 'Aus der Variantensammlung') : `${vsWhat(O.les)}, ${esc(O.les.style.toLowerCase())}`}</small></div></div>`;
const opTabs = O => `<div class="seg4">${[['idea', 'Idee'], ['moves', 'Züge'], ['mid', 'Mittelspiel'], ['drill', 'Üben']].map(([k, t]) => `<button data-ot="${k}" aria-pressed="${O.tab === k}" ${O.les || k === 'moves' || k === 'drill' ? '' : 'disabled'}>${t}</button>`).join('')}</div>`;
const meter = (t, n) => `<div class="met"><span>${t}</span><i role="img" aria-label="${n} von 5">${[1, 2, 3, 4, 5].map(i => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</i></div>`;
const linePick = O => O.lib ? '' : `<label class="small mut">Variante ${sel('o-line', 'Variante', O.les.lines.map(l => [l.id, l.name]), O.line.id)}</label>`;
function opLesson(O) {
  const o = O.les, top = opHead(O) + opTabs(O);
  if (O.tab === 'idea') {
    const P = opGet(), all = Book.LIB.filter(v => v.les === o).length;
    return `${top}${talk(`<h3>Die Idee</h3><p>${esc(o.idea)}</p><button class="go wide" data-ot="moves">Züge lernen</button>`)}${O.lib ? '<p class="mut small">Diese Lektion erklärt die ganze Familie. In deiner Variante können Einzelheiten anders sein.</p>' : ''}${boardSvg('bd', Book.replay(o.lines[0].san).fens.pop(), { flip: O.flip, theme: theme() })}<br><section class="card"><h3>Spielstil</h3><p>${esc(o.how)}</p>${meter('Schärfe', o.sharp)}${meter('Theorie', o.theory)}</section><section class="card"><h3>Typischer Fehler</h3><p>${esc(o.trap)}</p></section><section class="card"><h3>Varianten</h3>${o.lines.map(l => `<button class="vrow" data-oln="${esc(l.id)}"><span>${esc(l.name)}<small class="mono">${esc(l.san.slice(0, 8).map(C.deSan).join(' '))} …</small></span><em class="${P[l.id] && P[l.id].b ? 'up' : ''}">${P[l.id] && P[l.id].b ? 'gekonnt' : 'neu'}</em></button>`).join('')}${all ? `<br><button class="wide" data-ofam="${o.id}">Alle ${all} Varianten der Familie</button>` : ''}</section>`;
  }
  if (O.tab === 'mid') {
    const PL = [...o.plans].sort((a, b) => (b.side === O.me) - (a.side === O.me)), p = PL[O.plan], own = p.side === O.me, f = Book.replay(o.lines[0].san).fens.pop();
    return `${top}${talk(`<div class="mvh"><b>${own ? 'Dein Plan' : 'Plan des Gegners'}</b><em class="mono">${O.plan + 1}/${PL.length}</em></div><div class="tx"><p>${esc(p.text)}</p></div>`, '', 'fix op')}${boardSvg('bd', f, { flip: O.flip, theme: theme(), arrows: p.arrows.map(a => [...a, own ? '#5f9d2f' : '#dd6650']) })}<div class="two"><button data-opl="-1" ${O.plan ? '' : 'disabled'}>Zurück</button>${O.plan < PL.length - 1 ? '<button class="go" data-opl="1">Nächster Plan</button>' : '<button class="go" data-ot="drill">Jetzt üben</button>'}</div><p class="mut small">Stellung nach „${esc(o.lines[0].name)}“. Die Pfeile zeigen das Ziel über mehrere Züge. Prüfe vor jedem Schritt, was dein Gegner droht.</p>`;
  }
  const i = O.ply, m = O.rp.mv[i - 1], N = O.rp.mv.length;
  const b = i ? `<div class="mvh">${Art.seal('book')}<b class="mono">${esc((i % 2 ? (i + 1) / 2 + '. ' : i / 2 + '. … ') + C.deSan(m.san))}</b><em class="mono">${i}/${N}</em></div><div class="tx"><p>${esc(Book.note(O.rp.fens, O.rp.mv, i - 1))}</p></div>` : `<h3>${esc(O.lib ? 'Los geht’s' : O.line.name)}</h3><div class="tx"><p>Jeder Zug wird kurz erklärt. Tippe auf „Weiter“ und versuche, den nächsten Zug vorherzusagen.</p></div>`;
  return `${top}${talk(b, '', 'fix op')}${boardSvg('bd', O.rp.fens[i], { flip: O.flip, theme: theme(), hl: m ? { [m.from]: '#fbb91f', [m.to]: '#fbb91f' } : {} })}<div class="ctl"><button data-os="-1" aria-label="Zug zurück" ${i ? '' : 'disabled'}>‹</button><div class="strip" id="mv">${O.rp.mv.map((x, j) => `<button id="p${j + 1}" data-op="${j + 1}" ${j + 1 === i ? 'aria-current="true"' : ''}>${esc(C.deSan(x.san))}</button>`).join('')}</div><button data-os="1" aria-label="Zug vor" ${i < N ? '' : 'disabled'}>›</button><button class="go" id="b-on">${i < N ? 'Weiter' : o ? 'Zum Plan' : 'Üben'}</button></div><div class="two"><button id="b-of">Brett drehen</button><button data-ot="drill">Selbst üben</button></div>${linePick(O)}`;
}
function drStart() { const O = S.op, d = O.dr = { ply: 0, err: 0, help: 0, sel: null, msg: '', bad: null, hint: false, done: false, c: new ChessLib.Chess() }; O.flip = O.me === 'b'; O.tab = 'drill'; drAuto(d); }
const drMine = (O, d) => (d.ply % 2 === 0) === (O.me === 'w');
function drPlay(O, d) { const m = d.c.move(O.line.san[d.ply]); d.last = [m.from, m.to]; d.ply++; d.sel = d.bad = null; d.hint = false; if (d.ply >= O.line.san.length) { d.done = true; if (!d.saved) { d.saved = true; const P = opGet(); P[O.line.id] = Book.next(P[O.line.id], !d.err && !d.help, Date.now()); ls.set('op', JSON.stringify(P)); tick('drill'); } } }
function drAuto(d) { const O = S.op; if (!d.done && !drMine(O, d)) setTimeout(() => { if (S.op !== O || O.dr !== d || d.done || drMine(O, d)) return; drPlay(O, d); if (S.view === 'open' && O.tab === 'drill') render(); }, d.ply ? 650 : 350); }
function opDrill(O) {
  const d = O.dr, N = O.line.san.length, my = drMine(O, d), i = d.ply, w = d.c.turn() === 'w', o = { flip: O.flip, theme: theme(), hl: {} };
  if (d.bad) o.hl[d.bad[0]] = o.hl[d.bad[1]] = '#dd6650'; else if (d.last) o.hl[d.last[0]] = o.hl[d.last[1]] = '#fbb91f';
  if (d.hint && my) o.hl[O.rp.mv[i].from] = '#5f9d2f'; if (d.sel) { o.hl[d.sel] = '#fbb91f'; o.dots = d.c.moves({ square: d.sel, verbose: true }).map(m => m.to); }
  const lastTxt = i ? `${C.deSan(O.rp.mv[i - 1].san)}: ${Book.note(O.rp.fens, O.rp.mv, i - 1)}` : '', q = O.queue && O.queue.length;
  const plan = O.les && !O.lib && O.les.plans.find(p => p.side === O.me), clean = !d.err && !d.help;
  const b = d.done ? `<h3>${clean ? 'Fehlerfrei!' : 'Geschafft'}</h3><div class="tx"><p>${clean ? 'Ich frage dich später wieder ab.' : `${d.err === 1 ? '1 Fehler' : d.err + ' Fehler'}, ${d.help} mal Hilfe. Morgen üben wir das noch einmal.`}${plan ? ' So geht es weiter: ' + esc(plan.text) : ''}</p></div>` : `<div class="mvh"><b>${my ? 'Dein Zug' : 'Gegner zieht …'}</b><em class="mono">${i}/${N}</em></div><div class="tx"><p>${esc(d.msg || lastTxt || (my ? 'Du beginnst. Welcher Zug gehört hierher?' : 'Warte auf den ersten Zug.'))}</p></div>`;
  const nx = O.lib ? null : O.les.lines[O.les.lines.indexOf(O.line) + 1];
  return `${opHead(O)}${opTabs(O)}${talk(b, '', 'fix op')}${boardSvg('ob', d.c.fen(), o)}<div class="two">${d.done ? `<button id="b-oa">Nochmal</button><button class="go" id="b-ox">${q ? 'Nächste Variante' : nx ? 'Nächste Variante' : O.les ? 'Mittelspiel' : 'Zur Liste'}</button>` : `<button id="b-oh" ${my ? '' : 'disabled'}>Tipp</button><button id="b-ol" ${my ? '' : 'disabled'}>Lösung</button>`}</div><div class="toggle"><button data-ome="w" aria-pressed="${O.me === 'w'}">Mit Weiß</button><button data-ome="b" aria-pressed="${O.me === 'b'}">Mit Schwarz</button></div>${linePick(O)}`;
}
function drMove(from, to) {
  const O = S.op, d = O.dr, L = d.c.moves({ square: from, verbose: true }).filter(m => m.to === to), want = O.rp.mv[d.ply]; if (!L.length) return false;
  if (want.from === from && want.to === to) { d.msg = ''; drPlay(O, d); render(); drAuto(d); return true; }
  const m = L.find(x => !x.promotion || x.promotion === 'q'), other = C.inBook([...O.line.san.slice(0, d.ply), m.san].map(Book.plain).join(' ')), de = C.deSan(m.san);
  d.sel = null; if (other) d.msg = `${de} gibt es auch in der Theorie. In dieser Variante suchen wir aber einen anderen Zug.`; else { d.err++; d.msg = `${de} gehört hier nicht hin. Denk an die Idee und versuche es noch einmal.`; }
  d.bad = [from, to]; render(); return true;
}
function opGo(id) { const l = Book.byId(id), q = S.op && S.op.queue; S.op = { les: l.les, line: l, lib: id.startsWith('v/'), me: l.les ? l.les.side : 'w', ply: 0, plan: 0, flip: !!l.les && l.les.side === 'b', queue: q, tab: 'moves' }; opLoad(); S.view = 'open'; }
function opTab(t) { const O = S.op, same = O.tab === t; if (t === 'drill') drStart(); else { O.tab = t; if (t === 'mid') O.plan = 0; O.flip = O.me === 'b'; } render(); if (!same) scrollTo(0, 0); }

/* ---------- Denken: Felder finden ---------- */
function brainView() {
  const B = S.brain, best = ls.get('coord') || 0;
  if (!B || B.over) return `<h1>Denken</h1>${talk(`<p>${B ? `Zeit um: ${B.ok} Felder richtig, ${B.bad} daneben.` : 'Wer die Felder blind kennt, rechnet schneller. Finde in 30 Sekunden so viele wie möglich.'}</p>`)}<div class="tiles"><div><small>Bestwert</small><b class="mono">${best}</b></div><div><small>Letzter Versuch</small><b class="mono">${B ? B.ok : '–'}</b></div></div><button class="go wide" data-br="w">Start mit Weiß</button><button class="wide" data-br="b">Start mit Schwarz</button>`;
  return `<div class="brh"><b class="mono" id="br-q">${B.q}</b><span class="mono" id="br-t">${Math.max(0, Math.ceil((B.end - Date.now()) / 1000))} s</span><span class="mono" id="br-s">${B.ok}</span></div>${boardSvg('cb', '8/8/8/8/8/8/8/8', { mini: 1, flip: B.flip, theme: theme() })}<button class="wide" id="b-bq">Abbrechen</button>`;
}
const rnd = o => { let s; do s = 'abcdefgh'[Math.random() * 8 | 0] + (1 + (Math.random() * 8 | 0)); while (s === o); return s; };
function startBrain(c) { clearInterval(S.bt); S.brain = { q: rnd(), ok: 0, bad: 0, flip: c === 'b', end: Date.now() + 30000 }; render(); scrollTo(0, 0); S.bt = setInterval(() => { const B = S.brain; if (!B || B.over) return clearInterval(S.bt); if (Date.now() >= B.end) { B.over = true; clearInterval(S.bt); if (B.ok > (ls.get('coord') || 0)) ls.set('coord', B.ok); if (S.view === 'brain') render(); } else if ($('br-t')) $('br-t').textContent = Math.ceil((B.end - Date.now()) / 1000) + ' s'; }, 200); }

/* ---------- Haptik ---------- */
/* iPhone: Safari kennt keine Vibration, wohl aber Haptik für echte Schalter. Darum liegt ein unsichtbarer Schalter
   über den Knöpfen, der beim Antippen klickt. Nicht auf Listen und Wischleisten, damit das Scrollen frei bleibt. */
const SWITCH = 'switch' in HTMLInputElement.prototype && matchMedia('(pointer:coarse)').matches, hapOn = () => ls.get('haptic') !== '0';
function decorate(el) {
  if (!SWITCH || !hapOn()) return;
  for (const b of el.querySelectorAll('button:not(:disabled)')) if (!b.querySelector('.hp') && !b.matches('.game,.minib,.vrow,.les1,.mode,.goalc') && !b.closest('.strip,.tabs,.grid,.heat')) {
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'hp'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); b.append(i);
  }
}
const buzz = () => { if (!SWITCH && hapOn() && navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} };

/* Leichtes Tippen, wenn eine Figur landet: auf dem iPhone über einen unsichtbaren Schalter, sonst über die Vibration */
let knob = null;
function tick() {
  if (!hapOn()) return; if (!SWITCH) return buzz();
  if (!knob) { knob = document.createElement('label'); knob.className = 'knob'; knob.setAttribute('aria-hidden', 'true'); knob.innerHTML = '<input type="checkbox" switch tabindex="-1">'; knob.addEventListener('click', e => e.stopPropagation()); document.body.append(knob); }
  knob.click();
}
/* Wischen ist kein Tippen: Bewegt sich der Finger oder rollt die Seite noch, wird der Knopf nicht ausgelöst */
let touch = null, rolled = 0, block = 0;
const lift = () => { if (touch && touch.hp) { const i = touch.hp; setTimeout(() => { i.disabled = false; }, 400); } if (touch && touch.moved) block = Date.now() + 400; touch = null; setTimeout(() => { if (!touch) document.body.classList.remove('scr'); }, 400); };
const moved = () => { if (!touch || touch.moved) return; touch.moved = true; document.body.classList.add('scr'); if (touch.hp) touch.hp.disabled = true; };
document.addEventListener('touchstart', e => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY, s: scrollY, moved: false, hp: e.target.matches && e.target.matches('.hp') ? e.target : null }; block = 0; if (e.touches.length > 1 || Date.now() - rolled < 70) moved(); else document.body.classList.remove('scr'); }, { passive: true, capture: true });
document.addEventListener('touchmove', e => { const t = e.touches[0]; if (touch && (Math.hypot(t.clientX - touch.x, t.clientY - touch.y) > 9 || Math.abs(scrollY - touch.s) > 3)) moved(); }, { passive: true, capture: true });
document.addEventListener('touchend', lift, { passive: true, capture: true }); document.addEventListener('touchcancel', () => { moved(); lift(); }, { passive: true, capture: true });
addEventListener('scroll', () => { if (Date.now() - drawn > 250) rolled = Date.now(); if (touch && Math.abs(scrollY - touch.s) > 3) moved(); }, { passive: true });
document.addEventListener('click', e => { if (touch && touch.moved || Date.now() < block) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
let drawn = 0;

/* ---------- Anzeige: nur Geändertes austauschen, damit nichts springt ---------- */
function morph(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => {
    const o = A[i];
    if (!o) a.append(n);
    else if (o.nodeName !== n.nodeName || (o.id || '') !== (n.id || '')) o.replaceWith(n);
    else if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; }
    else if (!o.isEqualNode(n)) {
      for (const t of [...o.attributes]) if (!n.hasAttribute(t.name)) o.removeAttribute(t.name);
      for (const t of n.attributes) if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value);
      if (o.matches('svg.ch,.tip,input,textarea')) return;
      if (o.nodeName === 'SELECT') { if (o.innerHTML !== n.innerHTML) o.innerHTML = n.innerHTML; o.value = n.value; }
      else if (o.nodeName === 'svg') o.replaceChildren(...n.childNodes);
      else morph(o, n);
    }
  });
  A.slice(B.length).forEach(x => x.remove());
}
let shown = '';
function paint(el, html, key_) { const t = document.createElement(el.nodeName); t.innerHTML = html; decorate(t); if (key_ === shown || el !== main) morph(el, t); else el.replaceChildren(...t.childNodes); }

/* ---------- Steuerung ---------- */
const NAV = [['home', 'Start', I.home], ['train', 'Training', I.train], ['coach', 'Coach', I.coach], ['games', 'Partien', I.games], ['brain', 'Denken', I.eye]], GNAV = [['report', 'Report', I.bars], ['analysis', 'Analyse', I.board], ['insights', 'Insights', I.bulb]];
function render() {
  if (S.run && S.run.on) return;
  drawn = Date.now();
  charts.length = 0; const g = S.view === 'game', tb = $('tabs'), tx = tb ? tb.scrollLeft : 0, kk = [S.view, g ? S.tab + S.game.id : '', S.view === 'coach' ? S.rep : '', S.tr ? 1 : 0, S.view === 'open' ? (S.op ? S.op.line.id + S.op.tab : 'list' + S.of.fam) : '', S.brain && !S.brain.over ? 1 : 0].join('|'); document.body.dataset.v = S.view;
  $('nav').className = g ? 'g' : ''; paint($('nav'), g ? GNAV.map(([k, t, ic]) => `<button data-gt="${k}" ${k === S.tab ? 'aria-current="page"' : ''}>${ic}${t}</button>`).join('') : NAV.map(([k, t, ic]) => `<button data-v="${k}" ${k === (S.view === 'open' ? 'train' : S.view) ? 'aria-current="page"' : ''}>${ic}${t}</button>`).join('')); const fresh = kk !== shown;
  paint(main, V[S.view](), kk); shown = kk; if (g && S.tab === 'report' && D(S.game)) charts.push(['c-ev', evalChart(S.game, D(S.game))]); drawAll(); strip();
  if (fresh && $('tabs')) $('tabs').scrollLeft = tx; const b = (g || S.view === 'open' && S.op) && $('p' + (g ? S.ply : S.op.ply)), m = $('mv'); if (b) m.scrollTo({ left: b.offsetLeft - (m.clientWidth - b.offsetWidth) / 2, behavior: fresh || S.run || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); else if (m) m.scrollLeft = 0;
}
function show(v) { if (v === 'settings' && S.view !== 'settings') { S.back = [S.view, scrollY]; } if (v === 'train' && S.view === 'train') S.tr = null; if (v === 'open') { S.op = null; Object.assign(S.of, { q: '', fam: '', n: 12 }); } S.view = v; S.page = 40; render(); scrollTo(0, 0); }
function setCount() { const f = $('i-cnt'); if (f) f.value = want(open4(list()).length); render(); }
async function share() {
  const L = list(), t = `${S.me} auf Chess.com: Rating ${L.map(g => M(g).elo).find(Boolean) || '–'}, Winrate ${pct(winr(L))} aus ${L.length} Partien, Accuracy ${dec(C.avg(L.map(g => accOf(g, K(g))).filter(x => x != null)))}.`, b = $('b-share');
  try { if (navigator.share) await navigator.share({ text: t }); else throw 0; } catch (e) { if (e && e.name === 'AbortError') return; try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch (x) { status(t); } }
}
const keep = fn => { fn(); render(); };
document.addEventListener('click', e => {
  /* Ein Tippen beim Vorspielen hält an; nochmal „Weiter“ springt gleich ans Ziel */
  if (S.run && e.target.closest('button,#bd')) { const to = S.run.to; halt(); if (e.target.closest('#b-next')) { buzz(); return goPly(to); } render(); }
  if (e.target.closest('button,#bd')) cut();
  const sv = e.target.closest('#tb,#cb,#ob,#bd'); if (sv) { buzz(); return tapBoard(sv, e); }
  if (e.target.closest('#long')) return keep(() => S.long = false);
  const b = e.target.closest('button'); if (!b || b.disabled) return; buzz(); if (e.target.matches('.hp') && b.form) return b.form.requestSubmit(); const x = b.dataset, T = S.tc;
  if (x.v) show(x.v); else if (x.gt) { S.v = null; S.tab = x.gt; S.best = S.long = false; render(); scrollTo(0, 0); } else if (x.g) open_(S.games.find(g => g.id === x.g), x.p ? +x.p : 0);
  else if (x.rep) { S.rep = x.rep; S.view = 'coach'; render(); scrollTo(0, 0); const a = document.querySelector('#tabs [aria-pressed=true]'); if (a) $('tabs').scrollLeft = a.offsetLeft - 60; }
  else if (x.mode) keep(() => S.mode = x.mode); else if (x.day) keep(() => S.day = +x.day);
  else if (x.ts) keep(() => Object.assign(T, { side: x.ts, i: 0, m: '', p: '', r: '' })); else if (x.tk) keep(() => Object.assign(T, { cat: x.tk, i: 0, m: '', p: '', r: '' })); else if (x.tp) keep(() => T.i = Math.max(0, T.i + 4 * x.tp));
  else if (x.cnt) { ls.set('count', x.cnt); setCount(); } else if (x.inc) { ls.set('count', want(open4(list()).length) + +x.inc); setCount(); }
  else if (x.gt2) startTrain(x.gt2, null, +x.n); else if (x.ol) openLesson(x.ol, x.oc); else if (x.ov) { opGo(x.ov); render(); scrollTo(0, 0); } else if (x.oln) { S.op.line = Book.byId(x.oln); opLoad(); opTab('moves'); } else if (x.ot) opTab(x.ot); else if (x.ofam) { S.op = null; Object.assign(S.of, { fam: x.ofam, q: '', n: 30 }); render(); scrollTo(0, 0); }
  else if (x.opl) keep(() => S.op.plan += +x.opl); else if (x.os) keep(() => S.op.ply += +x.os); else if (x.op) keep(() => S.op.ply = +x.op); else if (x.ome) keep(() => { S.op.me = x.ome; drStart(); })
  else if (x.th) keep(() => { S.th.o = S.th.o === +x.th ? -1 : +x.th; S.th.b = 0; })
  else if (x.tb) keep(() => { S.th.b = +x.tb; })
  else if (x.vs || x.vk) keep(() => { const V = S.v; V.k = x.vk ? +x.vk : C.clamp(V.k + +x.vs, 0, V.st.length - 1); V.sel = null; if (V.st[V.k].e == null) vThink(V); })
  else if (x.s) stepTo(S.ply + +x.s); else if (x.ply) { goPly(+x.ply); if (x.pb) { S.best = true; S.bk = 0; render(); } } else if (x.tr) startTrain(x.tr); else if (x.br) startBrain(x.br);
  else ({
    'b-vu': () => keep(() => vBack(S.v)), 'b-vq': () => keep(() => { S.v = null; }),
    'b-vt': () => { const V = S.v, n = V.st[V.k]; if (n.p && !n.over) vPlay(V, n.p.split(' ')[0]); },
    'b-flip': () => keep(() => S.flip = !S.flip), 'b-best': () => keep(() => { S.best = !S.best; S.bk = 0; S.long = false; }), 'b-ln': () => keep(() => { const n = Why.line(D(S.game), S.an.get(S.game.id).raw, RP, S.ply - 1, M(S.game).w ? 'w' : 'b').length; S.bk = ((S.bk || 0) + 1) % n; }), 'b-long': () => keep(() => S.long = !S.long), 'b-all': () => keep(() => S.all = !S.all),
    'b-next': () => S.ply < RP.mv.length ? playTo(hop()) : (S.tab = 'insights', render(), scrollTo(0, 0)),
    'b-key': () => { const k = keyAt(-1); if (k) goPly(k); },
    'b-back': () => { let y = S.y || 0; if (S.view === 'settings') [S.view, y] = S.back || ['home', 0]; else S.view = S.from; if (S.view === 'game' && !S.game) S.view = 'home'; render(); scrollTo(0, y); },
    'b-learn': () => startTrain('err', S.game), 'b-page': () => keep(() => S.page += 40), 'b-share': share, 'b-more': () => loadUser(S.me, (S.months || 6) * 3), 'b-paste': () => doImport([$('i-pgn').value]),
    'b-an': () => { const o = open4(list()); S.paused = false; enqueue(o.slice(0, want(o.length))); S.running || work(); keep(() => {}); },
    'b-stop': () => { S.q = []; S.total = S.done + (S.busy ? 1 : 0); S.paused = false; strip(); keep(() => {}); },
    'b-all': () => keep(() => { S.cls = ''; }),
    'b-upd': async () => { if (!S.demo) await loadUser(S.me, S.months || 6); },
    'b-pause': () => { S.paused = !S.paused; if (!S.paused) { S.t0 = Date.now() - 1; S.total -= S.done; S.done = 0; work(); } strip(); },
    'b-tq': () => { const o = S.tr.only, gl = S.tr.goal; S.tr = null; if (gl) toGoal(); else if (o) open_(o, 0); else render(); }, 'b-tq2': () => { const o = S.tr.only, gl = S.tr.goal; S.tr = null; if (gl) toGoal(); else if (o) open_(o, 0); else render(); }, 'b-tn': () => { S.tr.n++; loadPz(); render(); }, 'b-th': () => keep(() => { S.tr.hint = 1; }),
    'b-ts': () => { const T = S.tr, u = T.pv; T.chess = new ChessLib.Chess(T.fen); T.chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] === ' ' ? undefined : u[4] }); T.last = [u.slice(0, 2), u.slice(2, 4)]; T.state = 'done'; T.gave = true; T.msg = ''; render(); },
    'b-gs': () => startGoal(), 'b-gn': () => startGoal(true),
    'b-omore': () => keep(() => S.of.n += 30), 'b-odue': () => { const Q = opDue(); S.op = { queue: Q.slice(1) }; opGo(Q[0]); drStart(); render(); scrollTo(0, 0); },
    'b-oq': () => { S.op = null; render(); scrollTo(0, 0); }, 'b-of': () => keep(() => S.op.flip = !S.op.flip), 'b-on': () => S.op.ply < S.op.rp.mv.length ? keep(() => S.op.ply++) : opTab(S.op.les ? 'mid' : 'drill'),
    'b-oh': () => keep(() => { const d = S.op.dr; d.hint = true; d.help++; d.bad = null; }), 'b-ol': () => { const O = S.op, d = O.dr; d.help++; d.msg = ''; drPlay(O, d); render(); drAuto(d); }, 'b-oa': () => keep(drStart),
    'b-ox': () => { const O = S.op; if (O.queue && O.queue.length) { const id = O.queue.shift(); opGo(id); drStart(); render(); return; } const n = O.lib ? null : O.les.lines[O.les.lines.indexOf(O.line) + 1]; if (n) { O.line = n; opLoad(); drStart(); render(); } else if (O.les) opTab('mid'); else { S.op = null; render(); scrollTo(0, 0); } },
    'b-reset': () => { ls.set('solved', '[]'); render(); }, 'b-bq': () => { S.brain = null; render(); }
  }[b.id] || (() => {}))();
});
function tapBoard(sv, e) {
  const r = sv.getBoundingClientRect(), fl = sv.id === 'bd' ? S.flip : sv.id === 'cb' ? S.brain.flip : sv.id === 'ob' ? S.op.flip : S.tr.fen.split(' ')[1] === 'b', x = C.clamp((e.clientX - r.left) / r.width * 8 | 0, 0, 7), y = C.clamp((e.clientY - r.top) / r.height * 8 | 0, 0, 7), s = 'abcdefgh'[fl ? 7 - x : x] + (fl ? y + 1 : 8 - y);
  if (sv.id === 'bd') return vTap(s);
  if (sv.id === 'cb') { const B = S.brain, ok = s === B.q; ok ? B.ok++ : B.bad++; if (ok) B.q = rnd(B.q); $('br-q').textContent = B.q; $('br-s').textContent = B.ok; sv.innerHTML = Art.board('8/8/8/8/8/8/8/8', { mini: 1, flip: fl, theme: theme(), hl: { [s]: ok ? '#10b981' : '#e5484d' } }); return; }
  if (sv.id === 'ob') { const O = S.op, d = O.dr; if (d.done || !drMine(O, d)) return; const p = d.c.get(s); if (p && p.color === d.c.turn()) return keep(() => { d.sel = d.sel === s ? null : s; d.bad = null; }); if (d.sel && !drMove(d.sel, s)) keep(() => d.sel = null); return; }
  const T = S.tr; if (T.state !== 'play') return; if (T.last) { T.chess = new ChessLib.Chess(T.fen); T.last = null; }
  const p = T.chess.get(s), own = p && p.color === T.chess.turn(); if (own) { T.sel = T.sel === s ? null : s; keep(() => {}); } else if (T.sel) { const f = T.sel; trainMove(f, s).then(ok => { if (!ok) { T.sel = null; keep(() => {}); } }); }
}
async function doImport(ts) { const r = await importText(ts.join('\n\n'), S.demo ? (S.typed || ls.get('user') || '') : S.me); if (r && $('imp-msg')) $('imp-msg').textContent = r; }
document.addEventListener('change', async e => {
  const t = e.target, T = S.tc;
  if (t.id === 'o-side' || t.id === 'o-sh') return keep(() => { S.of[t.id === 'o-side' ? 'side' : 'sh'] = t.value; S.of.n = 12; });
  if (t.id === 'o-line') { S.op.line = Book.byId(t.value); opLoad(); if (S.op.tab === 'drill') drStart(); return render(); }
  if (t.id === 'i-cnt') return setCount(); if (t.id === 's-auto') return ls.set('auto', t.value);
  if (t.id === 's-cls') keep(() => { S.cls = t.value; T.i = 0; if (!list().length) S.days = 0; }); else if (t.id === 's-days') keep(() => { S.days = +t.value; T.i = 0; }); else if (t.id === 's-res') keep(() => S.res = t.value); else if (t.id === 's-lev') ls.set('level', t.value); else if (t.id === 's-th') ls.set('theme', t.value); else if (t.id === 's-hap') { ls.set('haptic', t.value); shown = ''; document.querySelectorAll('.hp').forEach(x => x.remove()); render(); }
  else if (/^t-[mpr]$/.test(t.id)) keep(() => { T[t.id[2]] = t.value; T.i = 0; });
  else if (t.id === 'i-file') { const tx = await Promise.all([...t.files].map(f => f.text())); const js = tx.map(x => { try { return JSON.parse(x).games || []; } catch (e) { return null; } }); if (js.every(Boolean) && js.length) doImport([JSON.stringify({ games: js.flat() })]); else doImport(tx); }
});
document.addEventListener('input', e => { if (e.target.id === 'oq') { S.of.q = e.target.value; S.of.n = S.of.fam ? 30 : 12; const d = $('ol'); d.innerHTML = opList(); decorate(d); return; } if (e.target.id === 'q') { S.find = e.target.value; const v = document.createElement('div'); v.innerHTML = V.games(); $('gl').innerHTML = v.querySelector('#gl').innerHTML; } else if (e.target.id === 'i-cnt') { const r = open4(list()).length, v = parseInt(e.target.value); if (v > 0) { ls.set('count', v); $('b-an').textContent = goTxt(want(r)); document.querySelectorAll('[data-cnt]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cnt === 'all' ? want(r) === r : +x.dataset.cnt === v)); $('an-t').textContent = `Neueste zuerst${dur(want(r)) ? ', ' + dur(want(r)) : ''}.`; } } else if (e.target.id === 'i-user') S.typed = e.target.value; });
document.addEventListener('keydown', e => { if (S.view === 'game' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (S.v) return; if (e.key === 'ArrowLeft') stepTo(S.ply - 1); if (e.key === 'ArrowRight') stepTo(S.ply + 1); } });
document.addEventListener('submit', e => { e.preventDefault(); const v = $('i-user').value; $('i-user').blur(); loadUser(v, 6); });

document.addEventListener('touchstart', () => {}, { passive: true }); /* damit iOS den gedrückten Zustand zeigt */
decorate($('strip'));
(async () => {
  const u = ls.get('user') || await get('me'), old = u ? await get('user:' + u.toLowerCase()) : null;
  if (old) { await setGames(old.name || u, Object.values(old.months).flat()); S.months = Math.max(6, Object.keys(old.months).filter(k => k !== 'import').length); }
  else { const gs = C.parseMany(DEMO.pgn); gs.forEach((g, i) => S.an.set(g.id, { raw: DEMO.raw[i], d: C.derive(g, DEMO.raw[i]) })); await setGames('Demo-Konto', gs, true); }
  ready(); render(); fresh(); if (old) { enqueue(list().slice(0, auto())); pull(); }
})();
}
