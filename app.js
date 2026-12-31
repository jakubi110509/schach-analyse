/* Oberfläche: Daten laden, Analyse-Warteschlange, Ansichten. Schachlogik: core.js, Zeichnungen: art.js */
{
const C = Core, I = Art.icon, $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => x == null ? '–' : Math.round(x * 100) + ' %', dec = (x, n = 1) => x == null ? '–' : x.toFixed(n).replace('.', ',');
const ls = { get(k) { try { return localStorage.getItem('sa.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('sa.' + k, v); } catch (e) {} } };
C.loadBook(OPENINGS);

/* ---------- Speicher ---------- */
const mem = new Map();
const dbp = new Promise(r => { try { const q = indexedDB.open('schach-analyse', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } });
const kv = async (mode, fn) => { const d = await dbp; if (!d) return null; return new Promise(r => { try { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => r(q && q.result); t.onerror = t.onabort = () => r(null); } catch (e) { r(null); } }); };
const put = (k, v) => { mem.set(k, v); return kv('readwrite', s => s.put(v, k)); };
const get = async k => mem.has(k) ? mem.get(k) : kv('readonly', s => s.get(k));


/* ---------- Zustand ---------- */
const S = { me: '', games: [], an: new Map(), demo: false, view: 'home', rep: 'over', cls: '', days: 90, page: 40, game: null, tab: 'report', ply: 0, flip: false, from: 'home', q: [], busy: null, paused: false, total: 0, done: 0, find: '', res: '', mode: 'est', all: false, long: false, best: false,
  tc: { side: 'found', cat: 't', m: '', p: '', r: '', i: 0 }, day: null, tr: null, brain: null };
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
  S.q = []; S.total = S.done = 0; S.game = null; S.tr = null; S.day = null; S.tc.i = 0;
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
async function loadUser(name, months) {
  name = name.trim().replace(/^@/, ''); if (!/^[\w-]{2,40}$/.test(name)) return status('Bitte gib einen gültigen Benutzernamen ein.');
  if (S.loading) return; S.loading = true;
  try {
    status('Suche ' + name + ' auf Chess.com …');
    const r = await fetch(API + name.toLowerCase() + '/games/archives');
    if (r.status === 404) return status('Diesen Benutzernamen gibt es auf Chess.com nicht.');
    if (!r.ok) throw Object.assign(new Error(), { http: r.status });
    const arch = (await r.json()).archives.slice(-months), old = (await get('user:' + name.toLowerCase())) || { months: {} };
    for (let i = 0; i < arch.length; i++) {
      status(`Lade Monat ${i + 1} von ${arch.length} …`);
      const k = arch[i].slice(-7), have = old.months[k];
      if (have && old.closed && old.closed[k]) continue;
      let x = await fetch(arch[i]).catch(() => null);
      if (!x || (!x.ok && x.status !== 429)) x = await fetch(arch[i] + '/pgn'); /* Ausweichweg: offizieller PGN-Download */
      if (!x.ok) throw Object.assign(new Error(), { http: x.status });
      old.months[k] = C.parseMany(await x.text()); old.closed = old.closed || {}; const t = new Date(); old.closed[k] = k.replace('/', '') < '' + t.getUTCFullYear() + String(t.getUTCMonth() + 1).padStart(2, 0);
    }
    const all = Object.values(old.months).flat(); if (!all.length) return status('Für ' + name + ' wurden keine Partien gefunden.');
    old.name = name; await put('user:' + name.toLowerCase(), old); ls.set('user', name);
    const keep = S.me.toLowerCase() === name.toLowerCase() && { cls: S.cls, days: S.days }; await setGames(name, all); if (keep) Object.assign(S, keep);
    S.months = months; ready(); enqueue(list().slice(0, auto())); render();
  } catch (e) {
    if (e.http) status(`Chess.com antwortet gerade nicht (Fehler ${e.http}). Versuch es in einer Minute noch einmal.`);
    else { ls.set('user', name); show('settings'); status('Chess.com ist von hier aus nicht direkt erreichbar. Lade die Partien per Import.'); }
  } finally { S.loading = false; }
}
function ready() { status(S.demo ? 'Beispieldaten: Computerpartien, keine echten Spieler.' : `${S.games.length} Partien geladen, ${S.games.filter(D).length} analysiert.`); }
async function importText(t, name) {
  const gs = C.parseMany(t); if (!gs.length) return 'Darin wurden keine Partien gefunden. Erwartet wird PGN oder die JSON-Antwort von Chess.com.';
  const c = {}; gs.forEach(g => [g.white, g.black].forEach(n => { const k = n.toLowerCase(); (c[k] = c[k] || { n: 0, name: n }).n++; }));
  let me = name && c[name.toLowerCase()] ? name : null;
  if (!me && name) return `In diesen Partien kommt „${name}“ nicht vor.`;
  if (!me) me = Object.values(c).sort((a, b) => b.n - a.n)[0].name;
  const k = 'user:' + me.toLowerCase(), old = (await get(k)) || { months: {} }, seen = new Set(gs.map(g => g.id));
  old.months.import = gs.concat((old.months.import || []).filter(g => !seen.has(g.id))); old.name = me; await put(k, old); ls.set('user', me);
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
    for (const c of ['uci', 'setoption name MultiPV value 2', 'isready']) w.postMessage(c);
  });
  return pool = await Promise.all(Array.from({ length: n }, mkw));
}
/* Aufträge je Worker nacheinander, damit Training und Hintergrundanalyse sich nicht stören */
const evalPos = (o, fen, nodes) => { const run = () => rawEval(o, fen, nodes), r = (o.chain || Promise.resolve()).then(run, run); o.chain = r; return r; };
const rawEval = (o, fen, nodes) => new Promise((res, rej) => {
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
  if (rp.end != null) raw.e[n - 1] = rp.end;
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
const rowGame = g => { const m = M(g), a = accOf(g, m.w ? 0 : 1); return `<button class="game" data-g="${esc(g.id)}"><i class="${cl(m.score)}">${le(m.score)}</i><span><strong>${esc(m.opp)}${m.oppElo ? ' (' + m.oppElo + ')' : ''}</strong><small>${m.w ? 'Weiß' : 'Schwarz'}, ${esc(C.opening(g).fam)}</small><small>${word(m.score)} ${m.score === .5 ? '' : HOW[g.how] || ''}, ${day(g.end)}</small></span><span><b>${a == null ? '–' : dec(a)}</b><small>${a == null ? (S.q.includes(g) || S.busy === g ? 'wartet' : 'offen') : 'Accuracy'}</small></span></button>`; };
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
const opRow = o => `<div class="op"><span><strong>${esc(o.fam)}</strong><strong>${pct(o.score)}</strong></span>${wdl(o.win, o.draw, o.loss)}<span class="small mut"><span>${o.w ? 'mit Weiß' : 'mit Schwarz'}, ${o.n} ${o.n === 1 ? 'Partie' : 'Partien'}: ${o.win} S, ${o.draw} R, ${o.loss} N</span><span>${o.acc == null ? '' : 'Acc. ' + dec(o.acc)}</span></span></div>`;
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
const REPS = [['over', 'Übersicht', I.bars], ['blunder', 'Blunder', I.king], ['tactic', 'Taktiken', I.puzzle], ['opening', 'Eröffnung', I.book], ['conv', 'Conversion', I.crown], ['clock', 'Uhr', I.clock]];
const blunders = L => L.filter(D).reduce((s, g) => s + D(g).cls.filter((c, i) => c === 'blunder' && i % 2 === K(g)).length, 0);
const V = {
  home() {
    const L = list(), last = S.games[0], e = L.map(g => M(g).elo).find(Boolean), pz = puzzles('err').length;
    return `<h1>Schach-Analyse</h1>${talk(S.demo ? '<p>Gib deinen Chess.com-Namen ein, dann sehe ich mir deine Partien an.</p>' : `<p>Hallo ${esc(S.me)}! ${last ? `Deine letzte Partie war ${M(last).score === 1 ? 'ein Sieg' : M(last).score ? 'ein Remis' : 'eine Niederlage'} gegen ${esc(M(last).opp)}.` : ''}</p>`)}
    <form class="user" id="f-user"><input id="i-user" aria-label="Chess.com-Benutzername" placeholder="Chess.com-Benutzername" value="${esc(S.demo ? S.typed || ls.get('user') || '' : S.me)}" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"><button class="go">Laden</button></form><p id="status" class="small mut" role="status">${esc(S.st || '')}</p>
    <div class="tiles"><div><small>Rating</small><b class="mono">${e || '–'}</b>${delta(eloDiff(L))}</div><div><small>Winrate</small><b class="mono">${pct(winr(L))}</b></div><div><small>Partien</small><b class="mono">${L.length}</b></div></div>
    ${last ? `<button class="go wide" data-g="${esc(last.id)}">Letzte Partie ansehen</button>` : ''}<button class="wide" data-v="train">${I.train} Aus deinen Fehlern lernen <span class="pill mono">${pz}</span></button>
    <section class="card"><div class="hd"><h3>Neueste Partien</h3><button data-v="games">Alle</button></div>${S.games.slice(0, 5).map(rowGame).join('')}</section>`;
  },
  coach() {
    const L = list(), R = S.rep, opp = L.map(g => M(g).oppElo).filter(Boolean).sort((a, b) => a - b), q = f => Math.round(opp[Math.floor((opp.length - 1) * f)] / 100) * 100;
    return `<div class="tabs" id="tabs">${REPS.map(([k, t, ic]) => `<button data-rep="${k}" aria-pressed="${k === R}">${ic}${t}${k === 'blunder' && blunders(L) ? `<span class="mut mono">${blunders(L)}</span>` : ''}</button>`).join('')}</div>
    <div class="who"><span class="ava">${esc((S.me[0] || '?').toUpperCase())}</span><div><h2>${esc(S.me)}</h2><p class="mut small">${L.length} Partien${opp.length ? `, Gegner ${q(.1)} bis ${q(.9)}` : ''}</p></div><button id="b-share" class="share">Teilen</button></div>${filters()}<button class="wide" id="b-upd">Report aktualisieren</button><p id="status" class="small mut" role="status">${esc(S.st || '')}</p>
    ${R === 'over' ? overview() : REP[R](L, [...L].reverse().filter(D)) + (R === 'tactic' ? tacticsCard(L) : '') + (R === 'clock' ? '' : anNote(L))}`;
  },
  games() {
    const L = list().filter(g => (!S.find || (M(g).opp + ' ' + C.opening(g).fam).toLowerCase().includes(S.find.toLowerCase())) && (!S.res || cl(M(g).score) === S.res));
    return `<h1>Partien</h1>${filters()}${anNote(list())}<div class="filters"><input id="q" type="search" placeholder="Gegner oder Eröffnung" aria-label="Suchen" value="${esc(S.find)}">${sel('s-res', 'Ergebnis', [['', 'Alle'], ['w', 'Siege'], ['l', 'Niederlagen'], ['d', 'Remis']], S.res)}</div><section class="card" id="gl">${gameList(L)}</section>`;
  },
  settings() {
    const u = S.demo ? S.typed || ls.get('user') || '' : S.me, t = new Date(), ms = [0, 1, 2, 3, 4, 5].map(i => new Date(t.getFullYear(), t.getMonth() - i, 1));
    return `<p><button id="b-back">‹ Zurück</button></p><h1>Einstellungen</h1><p id="status" class="small mut" role="status">${esc(S.st || '')}</p><section class="card"><h3>Analyse und Brett</h3><label>Analysetiefe ${sel('s-lev', 'Analysetiefe', [['fast', 'Schnell'], ['std', 'Standard'], ['deep', 'Gründlich, dauert länger']], ls.get('level') || 'std')}</label><label>Automatisch beim Laden analysieren ${sel('s-auto', 'Automatisch analysieren', [[0, 'Keine'], [5, 'Die 5 neuesten'], [10, 'Die 10 neuesten'], [20, 'Die 20 neuesten'], [50, 'Die 50 neuesten']], auto())}</label><label>Brettfarbe ${sel('s-th', 'Brettfarbe', [['blue', 'Blau'], ['grey', 'Grau'], ['green', 'Grün'], ['wood', 'Holz']], theme())}</label><label>Haptik ${sel('s-hap', 'Haptik', [['1', 'An'], ['0', 'Aus']], hapOn() ? '1' : '0')}</label><p class="small mut">Die Tiefe gilt für neue Analysen. Alles bleibt in diesem Browser gespeichert.</p>${S.demo ? '' : '<button class="wide" id="b-more">Ältere Partien von Chess.com laden</button>'}</section>
    <section class="card"><h3>Partien importieren</h3><p>Falls das Laden über den Namen nicht klappt, zum Beispiel in der Claude-Ansicht:</p>${u ? `<p>1. Monat von <strong>${esc(u)}</strong> herunterladen</p><div class="months">${ms.map(d => `<a class="btn" target="_blank" rel="noopener" href="${API}${encodeURIComponent(u.toLowerCase())}/games/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, 0)}/pgn">${d.toLocaleDateString('de-DE', { month: 'short', year: 'numeric' })}</a>`).join('')}</div>` : '<p>Gib zuerst auf der Startseite deinen Namen ein und tippe auf Laden.</p>'}<p>2. Dateien auswählen</p><p><input type="file" id="i-file" multiple aria-label="PGN-Dateien"></p><p>Oder PGN einfügen</p><p><textarea id="i-pgn" rows="4" aria-label="PGN-Text"></textarea></p><button class="go wide" id="b-paste">Text importieren</button><p id="imp-msg" role="alert"></p></section>
    <section class="small mut"><p>Zugnoten, Accuracy und geschätzte Elo sind eigene Berechnungen und weichen von Chess.com ab. Diese App gehört weder zu Chess.com noch zu Chessigma.</p><p>Stockfish 10 (<a href="https://github.com/niklasf/stockfish.js">GPLv3, Quellcode</a>), chess.js (BSD), Eröffnungsnamen von Lichess (CC0), Figuren von Colin M.L. Burnett (GPLv2+), Schriften Onest, Syne und JetBrains Mono (OFL).</p></section>`;
  },
  game: gameView, train: trainView, brain: brainView
};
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
    return `<h2>Conversion</h2><p class="mut">Gewinnstellung heißt: mindestens 80 % Gewinnchance über zwei Halbzüge.</p>${up.length ? `<div class="big"><div><b>${pct(s(up, 1) / up.length)}</b>deiner Gewinnstellungen gewonnen</div><div><b>${up.length}</b>Partien mit Gewinnstellung</div><div><b>${lost.length}</b>davon nicht gewonnen</div><div><b>${saved.length} von ${dn.length}</b>Verluststellungen gerettet</div></div>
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
function open_(g, ply) { if (!g) return; if (S.view !== 'game') { S.from = S.view; S.y = scrollY; } S.game = g; S.ply = Math.min(ply || 0, g.san.length); S.tab = ply ? 'analysis' : 'report'; S.flip = !M(g).w; S.view = 'game'; S.long = S.best = S.all = false; RP = C.replay(g); render(); scrollTo(0, 0); if (!D(g)) enqueue([g], true); }
const evTxt = (a, i, sgn = 1) => { if (RP.end === -100000 && i === RP.mv.length) return 'Matt'; const e = a.raw.e[i] * (i % 2 ? -1 : 1); return Math.abs(e) > 90000 ? (e > 0 ? '' : '−') + 'M' + (100000 - Math.abs(e)) : (e > 0 && sgn ? '+' : e < 0 ? '−' : '') + dec(Math.abs(e) / 100, sgn ? 2 : 1); };
const waiting = () => `<section class="card"><h3 id="ga">Analyse startet …</h3><p class="mut">Stockfish prüft jeden Zug auf deinem Gerät. Du kannst die Partie unter „Analyse“ schon durchklicken.</p></section>`;
function gameView() {
  const g = S.game, m = M(g), vs = k => `<span class="${k ? 'bl' : 'wh'}"><i class="ava s">${esc((k ? g.black : g.white)[0].toUpperCase())}</i><b>${esc(k ? g.black : g.white)}</b>${g.res === (k ? 0 : 1) ? I.crown : ''}</span>`;
  return `<div class="vsbar"><button id="b-back" aria-label="Zurück">‹</button><div class="vs">${vs(0)}<em>VS</em>${vs(1)}</div><button data-v="settings" aria-label="Einstellungen">⚙︎</button></div>${{ report: tabReport, analysis: tabAnalysis, insights: tabInsights }[S.tab](g, D(g), m)}`;
}
function tabReport(g, d, m) {
  const op = C.opening(g), head = `<p class="mut small mid">${word(m.score)} ${m.score === .5 ? '' : HOW[g.how] || ''}, ${esc(op.fam)}${op.vari ? ': ' + esc(op.vari) : ''}, ${day(g.end, 1)}</p>`; if (!d) return talk('<p>Ich sehe mir die Partie gerade an.</p>') + head + waiting();
  const ex = C.explain(g, d, S.an.get(g.id).raw, S.me), n = (c, k) => d.cls.filter((x, i) => x === c && i % 2 === k).length, box = (a, t, b) => `<b class="box mono">${a}</b><span class="mut">${t}</span><b class="box mono">${b}</b>`, rows = c => [0, 1, 2].map(j => j === 1 ? `<span class="nt">${Art.seal(c)}${C.CLS[c][0]}</span>` : `<b class="mono" style="${n(c, j / 2) ? `color:color-mix(in srgb,${Art.COL[c]} 75%,#fff)` : 'color:#777'}">${n(c, j / 2)}</b>`).join(''), er = puzzles('err', g).length;
  return talk(`<p>${esc(ex.focus)}</p>`) + head + `<div class="evalbox">${`<svg class="ch evc" id="c-ev" role="img" aria-label="Bewertungsverlauf"></svg>`}</div>
  <div class="score"><span class="pn">${esc(g.white)}<small class="mut">${g.we || ''}</small></span><span></span><span class="pn">${esc(g.black)}<small class="mut">${g.be || ''}</small></span>${box(dec(accOf(g, 0)), 'Accuracy', dec(accOf(g, 1)))}${['brilliant', 'great', 'sneaky', 'best', 'inaccuracy', 'mistake', 'miss', 'blunder'].map(rows).join('')}${S.all ? ['excellent', 'good', 'book', 'forced'].map(rows).join('') : ''}</div><button class="more" id="b-all" aria-label="${S.all ? 'Weniger' : 'Mehr'} Zugnoten">${S.all ? '▴' : '▾'}</button>
  <div class="score">${box(d.gr[0] || '–', 'Partie-Elo', d.gr[1] || '–')}${['Eröffnung', 'Mittelspiel', 'Endspiel'].map((t, i) => `<b class="mono">${dec(d.phase[0][i])}</b><span class="mut">${t}</span><b class="mono">${dec(d.phase[1][i])}</b>`).join('')}</div>
  <button class="go wide" data-gt="analysis">Durchgehen</button><button class="wide" id="b-learn" ${er ? '' : 'disabled'}>${I.target} Aus Fehlern lernen <span class="pill mono">${er}</span></button>
  <section class="card"><h3>Fürs nächste Mal</h3>${ex.moves.map(x => `<div class="les"><p>${esc(x.txt)}</p><button data-ply="${x.i + 1}">Stellung ansehen</button></div>`).join('')}${ex.gen.map(t => `<p>${esc(t)}</p>`).join('') || (ex.moves.length ? '' : `<p>${esc(ex.focus)}</p>`)}</section>${g.url ? `<p class="mid"><a href="${esc(g.url)}" target="_blank" rel="noopener">Auf Chess.com ansehen</a></p>` : ''}`;
}
function evalChart(g, d) {
  return (svg, W, H) => {
    if (!W) return; const v = d.ww, x = i => i / (v.length - 1) * W, y = p => H - p / 100 * H, key_ = ['blunder', 'miss', 'brilliant', 'great', 'sneaky'];
    svg.innerHTML = `<path d="M0 ${H}${v.map((p, i) => `L${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('')}L${W} ${H}Z" fill="#f4f4f2"/><path d="M0 ${H / 2}H${W}" stroke="#8c8c8c"/>${d.cls.map((c, i) => key_.includes(c) ? `<g transform="translate(${C.clamp(x(i + 1) - 9, 0, W - 18)} ${C.clamp(y(v[i + 1]) - 9, 0, H - 18)}) scale(.75)">${Art.sealG(c)}</g>` : '').join('')}<path d="M${C.clamp(x(S.ply), 1.5, W - 1.5)} 0V${H}" stroke="var(--acc)" stroke-width="3"/>`;
    svg.onclick = e => { const r = svg.getBoundingClientRect(); goPly(C.clamp(Math.round((e.clientX - r.left) / W * (v.length - 1)), 0, v.length - 1)); };
  };
}
function tabAnalysis(g, d) {
  const i = S.ply, a = S.an.get(g.id), c = d && i ? d.cls[i - 1] : null, fen = RP.fens[S.best ? i - 1 : i], lm = RP.mv[i - 1], san = i ? C.deSan(g.san[i - 1]) : ''; let b, long = '';
  if (!i) b = `<h3>Partie-Review</h3><div class="tx"><p>${d ? 'So lief die Partie. Los geht’s.' : '<span id="ga">Die Analyse läuft noch.</span>'}</p></div><button class="go wide" data-s="1">Los geht’s</button>`;
  else if (!d) b = `<h3>${esc(san)}</h3><div class="tx"><p id="ga">Analyse läuft …</p></div>`;
  else { const k = C.comment(g, d, a.raw, RP, i - 1, S.me), isB = a.raw.p[i - 1] && a.raw.p[i - 1].split(' ')[0] === lm.lan; long = S.long ? `<div class="long" id="long">${k.long.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''; b = `<div class="mvh">${Art.seal(c)}<b class="mono">${esc(san)}</b><span>${C.CLS[c][0]}</span><em class="mono">${evTxt(a, i)}</em></div><div class="tx"><p>${esc(k.short)}</p></div><div class="two"><button class="dark" id="b-best" ${isB || !a.raw.p[i - 1] ? 'disabled' : ''} aria-pressed="${S.best}">${I.crown}${S.best ? 'Zurück' : 'Bester'}</button><button class="go" id="b-long" aria-expanded="${S.long}">${S.long ? 'Schließen' : 'Erklären'}</button></div>${long}`; }
  const o = { flip: S.flip, theme: theme() }; if (S.best) { const u = a.raw.p[i - 1]; o.arrows = [[u.slice(0, 2), u.slice(2, 4), '#5f9d2f']]; } else if (lm) { const col = c ? Art.COL[c] : '#fbb91f'; o.hl = { [lm.from]: col, [lm.to]: col }; if (c) o.badge = [lm.to, c]; }
  const w = d ? d.ww[i] : 50, strip_ = g.san.map((s, j) => `<button id="p${j + 1}" data-ply="${j + 1}" ${j + 1 === i ? 'aria-current="true"' : ''}>${esc(C.deSan(s))}${d ? Art.seal(d.cls[j]) : ''}</button>`).join('');
  return `${talk(b, '', 'fix')}<div class="evh"><i style="width:${w}%"></i><hr><b class="mono">${d ? evTxt(a, i, 0) : ''}</b></div>${boardSvg('bd', fen, o)}<div class="ctl"><button data-s="-1" aria-label="Zug zurück" ${i ? '' : 'disabled'}>‹</button><div class="strip" id="mv">${strip_}</div><button data-s="1" aria-label="Zug vor" ${i < RP.mv.length ? '' : 'disabled'}>›</button><button class="go" id="b-next">${i < RP.mv.length ? 'Weiter' : 'Fertig'}</button></div><div class="two"><button id="b-flip">Brett drehen</button><button id="b-key" ${d ? '' : 'disabled'}>Nächster Schlüsselmoment</button></div>`;
}
function tabInsights(g, d, m) {
  if (!d) return talk('<p>Einen Moment noch.</p>') + waiting();
  const k = K(g), A = S.games.filter(x => x.cls === g.cls && D(x)), f = fn => A.map(x => fn(x, 1 - K(x))), bl = (x, j) => -D(x).cls.filter((c, i) => i % 2 === j && c === 'blunder').length / D(x).cls.length, PH = j => (x, s) => D(x).phase[s][j];
  const rows = [['Accuracy', I.pen, (x, j) => D(x).acc[j]], ['Eröffnung', I.book, PH(0)], ['Mittelspiel', I.knight, PH(1)], ['Endspiel', I.pawn, PH(2)], ['Blunder', I.king, bl]].map(([t, ic, fn]) => [t, ic, C.rank(fn(g, k), f(fn))]), has = rows.filter(r => r[2] != null), w = [...has].sort((a, b) => a[2] - b[2])[0], hi = [...has].sort((a, b) => b[2] - a[2])[0];
  const mine_ = d.tac.filter(t => (t.c === 'w') === m.w).map(t => ({ g, i: t.i, san: t.san, name: C.info(t)[0], ok: t.found, t })), al = d.tac.filter(t => (t.c === 'w') !== m.w && t.allowed).map(t => ({ g, i: t.i, san: t.san, name: C.info(t)[0], ok: t.found, t }));
  const lab = v => v >= 50 ? `Top ${Math.max(1, 100 - v)} %` : `untere ${Math.max(1, v)} %`, opp = A.map(x => M(x).oppElo).filter(Boolean).sort((a, b) => a - b), N = { Accuracy: 'Deine Genauigkeit', Eröffnung: 'Die Eröffnung', Mittelspiel: 'Das Mittelspiel', Endspiel: 'Das Endspiel', Blunder: 'Die Zahl der Blunder' };
  return talk(`<p>${w && hi !== w ? `${N[hi[0]]} war deine Stärke. ${w[2] < 50 ? `${N[w[0]]} hat dich am meisten gekostet.` : 'Rundum über dem Schnitt.'}` : 'Das steckt in dieser Partie.'}</p>`) + `<section class="flat"><div class="sh">${I.target}<div><h3>Aus dieser Partie</h3><p class="mut">Taktiken: ${mine_.filter(x => x.ok).length} gefunden, ${mine_.filter(x => !x.ok).length} verpasst, ${al.length} zugelassen</p></div></div><div class="minis">${mine_.map(x => miniCard(x)).join('')}</div>${al.length ? `<h3>Zugelassen</h3><div class="minis">${al.map(x => miniCard(x, false)).join('')}</div>` : ''}</section>
  <section class="flat"><div class="sh">${I.gauge}<h3>Wo du in dieser Partie stehst</h3><span class="mut mono small">vs. ${opp.length ? opp[0] + '–' + opp[opp.length - 1] : 'Gegner'}</span></div>${has.length ? rows.map(([t, ic, v]) => { const c = v == null ? '' : v >= 50 ? 'var(--win)' : v >= 20 ? '#f59e0b' : 'var(--loss)'; return `<div class="stand">${ic}<span>${t}</span><div>${v == null ? '' : `<i style="left:${Math.min(50, v)}%;width:${Math.abs(v - 50)}%;background:${c}"></i><u style="left:${C.clamp(v, 4, 96)}%"></u>`}</div><b style="color:${c || '#888'}">${v == null ? 'zu wenig Daten' : lab(v)}</b></div>`; }).join('') : empty('Braucht mindestens 5 analysierte Partien.')}<p class="mut small">Vergleich mit deinen Gegnern aus ${A.length} analysierten Partien.</p></section>`;
}
function goPly(i) { S.ply = C.clamp(i, 0, RP.mv.length); S.best = S.long = false; const same = S.tab === 'analysis'; S.tab = 'analysis'; render(); if (!same) scrollTo(0, 0); }

/* ---------- Training ---------- */
const solved = () => { try { return new Set(JSON.parse(ls.get('solved') || '[]')); } catch (e) { return new Set(); } };
function puzzles(kind, only) {
  const out = [];
  for (const g of only ? [only] : S.games.slice(0, 200)) {
    const a = S.an.get(g.id); if (!a) continue; const k = K(g);
    if (kind === 'err') a.d.cls.forEach((c, i) => { if (i % 2 === k && ['mistake', 'miss', 'blunder'].includes(c) && a.raw.p[i]) out.push({ g, i, c }); });
    else a.d.tac.forEach(t => { if ((t.c === 'w') === (k === 0) && !t.found && (kind === 'mate') === !!t.mate) out.push({ g, i: t.i, t }); });
  }
  return out;
}
function startTrain(kind, only) {
  const s = solved(), all = puzzles(kind, only), fresh = all.filter(x => only || !s.has(x.g.id + '#' + x.i)); S.tr = { kind, only, list: fresh, left: fresh.length, n: 0, ok: 0 }; loadPz(); S.view = 'train'; render(); scrollTo(0, 0);
}
function loadPz() { const T = S.tr, x = T.list[T.n]; T.state = 'play'; T.sel = null; T.hint = 0; T.msg = ''; T.fail = false; if (!x) return; T.x = x; T.fen = C.replay(x.g).fens[x.i]; T.pv = S.an.get(x.g.id).raw.p[x.i]; T.chess = new ChessLib.Chess(T.fen); T.last = null; }
function trainView() {
  const T = S.tr; if (!T) {
    const k = [['err', 'Aus Fehlern lernen', 'Finde den besseren Zug an der Stelle, an der du danebenlagst.', I.target], ['tac', 'Verpasste Taktiken', 'Gabeln, Fesselungen und hängendes Material aus deinen Partien.', I.puzzle], ['mate', 'Verpasste Matts', 'Hier hattest du ein Matt in höchstens sechs Zügen.', I.mate]], s = solved();
    return `<h1>Training</h1>${talk('<p>Die besten Aufgaben kommen aus deinen eigenen Partien.</p>')}${k.map(([a, t, x, ic]) => { const P = puzzles(a), n = P.filter(p => !s.has(p.g.id + '#' + p.i)).length; return `<button class="mode" data-tr="${a}" ${n ? '' : 'disabled'}>${ic}<span><b>${t}</b><small class="mut">${x}</small></span><span class="pill mono">${n}</span></button>`; }).join('')}<p class="mut small">Gelöste Aufgaben verschwinden aus der Zahl.</p>${s.size ? '<button id="b-reset">Gelöste zurücksetzen</button>' : ''}${anNote(list())}`;
  }
  const back = `<p><button id="b-tq">‹ Beenden</button></p>`, x = T.list[T.n]; if (!x) return `${back}${talk(`<h3>Fertig!</h3><p>${T.ok} von ${T.list.length} auf Anhieb gelöst.</p><button class="go wide" id="b-tq2">Zurück</button>`)}`;
  const w = T.fen.split(' ')[1] === 'w', best = C.deSan(C.pvSan(T.fen, T.pv, 1)[0] || ''), o = { flip: !w, theme: theme() };
  if (T.state === 'done') { o.hl = { [T.last[0]]: '#5f9d2f', [T.last[1]]: '#5f9d2f' }; o.badge = [T.last[1], 'best']; }
  else { o.hl = {}; if (T.last) o.hl[T.last[0]] = o.hl[T.last[1]] = '#dd6650'; if (T.hint) o.hl[T.pv.slice(0, 2)] = '#fbb91f'; if (T.sel) { o.hl[T.sel] = '#fbb91f'; o.dots = T.chess.moves({ square: T.sel, verbose: true }).map(m => m.to); } }
  const L = T.state === 'done' ? C.pvSan(T.fen, T.pv, 5).map(C.deSan).join(' ') : '';
  return `${back}${talk(`<h3>${T.state === 'done' ? (T.gave ? 'Lösung' : 'Richtig!') : T.state === 'check' ? 'Ich prüfe …' : (w ? 'Weiß' : 'Schwarz') + ' am Zug'}</h3><div class="tx"><p>${T.state === 'done' ? `${T.gave || T.msg ? esc(T.msg || `Der beste Zug ist ${best}.`) : `${esc(best)} ist der beste Zug.`} Folge: ${esc(L)}` : esc(T.msg || `In der Partie kam ${C.deSan(x.g.san[x.i])}. Finde etwas Besseres.`)}</p></div>`, '', 'fix tr')}${boardSvg('tb', T.chess.fen(), o)}<div class="two">${T.state === 'done' ? `<button data-g="${esc(x.g.id)}" data-p="${x.i + 1}">Zur Partie</button><button class="go" id="b-tn">Weiter</button>` : `<button id="b-th">Tipp</button><button id="b-ts">Lösung</button>`}</div><p class="mut small mid mono">Aufgabe ${T.n + 1} von ${T.list.length}, ${T.ok} gelöst</p>`;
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
  for (const b of el.querySelectorAll('button:not(:disabled)')) if (!b.querySelector('.hp') && !b.matches('.game,.minib') && !b.closest('.strip,.tabs,.grid,.heat')) {
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'hp'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); b.append(i);
  }
}
const buzz = () => { if (!SWITCH && hapOn() && navigator.vibrate) try { navigator.vibrate(8); } catch (e) {} };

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
  charts.length = 0; const g = S.view === 'game', tb = $('tabs'), tx = tb ? tb.scrollLeft : 0, kk = [S.view, g ? S.tab + S.game.id : '', S.view === 'coach' ? S.rep : '', S.tr ? 1 : 0, S.brain && !S.brain.over ? 1 : 0].join('|'); document.body.dataset.v = S.view;
  $('nav').className = g ? 'g' : ''; paint($('nav'), g ? GNAV.map(([k, t, ic]) => `<button data-gt="${k}" ${k === S.tab ? 'aria-current="page"' : ''}>${ic}${t}</button>`).join('') : NAV.map(([k, t, ic]) => `<button data-v="${k}" ${k === S.view ? 'aria-current="page"' : ''}>${ic}${t}</button>`).join('')); const fresh = kk !== shown;
  paint(main, V[S.view](), kk); shown = kk; if (g && S.tab === 'report' && D(S.game)) charts.push(['c-ev', evalChart(S.game, D(S.game))]); drawAll(); strip();
  if (fresh && $('tabs')) $('tabs').scrollLeft = tx; const b = g && $('p' + S.ply), m = $('mv'); if (b) m.scrollTo({ left: b.offsetLeft - (m.clientWidth - b.offsetWidth) / 2, behavior: fresh || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); else if (m) m.scrollLeft = 0;
}
function show(v) { if (v === 'settings' && S.view !== 'settings') { S.back = [S.view, scrollY]; } if (v === 'train' && S.view === 'train') S.tr = null; S.view = v; S.page = 40; render(); scrollTo(0, 0); }
function setCount() { const f = $('i-cnt'); if (f) f.value = want(open4(list()).length); render(); }
async function share() {
  const L = list(), t = `${S.me} auf Chess.com: Rating ${L.map(g => M(g).elo).find(Boolean) || '–'}, Winrate ${pct(winr(L))} aus ${L.length} Partien, Accuracy ${dec(C.avg(L.map(g => accOf(g, K(g))).filter(x => x != null)))}.`, b = $('b-share');
  try { if (navigator.share) await navigator.share({ text: t }); else throw 0; } catch (e) { if (e && e.name === 'AbortError') return; try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch (x) { status(t); } }
}
const keep = fn => { fn(); render(); };
document.addEventListener('click', e => {
  const sv = e.target.closest('#tb,#cb'); if (sv) { buzz(); return tapBoard(sv, e); }
  if (e.target.closest('#long')) return keep(() => S.long = false);
  const b = e.target.closest('button'); if (!b || b.disabled) return; buzz(); if (e.target.matches('.hp') && b.form) return b.form.requestSubmit(); const x = b.dataset, T = S.tc;
  if (x.v) show(x.v); else if (x.gt) { S.tab = x.gt; S.best = S.long = false; render(); scrollTo(0, 0); } else if (x.g) open_(S.games.find(g => g.id === x.g), x.p ? +x.p : 0);
  else if (x.rep) { S.rep = x.rep; S.view = 'coach'; render(); scrollTo(0, 0); const a = document.querySelector('#tabs [aria-pressed=true]'); if (a) $('tabs').scrollLeft = a.offsetLeft - 60; }
  else if (x.mode) keep(() => S.mode = x.mode); else if (x.day) keep(() => S.day = +x.day);
  else if (x.ts) keep(() => Object.assign(T, { side: x.ts, i: 0, m: '', p: '', r: '' })); else if (x.tk) keep(() => Object.assign(T, { cat: x.tk, i: 0, m: '', p: '', r: '' })); else if (x.tp) keep(() => T.i = Math.max(0, T.i + 4 * x.tp));
  else if (x.cnt) { ls.set('count', x.cnt); setCount(); } else if (x.inc) { ls.set('count', want(open4(list()).length) + +x.inc); setCount(); }
  else if (x.s) goPly(S.ply + +x.s); else if (x.ply) goPly(+x.ply); else if (x.tr) startTrain(x.tr); else if (x.br) startBrain(x.br);
  else ({
    'b-flip': () => keep(() => S.flip = !S.flip), 'b-best': () => keep(() => S.best = !S.best), 'b-long': () => keep(() => S.long = !S.long), 'b-all': () => keep(() => S.all = !S.all),
    'b-next': () => S.ply < RP.mv.length ? goPly(S.ply + 1) : (S.tab = 'insights', render(), scrollTo(0, 0)),
    'b-key': () => { const d = D(S.game), i = d.cls.findIndex((c, j) => j >= S.ply && ['brilliant', 'great', 'sneaky', 'mistake', 'miss', 'blunder'].includes(c)); goPly(i < 0 ? RP.mv.length : i + 1); },
    'b-back': () => { let y = S.y || 0; if (S.view === 'settings') [S.view, y] = S.back || ['home', 0]; else S.view = S.from; if (S.view === 'game' && !S.game) S.view = 'home'; render(); scrollTo(0, y); },
    'b-learn': () => startTrain('err', S.game), 'b-page': () => keep(() => S.page += 40), 'b-share': share, 'b-more': () => loadUser(S.me, (S.months || 6) * 3), 'b-paste': () => doImport([$('i-pgn').value]),
    'b-an': () => { const o = open4(list()); S.paused = false; enqueue(o.slice(0, want(o.length))); S.running || work(); keep(() => {}); },
    'b-stop': () => { S.q = []; S.total = S.done + (S.busy ? 1 : 0); S.paused = false; strip(); keep(() => {}); },
    'b-upd': async () => { if (!S.demo) await loadUser(S.me, S.months || 6); },
    'b-pause': () => { S.paused = !S.paused; if (!S.paused) { S.t0 = Date.now() - 1; S.total -= S.done; S.done = 0; work(); } strip(); },
    'b-tq': () => { const o = S.tr.only; S.tr = null; if (o) open_(o, 0); else render(); }, 'b-tq2': () => { const o = S.tr.only; S.tr = null; if (o) open_(o, 0); else render(); }, 'b-tn': () => { S.tr.n++; loadPz(); render(); }, 'b-th': () => keep(() => { S.tr.hint = 1; }),
    'b-ts': () => { const T = S.tr, u = T.pv; T.chess = new ChessLib.Chess(T.fen); T.chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] === ' ' ? undefined : u[4] }); T.last = [u.slice(0, 2), u.slice(2, 4)]; T.state = 'done'; T.gave = true; T.msg = ''; render(); },
    'b-reset': () => { ls.set('solved', '[]'); render(); }, 'b-bq': () => { S.brain = null; render(); }
  }[b.id] || (() => {}))();
});
function tapBoard(sv, e) {
  const r = sv.getBoundingClientRect(), fl = sv.id === 'cb' ? S.brain.flip : S.tr.fen.split(' ')[1] === 'b', x = C.clamp((e.clientX - r.left) / r.width * 8 | 0, 0, 7), y = C.clamp((e.clientY - r.top) / r.height * 8 | 0, 0, 7), s = 'abcdefgh'[fl ? 7 - x : x] + (fl ? y + 1 : 8 - y);
  if (sv.id === 'cb') { const B = S.brain, ok = s === B.q; ok ? B.ok++ : B.bad++; if (ok) B.q = rnd(B.q); $('br-q').textContent = B.q; $('br-s').textContent = B.ok; sv.innerHTML = Art.board('8/8/8/8/8/8/8/8', { mini: 1, flip: fl, theme: theme(), hl: { [s]: ok ? '#10b981' : '#e5484d' } }); return; }
  const T = S.tr; if (T.state !== 'play') return; if (T.last) { T.chess = new ChessLib.Chess(T.fen); T.last = null; }
  const p = T.chess.get(s), own = p && p.color === T.chess.turn(); if (own) { T.sel = T.sel === s ? null : s; keep(() => {}); } else if (T.sel) { const f = T.sel; trainMove(f, s).then(ok => { if (!ok) { T.sel = null; keep(() => {}); } }); }
}
async function doImport(ts) { const r = await importText(ts.join('\n\n'), S.demo ? (S.typed || ls.get('user') || '') : S.me); if (r && $('imp-msg')) $('imp-msg').textContent = r; }
document.addEventListener('change', async e => {
  const t = e.target, T = S.tc;
  if (t.id === 'i-cnt') return setCount(); if (t.id === 's-auto') return ls.set('auto', t.value);
  if (t.id === 's-cls') keep(() => { S.cls = t.value; T.i = 0; if (!list().length) S.days = 0; }); else if (t.id === 's-days') keep(() => { S.days = +t.value; T.i = 0; }); else if (t.id === 's-res') keep(() => S.res = t.value); else if (t.id === 's-lev') ls.set('level', t.value); else if (t.id === 's-th') ls.set('theme', t.value); else if (t.id === 's-hap') { ls.set('haptic', t.value); shown = ''; document.querySelectorAll('.hp').forEach(x => x.remove()); render(); }
  else if (/^t-[mpr]$/.test(t.id)) keep(() => { T[t.id[2]] = t.value; T.i = 0; });
  else if (t.id === 'i-file') { const tx = await Promise.all([...t.files].map(f => f.text())); const js = tx.map(x => { try { return JSON.parse(x).games || []; } catch (e) { return null; } }); if (js.every(Boolean) && js.length) doImport([JSON.stringify({ games: js.flat() })]); else doImport(tx); }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { S.find = e.target.value; const v = document.createElement('div'); v.innerHTML = V.games(); $('gl').innerHTML = v.querySelector('#gl').innerHTML; } else if (e.target.id === 'i-cnt') { const r = open4(list()).length, v = parseInt(e.target.value); if (v > 0) { ls.set('count', v); $('b-an').textContent = goTxt(want(r)); document.querySelectorAll('[data-cnt]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cnt === 'all' ? want(r) === r : +x.dataset.cnt === v)); $('an-t').textContent = `Neueste zuerst${dur(want(r)) ? ', ' + dur(want(r)) : ''}.`; } } else if (e.target.id === 'i-user') S.typed = e.target.value; });
document.addEventListener('keydown', e => { if (S.view === 'game' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'ArrowLeft') goPly(S.ply - 1); if (e.key === 'ArrowRight') goPly(S.ply + 1); } });
document.addEventListener('submit', e => { e.preventDefault(); const v = $('i-user').value; $('i-user').blur(); loadUser(v, 6); });

document.addEventListener('touchstart', () => {}, { passive: true }); /* damit iOS den gedrückten Zustand zeigt */
decorate($('strip'));
(async () => {
  const u = ls.get('user'), old = u ? await get('user:' + u.toLowerCase()) : null;
  if (old) { await setGames(old.name || u, Object.values(old.months).flat()); S.months = Math.max(6, Object.keys(old.months).filter(k => k !== 'import').length); }
  else { const gs = C.parseMany(DEMO.pgn); gs.forEach((g, i) => S.an.set(g.id, { raw: DEMO.raw[i], d: C.derive(g, DEMO.raw[i]) })); await setGames('Demo-Konto', gs, true); }
  ready(); render(); if (old) enqueue(list().slice(0, auto()));
})();
}
