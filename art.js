/* Eigene Zeichnungen: Icons, Siegel, Trainer-Eule und Brett */
var Art = (() => {
const Y = '#fbb91f', YD = '#d58a0c', T = '#17a08f', TD = '#0f7468', C = '#ece2cc', CD = '#c4b798', R = '#d9482f', RD = '#a32f1c', B = '#4566cf', BD = '#2c4596';
const ic = s => `<svg class="ic" viewBox="0 0 40 40" aria-hidden="true">${s}</svg>`, p = (d, f) => `<path d="${d}" fill="${f}"/>`, rr = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`, ci = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const icon = {
  bars: ic(rr(5, 22, 9, 13, 2.5, TD) + rr(5, 21, 9, 12, 2.5, T) + rr(15.5, 14, 9, 21, 2.5, TD) + rr(15.5, 13, 9, 20, 2.5, T) + rr(26, 5, 9, 30, 2.5, YD) + rr(26, 4, 9, 29, 2.5, Y)),
  board: ic(rr(5, 7, 30, 30, 5, TD) + rr(5, 4, 30, 30, 5, C) + p('M10 4H20V19H5V9A5 5 0 0 1 10 4ZM20 19H35V29A5 5 0 0 1 30 34H20Z', T)),
  bulb: ic(rr(15, 27, 10, 9, 3, CD) + rr(15, 26, 10, 5, 2, C) + ci(20, 15.5, 11.5, YD) + ci(20, 14.5, 11, Y) + p('M13 13A8 8 0 0 1 18 7', 'none').replace('/>', ' stroke="#ffe39a" stroke-width="2.4" stroke-linecap="round"/>')),
  king: ic(`<g transform="rotate(38 20 20)">` + rr(18, 2, 4, 11, 1.5, RD) + rr(15, 5, 10, 4, 1.5, R) + p('M13 13H27L24 28H16Z', R) + rr(13, 26, 14, 3, 1.5, C) + rr(10, 30, 20, 7, 3, RD) + rr(10, 29, 20, 6, 3, R) + '</g>'),
  puzzle: ic(p('M8 13H15A5 5 0 1 1 24 13H32V21A5 5 0 1 0 32 29V36H8Z', YD) + p('M8 11H15A5 5 0 1 1 24 11H32V19A5 5 0 1 0 32 27V34H8Z', Y)),
  crown: ic(p('M5 12L12 20L20 7L28 20L35 12L32 32H8Z', YD) + p('M5 10L12 18L20 5L28 18L35 10L32 28H8Z', Y) + rr(8, 28, 24, 6, 2.5, C)),
  mate: ic(p('M6 12L13 19L20 7L27 19L34 12L31 33H9Z', CD) + p('M6 10L13 17L20 5L27 17L34 10L31 30H9Z', C)),
  clock: ic(p('M11 7H29L22 20L29 33H11L18 20Z', C) + p('M14 12H26L20 20ZM20 24L26 33H14Z', Y) + rr(8, 3, 24, 6, 3, YD) + rr(8, 31, 24, 6, 3, YD)),
  book: ic(p('M3 9H37V34H3Z', BD) + p('M5 7Q14 3 20 9Q26 3 35 7V30Q26 27 20 32Q14 27 5 30Z', C) + p('M19.3 9H20.7V32H19.3Z', CD)),
  home: ic(rr(9, 17, 22, 19, 3, CD) + rr(9, 16, 22, 17, 3, C) + p('M3 20L20 4L37 20L33 23L20 11L7 23Z', B) + rr(16.5, 24, 7, 12, 1.5, BD)),
  train: ic(rr(10, 17.5, 20, 5, 2, C) + rr(4, 10, 9, 21, 3.5, RD) + rr(4, 9, 9, 20, 3.5, R) + rr(27, 10, 9, 21, 3.5, RD) + rr(27, 9, 9, 20, 3.5, R)),
  coach: ic(p('M4 27L7 14A14 13 0 0 1 33 14L36 27Z', 'none') + p('M7 34V22A13 14 0 0 1 33 22V34Z', TD) + p('M9 13L7 4L16 9ZM31 13L33 4L24 9Z', TD) + p('M7 31V20A13 13 0 0 1 33 20V31Z', T) + ci(14.5, 19, 5, C) + ci(25.5, 19, 5, C) + ci(14.5, 19, 2, '#222') + ci(25.5, 19, 2, '#222') + p('M18 23H22L20 27Z', Y)),
  games: ic(`<g transform="rotate(12 24 22)">${rr(14, 7, 20, 28, 3, CD)}${rr(14, 6, 20, 27, 3, C)}</g>` + rr(6, 7, 21, 29, 3, YD) + rr(6, 5, 21, 28, 3, Y)),
  eye: ic(p('M3 21Q20 3 37 21Q20 39 3 21Z', CD) + p('M3 19Q20 2 37 19Q20 36 3 19Z', C) + ci(20, 19, 8, B) + ci(20, 19, 3.6, '#1b1b1b') + ci(23, 16, 1.8, '#fff')),
  hang: ic(p('M18 3H22L24 22H16Z', C) + p('M20 3H22L24 22H20Z', CD) + rr(11, 21, 18, 5, 2, B) + rr(17.5, 25, 5, 10, 2.5, BD)),
  gauge: ic(p('M4 32A16 18 0 0 1 36 32Z', T) + p('M10 32A10 11 0 0 1 30 32Z', C) + p('M18 31L27 17L23 33Z', Y)),
  target: ic(ci(20, 21, 16, TD) + ci(20, 19, 16, T) + ci(20, 19, 11, TD) + ci(20, 19, 8.5, T) + ci(20, 19, 4.5, C)),
  pen: ic(`<g transform="rotate(45 20 20)">` + rr(15, 3, 10, 22, 3, T) + rr(15, 20, 10, 5, 0, C) + p('M15 25H25L20 37Z', Y) + '</g>'),
  knight: ic(p('M11 36V32Q16 26 15 21L8 23L6 18L15 8L17 4L21 8Q33 13 31 32V36Z', CD) + p('M11 34V30Q16 24 15 19L8 21L6 16L15 7L17 3L21 7Q33 12 31 30V34Z', C) + ci(17, 13, 1.6, '#222')),
  pawn: ic(ci(20, 11, 7, T) + p('M16 17H24L27 30H13Z', T) + rr(9, 29, 22, 7, 3, C)),
  flame: ic(p('M21 3Q23 11 29 16Q35 24 30 31Q26 37 20 37Q12 37 9 30Q7 23 12 17Q13 21 16 21Q14 11 21 3Z', '#f08a16') + p('M20 21Q26 26 24 31Q22 35 19 35Q14 34 15 29Q17 29 18 27Q18 24 20 21Z', C))
};
const COL = { brilliant: '#3fb5ab', great: '#5b8fb9', sneaky: '#6d5be0', best: '#5f8d2f', excellent: '#7a9a3d', good: '#8a9a78', book: '#c0793a', forced: '#8b8b8b', inaccuracy: '#e6b84c', mistake: '#e08a34', miss: '#dd6650', blunder: '#b3221f' };
const scal = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, r = 11.2 + .9 * Math.cos(a * 8); return (i ? 'L' : 'M') + (12 + r * Math.cos(a)).toFixed(1) + ' ' + (12 + r * Math.sin(a)).toFixed(1); }).join('') + 'Z';
const G = { best: '<path d="M7 9.5L10 12L12 8L14 12L17 9.5L16 16H8Z" fill="#fff"/>', excellent: '<path d="M8 12L12 8L16 12M8 16L12 12L16 16" fill="none" stroke="#fff" stroke-width="2"/>', good: '<path d="M8 12.5L11 15.5L16.5 9" fill="none" stroke="#fff" stroke-width="2.2"/>', book: '<path d="M8.5 7.5H15.5V16.5H8.5Z" fill="#fff"/><path d="M10 10H14M10 12H14M10 14H13" stroke="#c0793a"/>', forced: '<path d="M7.5 12H16M13 8.5L16.5 12L13 15.5" fill="none" stroke="#fff" stroke-width="2"/>', miss: '<path d="M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5" stroke="#fff" stroke-width="2.4"/>' }, TX = { brilliant: '!!', great: '!', sneaky: '!?', inaccuracy: '?!', mistake: '?', blunder: '??' };
const sealG = c => `<path d="${scal}" fill="${COL[c]}"/><circle cx="12" cy="12" r="8.4" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="1.2"/>${G[c] || `<text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" font-family="Arial,sans-serif">${TX[c]}</text>`}`;
const seal = c => `<svg class="seal" viewBox="0 0 24 24" aria-hidden="true">${sealG(c)}</svg>`;
const owl = `<svg class="owl" viewBox="0 0 80 88" aria-hidden="true"><path d="M8 88V66Q12 52 40 52Q68 52 72 66V88Z" fill="#7a2f2a"/><path d="M30 53L40 74L50 53Z" fill="#f3ecdc"/><path d="M37 60H43L46 78L40 84L34 78Z" fill="${Y}"/><path d="M14 14L12 0L30 9ZM66 14L68 0L50 9Z" fill="#6d4a2c"/><path d="M10 32Q10 6 40 6Q70 6 70 32Q70 60 40 60Q10 60 10 32Z" fill="#8a6038"/><path d="M18 40Q20 58 40 58Q60 58 62 40Q50 46 40 40Q30 46 18 40Z" fill="#e6cfa4"/><circle cx="27" cy="31" r="13" fill="#f7efdc"/><circle cx="53" cy="31" r="13" fill="#f7efdc"/><circle cx="29" cy="32" r="5.5" fill="#1d1d1d"/><circle cx="51" cy="32" r="5.5" fill="#1d1d1d"/><circle cx="31" cy="30" r="1.8" fill="#fff"/><circle cx="53" cy="30" r="1.8" fill="#fff"/><circle cx="53" cy="31" r="14" fill="none" stroke="${Y}" stroke-width="2.5"/><path d="M65 38Q70 50 66 62" fill="none" stroke="${Y}" stroke-width="1.6"/><path d="M36 38H44L40 48Z" fill="${Y}"/><path d="M13 20L36 24M67 20L44 24" stroke="#4d3118" stroke-width="4" stroke-linecap="round"/></svg>`;
/* Brett als SVG-Text. o: flip, hl:{feld:farbe}, arrows:[[von,nach,farbe]], badge:[feld,note], sel, dots, mini, frame */
const TH = { blue: ['#e8ebf0', '#4b7299'], grey: ['#dcdcdc', '#868686'], green: ['#ebecd0', '#6f9150'], wood: ['#ecd9b9', '#b0835a'] };
function board(fen, o = {}) {
  const [lt, dk] = TH[o.theme] || TH.blue, X = f => (o.flip ? 7 - f : f) * 45, Yy = r => (o.flip ? r : 7 - r) * 45, at = s => [s.charCodeAt(0) - 97, s[1] - 1], mid = s => { const [f, r] = at(s); return [X(f) + 22.5, Yy(r) + 22.5]; }; let h = `<rect width="360" height="360" fill="${lt}"/>`, d = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) if ((r + f) % 2 === 0) d += `M${X(f)} ${Yy(r)}h45v45h-45z`;
  h += `<path d="${d}" fill="${dk}"/>`;
  for (const s in o.hl || {}) { const [f, r] = at(s); h += `<rect x="${X(f)}" y="${Yy(r)}" width="45" height="45" fill="${o.hl[s]}" opacity=".62"/>`; }
  if (!o.mini) for (let i = 0; i < 8; i++) { const f = o.flip ? 7 - i : i, r = o.flip ? i : 7 - i, c = (a, b) => (a + b) % 2 ? dk : lt; h += `<text x="3" y="${i * 45 + 11}" font-size="10" fill="${c(o.flip ? 7 : 0, r)}">${r + 1}</text><text x="${i * 45 + 42}" y="357" font-size="10" text-anchor="end" fill="${c(f, o.flip ? 7 : 0)}">${'abcdefgh'[f]}</text>`; }
  let r = 7, f = 0; for (const c of fen.split(' ')[0]) { if (c === '/') { r--; f = 0; } else if (c < '9') f += +c; else { if (!(o.hide && o.hide.includes('abcdefgh'[f] + (r + 1)))) h += `<g transform="translate(${X(f)} ${Yy(r)})">${PIECES[(c < 'a' ? 'w' : 'b') + c.toUpperCase()]}</g>`; f++; } }
  for (const s of o.dots || []) { const [x, y] = mid(s); h += `<circle cx="${x}" cy="${y}" r="8" fill="#111" opacity=".38"/>`; }
  for (const q in o.rings || {}) { const [x, y] = mid(q); h += `<circle cx="${x}" cy="${y}" r="19.5" fill="${o.rings[q]}" fill-opacity=".22" stroke="${o.rings[q]}" stroke-width="${o.mini ? 5 : 4}"/>`; }
  for (const [a, b, c, thin] of o.arrows || []) { const [x1, y1] = mid(a), [x2, y2] = mid(b), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, k = thin ? (o.mini ? 16 : 12) : o.mini ? 22 : 15, w = thin ? (o.mini ? 11 : 8) : o.mini ? 18 : 12, bx = x2 - ux * k, by = y2 - uy * k; h += `<g fill="${c}" opacity=".88"><path d="M${x1} ${y1}L${bx} ${by}" stroke="${c}" stroke-width="${thin ? (o.mini ? 6 : 4) : o.mini ? 12 : 8}"/><path d="M${x2} ${y2}L${bx - uy * w} ${by + ux * w}L${bx + uy * w} ${by - ux * w}Z"/></g>`; }
  if (o.badge) { const [ff, rr_] = at(o.badge[0]); h += `<g transform="translate(${Math.min(X(ff) + 28, 335)} ${Math.max(Yy(rr_) - 9, 1)})">${sealG(o.badge[1])}</g>`; }
  return h;
}
return { icon, COL, seal, sealG, owl, board, themes: TH };
})();
