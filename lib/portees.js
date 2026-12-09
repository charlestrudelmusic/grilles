/* Copie de Cours-theorie/moteur/portees.js (ctmJAZZ, f7751dd) — ne pas modifier ici : corriger chez ctmJAZZ puis recopier. */
/*
 * Portées : le dessin commun du Tableau et du cahier (clé de sol, de fa ou piano ; armure ; accords et gammes ;
 * altérations ; lignes supplémentaires ; note fantôme ; transposition). Sorti tel quel du Tableau (2026-11-01).
 * Aucune dépendance sauf theorie.js. Navigateur : window.Portees ; Node : require('./portees.js') (tests).
 * Les couleurs viennent de la page : var(--staff), var(--accent).
 */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./theorie.js'));
  else racine.Portees = fabrique(racine.Theorie);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (T) {
'use strict';
/* =====================================================================
 * Portée : clé de sol, de fa ou piano ; armure ; mesures (accord ou gamme)
 * ===================================================================== */
const SP = 11, RX = SP * .68, RY = SP * .5;
const MUS = "'Apple Symbols','Noto Music','Segoe UI Symbol',serif";
const LET = 'CDEFGAB', GLYPHE = { '-2': '\u{1D12B}', '-1': '♭', '0': '♮', '1': '♯', '2': '\u{1D12A}' }, ALTN = { '-2': 'bb', '-1': 'b', '0': '', '1': '#', '2': 'x' };
const nomDe = n => LET[((n.d % 7) + 7) % 7] + ALTN[n.acc];
function encre(ch) {
  if (typeof document === 'undefined') return { haut: .66, bas: .07 }; // Node (tests) : mesures par défaut
  const c = document.createElement('canvas'); c.width = 300; c.height = 400; const x = c.getContext('2d');
  x.font = `100px ${MUS}`; x.fillText(ch, 50, 250); const d = x.getImageData(0, 0, 300, 400).data; let h = 999, b = -1;
  for (let y = 0; y < 400; y++) for (let k = 0; k < 300; k++) if (d[(y * 300 + k) * 4 + 3] > 40) { h = Math.min(h, y); b = Math.max(b, y); }
  return b < 0 ? { haut: .66, bas: .07 } : { haut: (250 - h) / 100, bas: (b - 250) / 100 };
}
const ENC_SOL = encre('\u{1D11E}'), ENC_FA = encre('\u{1D122}');
function cleSVG(ch, enc, x, bas, hautIL, basIL) {
  const fs = (hautIL - basIL) * SP / (enc.haut + enc.bas);
  return `<text x="${x}" y="${bas - basIL * SP - enc.bas * fs}" font-size="${fs}" fill="var(--staff)" font-family="${MUS}">${ch}</text>`;
}
function armureDe(t) {
  if (!t) return { carte: {}, liste: [] };
  const n = T.notesGamme(t, 'majeur').map(T.lireNote), carte = {};
  n.forEach(q => { if (q.a) carte[q.l] = q.a; });
  const ordre = n.some(q => q.a > 0) ? 'FCGDAEB' : 'BEADGCF';
  return { carte, liste: [...ordre].map(L => LET.indexOf(L)).filter(l => carte[l]).map(l => ({ l, a: carte[l] })) };
}
const POS_DIESE = { 3: 38, 0: 35, 4: 39, 1: 36, 5: 33, 2: 37, 6: 34 }, POS_BEMOL = { 6: 34, 2: 37, 5: 33, 1: 36, 4: 32, 0: 35, 3: 31 };
const D0 = { sol: 30, fa: 18 }; // note de la ligne du bas (E4, G2)
const porteeDe = (d, c, p) => c === 'piano' ? (p || (d >= 28 ? 'sol' : 'fa')) : c; // p : portée imposée (main droite / gauche), facultatif
/* Géométrie : seulement la hauteur nécessaire (lignes supplémentaires comprises) */
function geo(c, ds, large) {
  const st = t => ds.filter(d => porteeDe(d, c) === t).map(d => d - D0[t]);
  const marge = (t, dessus) => { const v = st(t); const ext = dessus ? Math.max(0, ...v.map(x => x - 8)) : Math.max(0, ...v.map(x => -x)); return Math.max(large ? 4 : 2.2, 1.4 + ext * 0.5) * SP; }; // ligne active : place pour ~4 lignes supplémentaires
  if (c === 'piano') { const h = marge('sol', true), b1 = h + 4 * SP, b2 = b1 + 10 * SP; return { portees: [{ t: 'sol', bas: b1 }, { t: 'fa', bas: b2 }], H: b2 + marge('fa', false) }; }
  const h = marge(c, true), b = h + 4 * SP; return { portees: [{ t: c, bas: b }], H: b + marge(c, false) };
}
const yDe = (G, d, c, pp) => { const p = G.portees.find(x => x.t === porteeDe(d, c, pp)); return p.bas - (d - D0[p.t]) * SP / 2; };
function caser(n, lo, hi) { const hors = k => Math.max(0, lo - (n[0].d + k)) + Math.max(0, n[n.length - 1].d + k - hi); const k = [0, -7, 7, -14, 14, -21].reduce((m, x) => hors(x) < hors(m) ? x : m, 0); return n.map(x => ({ d: x.d + k, acc: x.acc })); }
function monter(noms, d0, gamme) { let prev = null; return noms.map(x => { const q = T.lireNote(x); let d; if (prev == null) d = d0 + q.l; else { d = gamme ? prev : prev + 1; while (((d % 7) + 7) % 7 !== q.l) d++; } prev = d; return { d, acc: q.a }; }); }
function placerNotes(noms, sorte, c) {
  if (!noms.length) return [];
  if (sorte === 'accord' && c === 'piano') {
    const q = T.lireNote(noms[0]), basse = { d: (q.l >= 4 ? 14 : 21) + q.l, acc: q.a };
    return [basse].concat(noms.length > 1 ? caser(monter(noms.slice(1), 28), 30, 40) : []);
  }
  const n = monter(noms, 28, sorte !== 'accord');
  return c === 'fa' ? caser(n, 18, 26) : caser(n, 30, 38);
}
function lignesSup(G, d, x, c, col, pp) {
  const p = G.portees.find(q => q.t === porteeDe(d, c, pp)), st = d - D0[p.t], w = RX + 5; let s = '';
  for (let k = -2; k >= st; k -= 2) s += `<line x1="${x - w}" x2="${x + w}" y1="${p.bas - k * SP / 2}" y2="${p.bas - k * SP / 2}" stroke="${col || 'var(--staff)'}"/>`;
  for (let k = 10; k <= st; k += 2) s += `<line x1="${x - w}" x2="${x + w}" y1="${p.bas - k * SP / 2}" y2="${p.bas - k * SP / 2}" stroke="${col || 'var(--staff)'}"/>`;
  return s;
}
function ronde(x, y, col) { const ir = RX * .45, iry = RY * .72, t = -35 * Math.PI / 180, dx = ir * Math.cos(t), dy = ir * Math.sin(t); return `<path fill-rule="evenodd" fill="${col}" d="M${x - RX} ${y}a${RX} ${RY} 0 1 0 ${2 * RX} 0a${RX} ${RY} 0 1 0 ${-2 * RX} 0Z M${x - dx} ${y - dy}a${ir} ${iry} -35 1 0 ${2 * dx} ${2 * dy}a${ir} ${iry} -35 1 0 ${-2 * dx} ${-2 * dy}Z"/>`; }
/* Tête de note selon la durée : ronde (par défaut), blanche (creuse) ou noire (pleine) ; blanche et noire ont une hampe (dans accord) */
function tete(x, y, col, fig) {
  if (fig !== 'blanche' && fig !== 'noire' && fig !== 'croche') return ronde(x, y, col); // croche : tête pleine, hampe et barre dessinées par le cahier
  const a = RX * .92, b = RY * .8, e = (rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  return `<path transform="rotate(-22 ${x} ${y})" fill-rule="evenodd" fill="${col}" d="${e(a, b)}${fig === 'blanche' ? ' ' + e(a * .8, b * .42) : ''}"/>`;
}
/* La hampe d'un accord (une portée) : vers le haut si les notes sont sous la ligne du milieu */
function hampe(G, arr, cx, c, p, col) {
  const ys = arr.map(n => yDe(G, n.d, c, n.p)), lo = Math.max(...ys), hi = Math.min(...ys), haut = (lo + hi) / 2 > p.bas - 2 * SP + .5; // sur la ligne du milieu ou plus haut : hampe vers le bas
  const x = haut ? cx + RX * .92 - .6 : cx - RX * .92 + .6;
  return `<line x1="${x}" x2="${x}" y1="${haut ? lo : hi}" y2="${haut ? hi - 3.4 * SP : lo + 3.4 * SP}" stroke="${col}" stroke-width="1.15"/>`;
}
function alt(a, x, y, col) { const fs = a === 2 ? SP * 2 : SP * 2.7; return `<text x="${x}" y="${y + (a < 0 ? -SP * .3 : 0)}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="${col}" font-family="${MUS}">${GLYPHE[a]}</text>`; }
const affiche = (n, arm) => { const k = arm.carte[((n.d % 7) + 7) % 7] || 0; return n.acc === k ? null : n.acc; };
function accord(G, notes, cx, c, arm, couleur, fig, aff) { // aff(n) : l'altération à écrire (par défaut : selon l'armure) ; la partition d'impro suit la mesure
  const ecrire = aff || (n => affiche(n, arm));
  let s = '';
  G.portees.forEach(p => {
    const arr = notes.filter(n => porteeDe(n.d, c, n.p) === p.t).map(n => ({ ...n })).sort((a, b) => a.d - b.d);
    let ps = null, pd = false; arr.forEach(n => { n.disp = ps !== null && n.d - ps === 1 && !pd; pd = n.disp; ps = n.d; n.x = cx + (n.disp ? RX * 2 - 1 : 0); });
    const avec = arr.filter(n => ecrire(n) !== null).sort((a, b) => b.d - a.d);
    const ordre = []; let lo = 0, hi = avec.length - 1, haut = true; while (lo <= hi) { ordre.push(avec[haut ? lo++ : hi--]); haut = !haut; }
    const pl = []; ordre.forEach(n => { let k = 0; while (pl.some(q => q.k === k && Math.abs(q.d - n.d) < 6)) k++; pl.push({ d: n.d, k }); n.ac = k; });
    arr.forEach(n => { const col = couleur(n); s += lignesSup(G, n.d, n.x, c, undefined, n.p); const a = ecrire(n); if (a !== null) s += alt(a, cx - RX - 10 - n.ac * 13, yDe(G, n.d, c, n.p), col); s += tete(n.x, yDe(G, n.d, c, n.p), col, fig); });
    if (arr.length && (fig === 'blanche' || fig === 'noire')) s += hampe(G, arr, cx, c, p, couleur(arr[0]));
  });
  return s;
}
const PAS_G = 32;
function gamme(G, notes, x0, c, arm, couleur, plein) { // plein(n) : tête noire (ex. les notes de l'accord dans sa gamme)
  let s = ''; notes.forEach((n, i) => { const x = x0 + i * PAS_G, y = yDe(G, n.d, c); s += lignesSup(G, n.d, x, c); const a = affiche(n, arm); if (a !== null) s += alt(a, x - RX - 9, y, couleur(n)); s += plein && plein(n) ? tete(x, y, couleur(n), 'noire') : ronde(x, y, couleur(n)); });
  return s;
}
function fantomeSVG(G, d, acc, x, c, arm) {
  const y = yDe(G, d, c), a = affiche({ d, acc }, arm);
  return `<g opacity=".55">${lignesSup(G, d, x, c, 'var(--accent)')}${a !== null ? alt(a, x - RX - 9, y, 'var(--accent)') : ''}${ronde(x, y, 'var(--accent)')}</g>`;
}

/* Le cadre d'un système (portées, clés, armure, accolade du piano) de x1 à x2 ; retourne { svg, x } (x = début des notes).
   Mêmes clés et même armure que le Tableau. */
function cadre(G, c, arm, x1, x2) {
  const xCle = x1 + 6, xArm = xCle + 3.4 * SP + 4; let s = '';
  G.portees.forEach(pr => {
    for (let i = 0; i < 5; i++) s += `<line x1="${x1}" x2="${x2}" y1="${pr.bas - i * SP}" y2="${pr.bas - i * SP}" stroke="var(--staff)" stroke-width="1"/>`;
    s += pr.t === 'sol' ? cleSVG('\u{1D11E}', ENC_SOL, xCle, pr.bas, 5.39, -1.63) : cleSVG('\u{1D122}', ENC_FA, xCle, pr.bas, 4.02, 0.46);
    arm.liste.forEach((q, i) => { const d = (q.a > 0 ? POS_DIESE : POS_BEMOL)[q.l] - (pr.t === 'fa' ? 14 : 0); s += alt(q.a, xArm + 4 + i * 9, pr.bas - (d - D0[pr.t]) * SP / 2, 'var(--staff)'); });
  });
  const top = G.portees[0].bas - 4 * SP, bot = G.portees[G.portees.length - 1].bas;
  if (c === 'piano') s += `<line x1="${x1 + 1}" x2="${x1 + 1}" y1="${top}" y2="${bot}" stroke="var(--staff)" stroke-width="1.4"/>`;
  return { svg: s, x: xArm + arm.liste.length * 9 + (arm.liste.length ? 12 : 4), top, bot };
}
/* Transposition */
const TONIQUES = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const transpNote = (n, iv) => T.nomNote(T.transposer(T.lireNote(n), iv));
function transpSymbole(sym, iv) {
  const r = sym.match(/^([A-G](?:bb|b|#|x)?)/); if (!r) return sym;
  let reste = sym.slice(r[1].length), basse = ''; const b = reste.match(/\/([A-G](?:bb|b|#|x)?)$/);
  if (b) { basse = '/' + transpNote(b[1], iv); reste = reste.slice(0, -b[0].length); }
  return transpNote(r[1], iv) + reste + basse;
}
return { SP, RX, RY, MUS, LET, GLYPHE, ALTN, nomDe, encre, ENC_SOL, ENC_FA, cleSVG, armureDe, POS_DIESE, POS_BEMOL, D0, porteeDe, geo, yDe, caser, monter, placerNotes, lignesSup, ronde, tete, alt, affiche, accord, PAS_G, gamme, fantomeSVG, TONIQUES, transpNote, transpSymbole, cadre };
});
