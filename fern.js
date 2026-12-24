// Musik hinter dem Horizont: Jedes ferne Volk hat ein eigenes Tonsystem und eine eigene Art, Lieder zu erfinden, zu verändern und zu spielen.
// Die Daten sehen aus wie in song.js: Lied, Fassung, Note [Stufe, Dauer in Sechzehnteln, Zeichen]. song.js reicht alles mit k > 1 hierher weiter.
const Fern = ((Song, Voelker) => {
  const { rng, mod, sum, isN, cur, strength, MET, haelt } = Song, { path, table, any, wpick, copy, clamp } = Song.lib, lg = q => 1200 * Math.log2(q);
  MET['10/8'] = { bar: 20, grp: [6, 4, 4, 6], seg: 20 }; MET['13/8'] = { bar: 26, grp: [10, 6, 10], seg: 26 }; // 13 = 5 + 3 + 5: drei Gruppen, alle ungerade

  // ---------- Tonsysteme ----------
  // Mitteltönig: elf Quinten zu 696,6 Cent, eine schwebungsfreie große Terz nach je vier. Von Gis nach Es bleibt eine Quinte übrig, 737,6 Cent weit. Sie heult, deshalb heißt sie Wolf
  const MT = []; for (let i = -3; i < 9; i++) MT[mod(i * 7, 12)] = mod(i * lg(5) / 4, 1200);
  const DUR = [0, 2, 4, 5, 7, 9, 11], MOLL = [0, 2, 3, 5, 7, 8, 10], REIN = lg(1.5), quint = i => mod(i * REIN, 1200), DREI = lg(3) / 13;
  const SYS = {
    2: { tempo: [130, 330], n: 5, per: 1200, lo: -2, hi: 8, ax: 3, zeilen: 4, m: [['fünf gleiche Stufen', [0, 240, 480, 720, 960]], ['fünf von sieben gleichen Stufen', [0, 1, 3, 4, 5].map(i => i * 1200 / 7)]] },
    3: { tempo: [215, 420], n: 7, per: 1200, lo: -3, hi: 9, ax: 4, zeilen: 4, m: [['Dur', DUR], ['Moll', MOLL], ['Moll', MOLL]] },
    4: { tempo: [215, 390], n: 7, per: 1200, lo: -2, hi: 8, ax: 4, zeilen: 3, m: [['mixolydisch', [0, 2, 4, -1, 1, 3, -2].map(quint)], ['dorisch', [0, 2, -3, -1, 1, 3, -2].map(quint)], ['phrygisch', [0, -5, -3, -1, 1, -4, -2].map(quint)]] },
    5: { tempo: [130, 235], n: 9, per: lg(3), lo: -2, hi: 10, ax: 7, zeilen: 3, m: [['gerade gesagt', [0, 2, 3, 4, 6, 7, 9, 10, 12].map(i => i * DREI)], ['umgekehrt', [0, 1, 3, 4, 6, 7, 9, 10, 11].map(i => i * DREI)]] },
    6: { tempo: [140, 300], n: 7, per: 1200, lo: -3, hi: 9, ax: 4, zeilen: 4, m: [24, 12, 0, -12, -24].map(x => ['', [0, 200, 350 + x, 500, 700, 850 + x, 1050 + x]]) },
    7: { tempo: [160, 320], n: 12, per: 1200, lo: -7, hi: 16, ax: 7, zeilen: 4, m: [['', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => i * 100)]] }
  };
  const STEP5 = [[0, 2, 3, 4, 6, 7, 9, 10, 12], [0, 1, 3, 4, 6, 7, 9, 10, 11]];
  const KB = [2, 7, 9], pc3 = (mu, m) => m === 2 ? 5 : KB[mu.r % 3]; // Fröstlinge: auf D, G oder A gibt es keinen Wolf. In der Trauer zieht das Lied nach f, dort wohnt er
  const taste = (pc, semi) => MT[mod(pc + semi, 12)] + 1200 * Math.floor((pc + semi) / 12) - MT[pc]; // Cent über dem Grundton pc
  const R4 = [1, 3, 5, 6], M4 = [2, 3, 5], G6 = [[0, 'C'], [7, 'G'], [2, 'D']]; // Nebler: Grundton als Platz in Song.ROOT, Tonart als Platz in Song.MODE
  function pitch(mu, m, d) { const S = SYS[mu.k], o = Math.floor(d / S.n), i = mod(d, S.n), M = S.m[m] || S.m[0]; return o * S.per + (mu.k === 3 ? taste(pc3(mu, m), M[1][i]) : M[1][i]); }
  const MITTE = { 3: 71, 4: 65, 6: 69 };
  function tonic(mu, v) {
    const k = mu.k; if (k === 2) return 62 + [0, 2, -2][mu.r % 3]; if (k === 5) return 57 + [0, 1, 2][mu.r % 3]; if (k === 7) return 62;
    const p = k === 3 ? 69 - MT[9] / 100 + MT[pc3(mu, v.m)] / 100 - 0 : 60 + (k === 4 ? Song.ROOT[R4[mu.r % 4]].p : G6[mu.r % 3][0]); // A bleibt 440
    let s = 0, l = 0; for (const b of v.n) for (const x of b) if (isN(x)) { s += (p + pitch(mu, v.m, x[0]) / 100) * x[1]; l += x[1]; } return p + 12 * Math.round((MITTE[k] - s / Math.max(1, l)) / 12);
  }
  // Der nächste eigene Ton zu einer Höhe in Cent über dem Grundton
  function nah(mu, m, c) { const n = mu.k > 1 ? SYS[mu.k].n : 7, per = mu.k > 1 ? SYS[mu.k].per : 1200, o = Math.floor(c / per); let b = 0, e = 1e9; for (let d = (o - 1) * n; d < (o + 2) * n; d++) { const x = Math.abs(Song.pitch(mu, m, d) - c); if (x < e) { e = x; b = d; } } return [b, e]; }

  const NAMEN = {
    2: [['Zwillingskessel', 'Topfspiel', 'Deckelspiel', 'Große Kessel'], ['kessel', 'topf', 'deckel', 'grosskessel']], 3: [['Gambe', 'Truhenorgel', 'Zapfenspiel', 'Summen durch den Schal'], ['gambe', 'orgel', 'zapfen', 'summen']],
    4: [['Rufen', 'Muschelhorn', 'Lange Röhre', 'Glocke im Nebel'], ['rufer', 'muschel', 'rohr', 'boje']], 5: [['Dreikantrohr', 'Dreisaiter', 'Spitzglocken', 'Winkelorgel'], ['kant', 'dreisait', 'spitz', 'winkel']],
    6: [['Sandflöte', 'Kniegeige', 'Schwirrsaite', 'Halbe Stimme'], ['sandfl', 'knie', 'schwirr', 'halb']], 7: [['Spieluhr', 'Waagschalen', 'Metallstäbe', 'Pendelpfeife'], ['spieluhr', 'schalen', 'metall', 'pendel']] };
  for (const k in NAMEN) { Song.INS[k] = NAMEN[k][0]; Song.KEY[k] = NAMEN[k][1]; }

  // ---------- Handgriffe an einer Melodie ----------
  const all = v => { const o = []; v.n.forEach((b, i) => b.forEach((x, j) => o.push({ x, b: i, j }))); return o; }, noten = v => all(v).filter(q => isN(q.x)), last = v => { const a = noten(v); return a[a.length - 1]; };
  const gaps = v => all(v).filter(q => q.x[2] === 't').length, LO = k => SYS[k].lo, HI = k => SYS[k].hi;
  function tidy(v, k) { const n = SYS[k].n; for (const { x } of all(v).concat((v.u || []).map(x => ({ x })))) if (x[0] !== null) { while (x[0] > HI(k)) x[0] -= n; while (x[0] < LO(k)) x[0] += n; } }
  const home = (v, k) => { const z = last(v); if (z) { z.x[0] = z.x[0] > SYS[k].n / 2 ? SYS[k].n : 0; if (z.x[2] === '+' || z.x[2] === '-') z.x.splice(2, 1); } };
  const refit = (bars, ds) => { if (!ds.length) return; const m = bars.flat().filter(isN); m.forEach((x, i) => { x[0] = ds[Math.min(ds.length - 1, Math.floor(i * ds.length / m.length))]; }); };
  // Ein fremdes Lied mit eigenen Ohren gehört: jeder Ton rutscht auf den nächsten, den es hier gibt
  const gehoert = (from, v, mu, m) => v.n.flat().filter(isN).map(x => nah(mu, m, Song.pitch(from, v.m, x[0]) + (x[2] === '+' ? 100 : x[2] === '-' ? -100 : 0))[0]);
  const starts = b => { let p = 0; return b.map(x => { const a = p; p += x[1]; return a; }); };

  const OP = {
    umkehren(v, k) { for (const { x } of all(v)) if (x[0] !== null) x[0] = SYS[k].ax - x[0]; tidy(v, k); home(v, k); },
    rueckwaerts(v, k) { const a = noten(v), d = a.map(q => q.x[0]).reverse(); a.forEach((q, i) => { q.x[0] = d[i]; }); home(v, k); },
    tauschen(v, k) { const h = v.n.length / 4; if (h !== Math.floor(h)) return OP.umkehren(v, k); const z = [0, 1, 2, 3].map(i => v.n.slice(i * h, i * h + h)); v.n = [z[1], z[0], z[3], z[2]].flat(); home(v, k); }, // wer aufhörte, fängt jetzt an
    dunkler(v, k) { v.m = Math.min(SYS[k].m.length - 1, v.m + 1); }, heller(v) { v.m = Math.max(0, v.m - 1); }, wolf(v) { v.m = 2; },
    pause(v, k, R) { if (gaps(v) > 1) return false; const e = last(v), a = noten(v).filter(q => q.x !== e.x && q.b > 0 && q.x[1] >= 2 && q.x[1] <= 12 && !(v.n[q.b][q.j - 1] && v.n[q.b][q.j - 1][0] === null)); if (!a.length) return false; const w = q => q.x[0] + strength(v.b, sum(v.n[q.b].slice(0, q.j))) * .8, hi = Math.max(...a.map(w)), q = any(R, a.filter(q => w(q) >= hi - 1.5)); q.x[0] = null; q.x[2] = 't'; return true; },
    klatschen(v) { const q = all(v).find(q => q.x[2] === 't'); if (q) q.x[2] = 'x'; return !!q; },
    wellen(v, k, R) { const t = Math.min(v.n.length - 2, any(R, [2, 5])), b = v.n[t], n = SYS[k].n; if (!b) return; const full = sum(b), l = full % 4 ? 2 : 4, a = any(R, [0, 2]), f = n === 5 ? [0, 1, 3, 4, 3, 1, 0, 2] : [0, 2, 4, 6, 4, 2, 1, 3], o = []; let p = 0, i = 0; while (p < full) { const d = Math.min(l, full - p); o.push([a + f[i++ % 8], d]); p += d; } v.n[t] = o; tidy(v, k); },
    fremd(v, k, R) { const e = last(v), a = noten(v).filter(q => !q.x[2] && q.x !== e.x && q.x[1] >= 2 && mod(q.x[0], SYS[k].n)); if (!a.length) return false; any(R, a).x[2] = any(R, ['+', '-']); return true; }, // ein Ton, den es hier gar nicht gibt
    fanfare(v, k) { const b = v.n[0], w = sum(b), n = SYS[k].n, q = Math.round(w / 16) * 4 || 4, r = [[0, q], [k === 2 ? 3 : k === 5 ? 4 : 4, q]], l = w - 2 * q; v.n[0] = l >= 6 ? [...r, [n, l]] : [[0, q], [n, w - q]]; },
    anfang(v, k, R, o, mu) { const q = mu.h.slice().reverse().find(x => !(x.f || '').includes('K') && x.b === v.b); if (q) v.n[0] = copy(q.n[0]); },
    tier(v) { const b = v.n[2], q = b && b.find(isN); if (q) q[2] = '~'; },
    amen(v) { const L = v.n.length; v.n[L - 1] = [[0, sum(v.n[L - 1])]]; v.s *= 1.2; },
    schluss(v, k) { const z = last(v), a = SYS[k].ax; if (z) z.x[0] = mod(z.x[0], SYS[k].n) === 0 ? a : mod(z.x[0], SYS[k].n) === a ? (k === 2 ? 1 : 2) : 0; },
    marsch(v, k) { v.n.forEach((b, i) => { for (let j = b.length - 1; j >= 0; j--) { const x = b[j]; if (x[0] !== null && !x[2] && x[1] === 4 && i !== v.n.length - 1 && b.length < 7 && strength(v.b, sum(b.slice(0, j))) >= 2) b.splice(j, 1, [x[0], 3], [x[0], 1]); } }); v.s *= .86; },
    gewohnt(v, k, R, o, mu) { v.s = Math.round((v.s + mu.h[0].s * 2) / 3); }, langsam(v) { v.s *= 1.14; }, schnell(v) { v.s *= .88; },
    rund(v, k, R) { const t = v.n.length > 6 ? 4 : 2, w = sum(v.n[t]), c = any(R, [1, 2]), l = w % 4 ? 2 : 4, m = Math.ceil(w / l); if (m > 13) return; v.n[t] = Array.from({ length: m }, (_, i) => [c + Math.round(Math.sin(i / (m - 1) * Math.PI) * 3), i < m - 1 ? l : w - l * (m - 1)]); }, // eine runde Rübe
    oktave(v, k, R) { const n = SYS[k].n, t = any(R, v.n.map((_, i) => i).slice(1, -1)), b = v.n[t], hi = Math.max(...b.filter(isN).map(x => x[0]), 0), s = hi > n * .4 ? -n : n; b.forEach(x => { if (x[0] !== null) x[0] += s; }); tidy(v, k); return true; },
    versetzen(v, k, R) { const c = v.n.map((b, i) => i).filter(i => i && i < v.n.length - 1 && isN(v.n[i][0]) && v.n[i][0][1] >= 4); if (!c.length) return false; const b = v.n[any(R, c)]; b[0][1] -= 2; b.unshift([null, 2]); return true; },
    hoch(v, k) { const a = noten(v), hi = Math.max(...a.map(q => q.x[0])); if (hi >= HI(k)) return false; a.filter(q => q.x[0] === hi).pop().x[0]++; return true; },
    schieben(v, k, R) { const e = last(v), A = noten(v), c = A.map((q, i) => i).filter(i => i && i < A.length - 1 && A[i].x !== e.x && !A[i].x[2]); for (let t = 0; t < 14 && c.length; t++) { const i = any(R, c), d = A[i].x[0], z = d + any(R, [-2, -1, 1, 2]); if (z < LO(k) || z > HI(k) || Math.abs(z - A[i - 1].x[0]) > 4 || Math.abs(z - A[i + 1].x[0]) > 4 || (z === A[i - 1].x[0] && z === A[i + 1].x[0])) continue; const same = JSON.stringify(v.n[A[i].b]); A[i].x[0] = z; v.n.forEach((b, j) => { if (j !== A[i].b && JSON.stringify(b) === same) b[A[i].j][0] = z; }); return true; } return false; },
    zieren(v, k, R) { const e = last(v); let n = 0; for (let t = 0; t < 14 && n < 2; t++) { const a = noten(v).filter(q => !q.x[2] && q.x !== e.x && q.x[1] >= 4 && v.n[q.b].length < 8); if (!a.length) break; const q = any(R, a), b = v.n[q.b], [d, l] = q.x, nx = b[q.j + 1]; if (nx && nx[0] !== null && Math.abs(nx[0] - d) === 2) b.splice(q.j, 1, [d, l - 2], [(d + nx[0]) / 2, 2]); else b.splice(q.j, 1, [d, l - 2], [clamp(d + any(R, [1, 1, -1]), LO(k), HI(k)), 2]); n++; } return n > 0; },
    weglassen(v, k, R) { if (noten(v).length < SYS[k].zeilen * 4) return false; let n = 0; for (let t = 0; t < 16 && n < 2; t++) { const i = Math.floor(R() * v.n.length), b = v.n[i]; if (b.length < 3) continue; const j = 1 + Math.floor(R() * (b.length - 1)); if (!isN(b[j]) || !isN(b[j - 1]) || b[j][2] || (i === v.n.length - 1 && j === b.length - 1)) continue; const l = b[j - 1][1] + b[j][1]; if (![4, 6, 8, 10, 12, 16].includes(l) || strength(v.b, sum(b.slice(0, j))) > 1) continue; b[j - 1][1] = l; b.splice(j, 1); n++; } return n > 0; },
    fremderSchluss(v, k, R, o, mu) { const s = o.from && cur(o.from); if (!s) return; refit(v.n.slice(-2), gehoert(o.from, { ...s, n: s.n.slice(-2) }, mu, v.m)); tidy(v, k); home(v, k); },
    tausch(v, k, R, o, mu) { const s = o.from && cur(o.from), t = v.n.length > 6 ? 5 : 2; if (!s) return; const i = Math.min(s.n.length - 1, any(R, [1, 2, 3])); refit([v.n[t]], gehoert(o.from, { ...s, n: [s.n[i]] }, mu, v.m)); tidy(v, k); },
    anfangvon(v, k, R, o, mu) { const s = o.from && cur(o.from); if (!s) return false; const h = Math.max(1, Math.round(v.n.length / SYS[k].zeilen)); refit(v.n.slice(0, h), gehoert(o.from, { ...s, n: s.n.slice(0, Math.max(1, Math.round(s.n.length / 4))) }, mu, v.m)); tidy(v, k); }, // ein Anfang übers Meer
    // Die Gerechten rechnen mit der ganzen Reihe: v.z = { r zwölf Töne, d Dauern, l übersprungene, x geklopfte, p Platz in der Mitte }
    r_umkehren(v) { v.z.r = v.z.r.map(d => 7 - d); }, r_tauschen(v, k, R) { for (let i = 0; i < 2; i++) { const a = Math.floor(R() * 12), b = mod(a + 1 + Math.floor(R() * 3), 12), r = v.z.r; [r[a], r[b]] = [r[b], r[a]]; } lage(v.z.r); }, r_drehen(v, k, R) { const n = 1 + Math.floor(R() * 11); v.z.r = [...v.z.r.slice(n), ...v.z.r.slice(0, n)]; lage(v.z.r); },
    r_neu(v, k, R) { v.z.r = reihe(R); }, r_fehlt(v, k, R) { const z = v.z; if (z.l.length > 1) return false; const c = [2, 3, 4, 5, 6, 7, 8, 9].filter(i => !z.l.includes(i) && !z.x.includes(i)); z.l.push(any(R, c)); }, r_klopfen(v) { const z = v.z; if (!z.l.length) return false; z.x.push(z.l.shift()); }, r_wieder(v) { if (v.z.l.length) v.z.l.pop(); },
    r_platz(v) { if (v.z.p) return false; v.z.p = 1; }, r_gleich(v) { v.z.d = takt7(v.b).gleich.map(b => b.slice()); }, r_rhythmus(v, k, R) { v.z.d = [any(R, takt7(v.b).m).slice(), any(R, takt7(v.b).m).slice()]; }, r_hoeher(v, k, R) { const n = any(R, [1, 2, 3, 5]); v.z.r = v.z.r.map(d => d + n); lage(v.z.r); }, r_sprung(v, k, R) { const i = 1 + Math.floor(R() * 10), r = v.z.r; r[i] += r[i] > 4 ? -12 : 12; },
    r_gerecht(v, k, R, o) { const s = o.from && cur(o.from); if (s) v.z.r = gerecht(gehoert(o.from, s, { k: 7, r: 0 }, 0)); }
  };
  const DO = {
    streit: [['umkehren']], traum: [['rueckwaerts', 'langsam']], sturm: [['wellen']], tod: [['pause', 'dunkler'], 'T'], licht: [['heller', 'gewohnt'], '-T'], luecke: [['klatschen']], fremder: [['fremd']], koenig: [['fanfare'], 'K'], topf: [['anfang'], '-K'], tier: [['tier'], 'Z'],
    glaube: [['amen'], 'G'], spaltung: [['schluss']], hochzeit: [[]], zwei: [['heller']], krieg: [['marsch', 'dunkler'], 'M'], frieden: [['heller', 'langsam'], '-M'], ernte: [['rund', 'heller'], 'F'], dunkel: [['dunkler']], strandgut: [['oktave']], versungen: [['schieben']], kinder: [['schnell', 'schieben']],
    verloren: [['weglassen']], verziert: [['zieren']], hoch: [['hoch']], leer: [['fremderSchluss', 'dunkler']], not: [['langsam', 'dunkler']], zank: [['versetzen']], fest: [['heller', 'schnell'], 'F'], markt: [['tausch']], verstimmt: [['schieben', 'schieben']], schiff: [['anfangvon']] };
  const EIGEN = {
    2: { streit: [['tauschen']] }, 3: { dunkel: [['wolf']], krieg: [['marsch', 'wolf'], 'M'] }, 4: { sturm: [['wellen'], 'W'] }, 5: { streit: [['rueckwaerts']] }, 6: { hoch: [['heller']], koenig: [['fanfare', 'heller'], 'K'] },
    7: { streit: [['r_umkehren']], traum: [['r_drehen', 'langsam']], sturm: [['r_tauschen']], tod: [['r_fehlt'], 'T'], licht: [['gewohnt'], '-T'], luecke: [['r_klopfen']], fremder: [['r_neu']], koenig: [['r_drehen'], 'K'], topf: [['r_drehen'], '-K'], tier: [['r_sprung'], 'Z'], glaube: [['r_platz'], 'G'], spaltung: [['r_hoeher']], zwei: [['r_hoeher']],
      krieg: [['r_gleich', 'schnell'], 'M'], frieden: [['r_rhythmus', 'langsam'], '-M'], ernte: [['langsam'], 'F'], dunkel: [['r_umkehren']], strandgut: [['r_platz']], versungen: [['r_tauschen']], kinder: [['schnell', 'r_tauschen']], verloren: [['r_fehlt']], verziert: [['r_sprung']], hoch: [['r_hoeher']], leer: [['r_gerecht']], not: [['r_gleich', 'schnell']], zank: [['r_tauschen']], fest: [['schnell'], 'F'], markt: [['r_gerecht']], verstimmt: [['r_tauschen']], schiff: [['r_gerecht']] } };
  const tun = (k, kind) => (EIGEN[k] || {})[kind] || DO[kind];

  // ---------- Lieder erfinden ----------
  // cells: Dauern je Takt, negativ = Pause. tg: gewünschte Höhe über die Zeile, W: Gewicht je Stufe, STEPS: Preis je Schrittweite
  function zeile(R, k, b, cells, o) {
    const S = SYS[k], D = Array.from({ length: S.hi - S.lo + 1 }, (_, i) => S.lo + i), P = []; cells.forEach((c, i) => { let p = 0; for (const q of c) { const l = Math.abs(q); if (q > 0) P.push({ l, st: strength(b, p), u: (i + p / MET[b].bar) / cells.length, i, p }); p += l; } });
    if (o.fx !== undefined) P[P.length - 1].fx = o.fx; if (o.an !== undefined) P[0].fx = o.an; const c = o.ctx || [];
    const ds = path(P, D, (z, q) => R() * (o.w ?? 1.6) + o.W(q, z) * (z.st >= 2 || z.l >= 8 ? 2 : z.st ? 1.3 : .7) + Math.abs(q - o.tg(z.u)) * (o.zug ?? .3), (z, y, p, q) => (o.S[Math.abs(q - p)] ?? 6) + (z.l <= 2 && Math.abs(q - p) > 2 ? 1 : 0), o.T, c[0], c[1]);
    let j = 0; return cells.map(c => c.map(q => q > 0 ? [ds[j++], q] : [null, -q]));
  }
  const TRI = {}; for (const k in SYS) { const S = SYS[k]; TRI[k] = table(Array.from({ length: S.hi - S.lo + 1 }, (_, i) => S.lo + i), (o, p, q) => { const w = p - o, v = q - p, a = Math.abs(v); return (o === q && a ? .6 : o === p && !a ? 1.4 : 0) + (Math.abs(w) > 2 ? (Math.sign(v) === Math.sign(w) && a > 1 ? 2 : a === 1 && v * w < 0 ? -.3 : 0) : 0); }); }
  const ende = bs => { const f = bs.flat().filter(isN).map(x => x[0]); return [f[f.length - 2], f[f.length - 1]]; }, bogen = (a, t, e, m = .5) => u => u < m ? a + (t - a) * u / m : t + (e - t) * (u - m) / (1 - m);
  const pf = (R, kopf, h, k, b, cells) => { // Anfang eines alten Lieds, im neuen Rhythmus
    const src = kopf.n.slice(0, h).flat().filter(isN).map(x => x[0]); if (kopf.b === b) return copy(kopf.n.slice(0, h)).map(q => q.map(x => [x[0], x[1]])); const m = cells.flat().filter(l => l > 0).length; let i = 0; return cells.map(c => c.map(l => l > 0 ? [src[Math.min(src.length - 1, Math.floor(i++ * src.length / m))], l] : [null, -l])); };
  const Z = { // Rhythmuszellen: m Motiv, h Halbschluss, e Ende
    2: { '4/4': { m: [[[4, 4, 4, 4], 3], [[8, 4, 4], 3], [[4, 4, 8], 2], [[4, 2, 2, 4, 4], 3], [[4, 4, 4, 2, 2], 2], [[4, 8, 4], 2]], h: [[[8, 8], 3], [[4, 4, 8], 2]], e: [[[16], 3], [[4, 12], 1]] }, '6/4': { m: [[[8, 8, 8], 2], [[4, 4, 8, 4, 4], 3], [[8, 4, 4, 8], 3], [[4, 4, 4, 4, 8], 2]], h: [[[8, 16], 2], [[4, 4, 16], 2]], e: [[[24], 1]] } },
    3: { '3/4': { m: [[[4, 6, 2], 4], [[4, 8], 2], [[4, 4, 4], 2], [[6, 2, 4], 3], [[4, 4, 2, 2], 2]], h: [[[4, 8], 2], [[8, 4], 1], [[12], 1]], e: [[[12], 1]], v: [[[4, 6, 2], 2], [[4, 4, 4], 2], [[2, 2, 4, 4], 1]] }, '4/4': { m: [[[8, 4, 4], 4], [[6, 2, 4, 4], 3], [[4, 4, 4, 4], 2], [[8, 6, 2], 3], [[4, 4, 6, 2], 2]], h: [[[8, 8], 2], [[4, 4, 8], 2], [[12, 4], 1]], e: [[[16], 1]], v: [[[8, 6, 2], 2], [[4, 4, 4, 4], 2], [[6, 2, 6, 2], 1]] } },
    4: { '3/2': { m: [[[8, 4, 4, 8], 3], [[4, 4, 4, 4, 8], 3], [[12, 4, 8], 3], [[8, 8, 4, 4], 2], [[4, 4, 8, 4, 4], 2]], h: [[[8, 8, -8], 3], [[4, 4, 8, -8], 3], [[16, -8], 2]], e: [[[8, 16], 2], [[4, 4, 16], 2]] } },
    6: { '10/8': { m: [[[6, 4, 4, 6], 3], [[4, 2, 4, 4, 6], 3], [[4, 2, 4, 2, 2, 6], 2], [[6, 2, 2, 4, 6], 2], [[2, 4, 4, 4, 4, 2], 2]], h: [[[6, 4, 10], 3], [[10, -10], 1], [[4, 2, 4, -10], 2]], e: [[[6, 14], 2], [[10, 10], 1], [[20], 1]] } } };
  const G10 = [[[10], 1], [[6, 4], 3], [[4, 6], 3], [[4, 4, 2], 2], [[2, 2, 6], 2], [[2, 4, 4], 1]], G6z = [[[6], 3], [[4, 2], 2], [[2, 4], 1], [[2, 2, 2], 1]];
  const GRUND5 = ['000996000', '003776000', '007336000', '000a77000', '000336000', '009936000'].map(s => [...s].map(c => parseInt(c, 16))); // Grundtöne je Taktgruppe, als Dreizehntel
  const dreiklang = (m, r) => { const S = STEP5[m], hat = x => S.includes(mod(x, 13)); return hat(r + 6) && hat(r + 10) ? [r, r + 6, r + 10] : hat(r + 4) && hat(r + 7) ? [r, r + 4, r + 7] : null; }; // 3 : 5 : 7, sonst 5 : 7 : 9
  const stufe5 = (m, x) => STEP5[m].indexOf(mod(x, 13)) + 9 * Math.floor(x / 13);
  // Die Reihe: zwölf Töne, jeder einmal. Oft ist die zweite Hälfte der Krebs der umgekehrten ersten
  function lage(r) { let vor = null; for (let i = 0; i < 12; i++) { const p = mod(r[i], 12); let b = p, c = 1e9; for (const o of [-12, 0, 12]) { const q = p + o; if (q < -6 || q > 15) continue; const l = vor === null ? Math.abs(q - 4) : Math.abs(q - vor) + (Math.abs(q - vor) > 7 ? 4 : 0) + Math.abs(q - 5) * .35; if (l < c) { c = l; b = q; } } r[i] = b; vor = b; } return r; }
  function reihe(R) {
    let best = null, bc = 1e9; for (let t = 0; t < 60; t++) {
      const r = []; if (R() < .65) { const c = 1 + 2 * Math.floor(R() * 6), rest = [...Array(12).keys()]; for (let i = 0; i < 6; i++) { const x = any(R, rest); r.push(x); for (const y of [x, mod(c - x, 12)]) rest.splice(rest.indexOf(y), 1); } for (let i = 5; i >= 0; i--) r.push(mod(c - r[i], 12)); } else { const rest = [...Array(12).keys()]; while (rest.length) r.push(rest.splice(Math.floor(R() * rest.length), 1)[0]); }
      const iv = r.slice(1).map((x, i) => { const d = mod(x - r[i], 12); return Math.min(d, 12 - d); }); let c = 0; iv.forEach((x, i) => { c += [0, .4, .7, 0, 0, .3, 2.2][x]; if (i && x === iv[i - 1]) c += x === 1 ? 1.6 : .8; }); c += (new Set(iv).size < 4 ? 2 : 0) + R(); lage(r); for (let i = 2; i < 12; i++) if (Math.sign(r[i] - r[i - 1]) === Math.sign(r[i - 1] - r[i - 2])) c += .18; c += Math.max(0, Math.max(...r) - Math.min(...r) - 15) * .8; if (c < bc) { bc = c; best = r; } }
    return best;
  }
  function gerecht(ds) { const da = new Set(), r = []; for (const d of ds) { if (r.length === 12) break; let b = null; for (let e = 0; e < 7 && b === null; e++) for (const s of [1, -1]) { const x = mod(d + e * s, 12); if (!da.has(x)) { b = x; break; } } da.add(b); r.push(b); } for (let i = 0; i < 12; i++) if (!da.has(i)) r.push(i); return lage(r); } // Wer schon dran war, muss den Nächsten vorlassen
  const T7 = { '6/4': { m: [[4, 4, 4, 4, 4, 4], [8, 4, 4, 2, 2, 4], [6, 2, 4, 4, 4, 4], [4, 8, 2, 2, 4, 4], [6, 2, 4, 8, 2, 2], [4, 4, 8, 2, 2, 4]], gleich: [[4, 4, 4, 4, 4, 4], [4, 4, 4, 4, 4, 4]] }, '5/4': { m: [[4, 4, 2, 2, 4, 4], [6, 2, 4, 4, 2, 2], [4, 2, 2, 4, 4, 4], [8, 2, 2, 4, 2, 2], [4, 4, 4, 2, 2, 4]], gleich: [[4, 4, 4, 4, 2, 2], [2, 2, 4, 4, 4, 4]] } }, takt7 = b => T7[b] || T7['6/4'];
  // Aus der Reihe das ganze Lied: Reihe, Umkehrung, dann beides von hinten. Es liest sich vorwärts wie rückwärts
  function bau(v) {
    const { r, d, l, x, p } = v.z, ax = r[11] * 2 > 12 ? r[11] + r[0] - 1 : r[11] + r[0] + 1, um = r.map(q => ax - q); const shift = um.reduce((s, q) => s + q, 0) / 12 > 9 ? -12 : um.reduce((s, q) => s + q, 0) / 12 < -1 ? 12 : 0;
    const zwei = ds => { let i = 0; return d.map(b => b.map(l2 => { const n = i++; return l.includes(n) ? [null, l2, 't'] : x.includes(n) ? [0, l2, 'x'] : [ds[n] > 16 ? ds[n] - 12 : ds[n] < -7 ? ds[n] + 12 : ds[n], l2]; })); }, a = zwei(r), b = zwei(um.map(q => q + shift)), rev = bs => bs.slice().reverse().map(q => q.slice().reverse().map(n => n.slice()));
    v.n = [...a, ...b, ...(p ? [[[null, MET[v.b].bar]]] : []), ...rev(b), ...rev(a)]; return v;
  }

  const SING = {
    2(R, kopf) { // eine Runde aus zwei Kreisen; schwer ist nicht der Anfang, sondern das Ende, auf dem der große Kessel schlägt
      const b = wpick(R, [['4/4', 4], ['6/4', 1.2]]), X = Z[2][b], W = q => [0, .7, .5, .1, .7][mod(q, 5)], o = { W, S: [1.1, 0, .35, 1.2, 2.4, 2.2], T: TRI[2] }, r1 = wpick(R, X.m), r2 = wpick(R, X.m), r3 = wpick(R, X.m), s0 = any(R, [0, 0, 3]);
      const A = kopf ? pf(R, kopf, 2, 2, b, [r1, r2]) : zeile(R, 2, b, [r1, r2], { ...o, tg: bogen(s0, 4, 3), an: s0 }), B = zeile(R, 2, b, [r1, wpick(R, X.h)], { ...o, tg: bogen(3, 3, 1), fx: any(R, [1, 3, 3]), ctx: ende(A) }), C = zeile(R, 2, b, [r3, r2], { ...o, tg: bogen(5, 7, 4), ctx: ende(B) }), E = zeile(R, 2, b, [r1, wpick(R, X.e)], { ...o, tg: bogen(4, 2, 0), fx: 0, ctx: ende(C) });
      return { n: [...A, ...B, ...C, ...E], m: 0, b, s: b === '4/4' ? 205 + R() * 40 : 195 + R() * 35 };
    },
    3(R, kopf) { // Sarabande oder Pavane: gemessene Schritte, Verbeugung, Halbschluss, Verbeugung, Schluss
      const m = R() < .55 ? 0 : 1, b = wpick(R, [['3/4', 3], ['4/4', 2]]), X = Z[3][b], plan = any(R, m ? [[0, 4, 5, 4, 0, 3, 4, 0], [0, 6, 2, 4, 5, 3, 4, 0], [0, 3, 0, 4, 2, 6, 4, 0]] : [[0, 3, 4, 0, 5, 3, 4, 0], [0, 4, 5, 4, 3, 0, 4, 0], [0, 5, 3, 4, 0, 1, 4, 0]]);
      const mk = at => (q, z) => { const c = mod(q - plan[at + z.i], 7); return c === 0 || c === 2 || c === 4 ? 0 : z.st ? 2 : .35; }, o = { S: [.9, 0, .4, .9, 1.1, 1.8, 5, 1.6], T: TRI[3], w: 1.4 }, r1 = wpick(R, X.m), r2 = wpick(R, X.m), s0 = any(R, [0, 2, 4]);
      const A = kopf ? pf(R, kopf, 2, 3, b, [r1, r2]) : zeile(R, 3, b, [r1, r2], { ...o, W: mk(0), tg: bogen(s0, 4, 3) }), B = zeile(R, 3, b, [r1, wpick(R, X.h)], { ...o, W: mk(2), tg: bogen(4, 5, 2), fx: any(R, [1, 1, 6]), ctx: ende(A) }), C = zeile(R, 3, b, [r1, r2], { ...o, W: mk(4), tg: bogen(5, 7, 5), ctx: ende(B) }), E = zeile(R, 3, b, [wpick(R, X.v), wpick(R, X.e)], { ...o, W: mk(6), tg: bogen(4, 2, 0), fx: 0, ctx: ende(C) });
      return { n: [...A, ...B, ...C, ...E], m, b, s: b === '3/4' ? 300 + R() * 60 : 245 + R() * 45 };
    },
    4(R, kopf) { // drei Rufe in den Nebel, danach jedes Mal warten
      const b = '3/2', X = Z[4][b], o = { W: q => [0, .6, .5, .2, 0, .7, .5][mod(q, 7)], S: [.35, 0, .5, .9, .8, 2, 4, 2], T: TRI[4], w: 1.3, zug: .4 }, r1 = wpick(R, X.m), r2 = wpick(R, X.m);
      const A = kopf ? pf(R, kopf, 2, 4, b, [r1, wpick(R, X.h)]) : zeile(R, 4, b, [r1, wpick(R, X.h)], { ...o, tg: bogen(1, 4, 3, .35), an: any(R, [0, 0, 1]), fx: any(R, [3, 4, 1]) }), B = zeile(R, 4, b, [r2, wpick(R, X.h)], { ...o, tg: bogen(5, 7, 4, .4), fx: any(R, [4, 4, 2]), ctx: ende(A) }), E = zeile(R, 4, b, [r1, wpick(R, X.e)], { ...o, tg: bogen(5, 3, 0, .4), fx: 0, ctx: ende(B) });
      return { n: [...A, ...B, ...E], m: R() < .5 ? 1 : 0, b, s: 285 + R() * 50 };
    },
    5(R, kopf) { // drei Zeilen über demselben Grund: Fängt jede Stimme eine Zeile später an, passt alles übereinander. Die Schlüsse sind Grundton, 5/3 und 7/3, zusammen ein Klang
      const b = '13/8', m = 0, g = any(R, GRUND5), zg = () => [...wpick(R, G10), ...wpick(R, G6z), ...wpick(R, G10)], r1 = zg(), r2 = zg(), hz = () => [...any(R, [[10], [6, 4]]), 6, -10], ez = [...any(R, [[10], [6, 4]]), 16], ton = r => dreiklang(m, r).map(x => stufe5(m, x) % 9);
      const mk = (q, z) => { const c = ton(g[z.i * 3 + (z.p < 10 ? 0 : z.p < 16 ? 1 : 2)]); return c.includes(mod(q, 9)) ? 0 : z.st ? 2.2 : z.l > 4 ? 1.2 : .3; }, o = { W: mk, S: [.8, 0, .25, .7, .9, 1.4, 2, 2.2, 3, 1.8], T: TRI[5], zug: .34 };
      const A = kopf ? pf(R, kopf, 3, 5, b, [r1, r2, hz()]) : zeile(R, 5, b, [r1, r2, hz()], { ...o, tg: bogen(0, 4, 3), an: 0, fx: 4 }), B = zeile(R, 5, b, [r1, r2, hz()], { ...o, tg: bogen(5, 9, 7), fx: 7, ctx: ende(A) }), E = zeile(R, 5, b, [r2, r1, ez], { ...o, tg: bogen(6, 3, 0), fx: 0, ctx: ende(B) });
      return { n: [...A, ...B, ...E], m, b, s: 165 + R() * 30 };
    },
    6(R, kopf) { // fängt an, hält inne, fängt noch einmal an
      const b = '10/8', X = Z[6][b], o = { W: q => [0, .5, .1, .5, 0, .6, .5][mod(q, 7)], S: [.9, 0, .4, 1.1, 1.3, 2.4, 5, 2], T: TRI[6] }, a = any(R, [[4, 2, 4], [6, 4], [2, 2, 2, 4], [4, 2, 2, 2]]), r2 = wpick(R, X.m), r3 = wpick(R, X.m), s0 = any(R, [0, 1, 4]);
      const auf = zeile(R, 6, b, [[...a, ...any(R, [[4, 6], [4, 4, 2], [10]])]], { ...o, tg: bogen(s0, 3, 2), an: s0 })[0], halt = [...copy(auf.slice(0, a.length)), [null, 10]], A = kopf ? pf(R, kopf, 2, 6, b, [[...a, -10], [...a, 4, 6]]) : [halt, auf];
      const B = zeile(R, 6, b, [r2, wpick(R, X.h)], { ...o, tg: bogen(3, 4, 1), fx: any(R, [1, 4, 3]), ctx: ende(A) }), C = zeile(R, 6, b, [r3, r2], { ...o, tg: bogen(4, 7, 5), ctx: ende(B) }), E = zeile(R, 6, b, [r3, wpick(R, X.e)], { ...o, tg: bogen(4, 2, 0), fx: 0, ctx: ende(C) });
      return { n: [...A, ...B, ...C, ...E], m: 2, b, s: 185 + R() * 45 };
    },
    7(R, kopf) { const b = kopf && T7[kopf.b] ? kopf.b : wpick(R, [['6/4', 3], ['5/4', 2]]), X = T7[b], r = reihe(R); if (kopf && kopf.z) { const h = kopf.z.r.slice(0, 5).map(x => mod(x, 12)), rest = r.map(x => mod(x, 12)).filter(x => !h.includes(x)); r.splice(0, 12, ...h, ...rest); lage(r); } return bau({ z: { r, d: [any(R, X.m).slice(), any(R, X.m).slice()], l: [], x: [], p: 0 }, m: 0, b, s: 215 + R() * 50 }); }
  };
  function richter(v, k) { // Umfang, ein Höhepunkt, wenig Stillstand, genug verschiedene Töne
    if (k === 7) return 0; const d = noten(v).map(q => q.x[0]), hi = Math.max(...d), lo = Math.min(...d), ziel = { 2: 7, 3: 8, 4: 7, 5: 10, 6: 8 }[k]; let c = Math.abs(hi - lo - ziel) * .7, top = 0, same = 0, leap = 0, run = 0;
    d.forEach((x, i) => { if (x === hi && d[i - 1] !== hi) top++; if (i) { const a = Math.abs(x - d[i - 1]); if (!a) { same++; run++; if (run > 2 && k !== 4) c += 1.5; } else run = 0; if (a > 3) leap++; } }); return c + Math.max(0, top - 2) * 1.1 + Math.max(0, same - (k === 4 ? 6 : 4)) * .6 + Math.max(0, leap - 5) * .7 + (new Set(d.map(x => mod(x, SYS[k].n))).size < Math.min(6, SYS[k].n) ? 2 : 0);
  }
  function invent(k, R, kopf) { let best = null, bc = 1e9; for (let i = 0; i < (k === 7 ? 1 : 14); i++) { const v = SING[k](R, kopf), c = richter(v, k) + R() * .5; if (c < bc) { bc = c; best = v; } } best.s = Math.round(best.s); best.u = []; return best; }

  // ---------- Grund und Strophe ----------
  const PRON = { m: { er: 'er', Er: 'Er', ihm: 'ihm', ihn: 'ihn', sein: 'sein', seinen: 'seinen' }, f: { er: 'sie', Er: 'Sie', ihm: 'ihr', ihn: 'sie', sein: 'ihr', seinen: 'ihren' } };
  const WIE = { eng: 'erst', alt: 'erst', geerbt: 'erst', traum: 'dunkel', luecke: 'licht', topf: 'licht', spaltung: 'glaube', leer: 'tod', fest: 'ernte', krieg: 'streit', frieden: 'hochzeit', zwei: 'hochzeit', flasche: 'strandgut', wieder: 'strandgut' }; // sonst bleibt die Strophe, wie sie war
  function words(k, kind, R, o, mu) {
    const w = Voelker[k].lied.w[kind] || Voelker.lied[kind] || Voelker.lied.alt, t = Voelker[k].lied.t, put = s => s.replace(/\{(\w+)\}/g, (_, q) => (PRON[o.s] || PRON.m)[q] ?? o[q] ?? ''), v = mu && mu.h.length ? cur(mu).t : null, l = t[kind] || (v ? (WIE[kind] && kind !== 'topf' && R() < .5 ? t[WIE[kind]] : null) : t[WIE[kind] || 'erst']), fehlt = l && /\{(n|a|b|o)\}/.test(l[0]) && [...l[0].matchAll(/\{([nabo])\}/g)].some(q => !o[q[1]]);
    return { c: put(any(R, w)), t: l && !fehlt ? put(any(R, l)) : v || put(any(R, t.erst)) };
  }

  // ---------- Öffentlich ----------
  const MAXV = 10, zeichenlos = v => { for (const b of [v.u || [], ...v.n]) for (const x of b) if (x.length > 3) { if (x[4]) x[3] = null; else x.length = 3; if (x[3] === null && !x[4]) x.length = 3; } };
  const glatt = v => { for (const b of [v.u || [], ...v.n]) for (const x of b) if (x[0] !== null && (x[2] === '+' || x[2] === '-')) x.splice(2, 1); };
  function first(k, seed, y, kind = 'erst', o = {}) { const R = rng(seed), v = invent(k, R), mu = { k, r: Math.floor(R() * 12), i: wpick(R, [[0, 4], [1, 3], [2, 2], [3, 1.5]]), h: [] }; mu.h.push({ y, ...words(k, kind, R, o), ...v, f: '' }); return mu; }
  function change(mu, kind, seed, y, o = {}) {
    const R = rng(seed), k = mu.k, old = cur(mu), v = copy(old), todo = tun(k, kind); if (!todo) return null; if (mu.fl) zeichenlos(v); delete v.c; delete v.t; v.y = y; v.f = (v.f || '').replace(y - old.y > 3 || kind !== 'tod' ? /[TF]/g : /[F]/g, '');
    const [ops, flag] = todo; let ok = !ops.length; for (const p of ops) if (OP[p](v, k, R, o, mu) !== false) ok = true; if (!ok) return null; if (v.z) bau(v); v.s = Math.round(clamp(v.s, ...SYS[k].tempo));
    if (flag) v.f = flag[0] === '-' ? v.f.replace(flag[1], '') : v.f.includes(flag) ? v.f : v.f + flag;
    if (kind === 'hochzeit' || kind === 'zwei' || (kind === 'fest' && !mu.g)) { const s = o.from && cur(o.from); if (s) mu.g = { k: o.from.k, r: o.from.r, m: s.m, i: o.from.i, o: o.o, n: s.n.map(b => (b.find(isN) || [0])[0]) }; }
    if (JSON.stringify(v.n) === JSON.stringify(old.n) && v.m === old.m && v.s === old.s && v.f === old.f && kind !== 'hochzeit' && kind !== 'zwei') return null;
    const { y: _, ...rest } = v; mu.h.push({ y, ...words(k, kind, R, o, mu), ...rest }); if (mu.h.length > MAXV) mu.h.splice(1, 1); return cur(mu);
  }
  function inherit(from, kind, seed, y, o) {
    const R = rng(seed), k = from.k, mu = { k, r: from.r + (kind === 'streit' ? 1 + Math.floor(R() * 2) : 0), i: from.i, h: [copy(cur(from))] }; if (from.g) mu.g = copy(from.g); if (from.fl) mu.fl = from.fl; mu.i = mod(from.i + 1 + Math.floor(R() * 3), 4);
    if (kind === 'eng' && !from.fl) { const v = invent(k, R, cur(from)); delete mu.g; mu.h = [{ y, ...words(k, kind, R, o), ...v, f: '' }]; return mu; }
    if (!change(mu, kind, seed + 1, y, { ...o, from })) mu.h.push({ ...copy(mu.h[0]), y, ...words(k, kind, R, o, mu) }); mu.h.shift(); return mu;
  }
  // Irgendein Lied von irgendwo, aufgeschrieben mit den Tönen, die es hier gibt
  function hinein(from, v0, k, R) {
    const v = copy(v0), mu = { k, r: 0 }; delete v.c; delete v.t; delete v.z; zeichenlos(v); v.m = k === 3 || k === 4 ? (from.k === 0 && v0.m > 2 || from.k > 1 && v0.m > 0 ? 1 : 0) : k === 6 ? 2 : 0;
    if (k === 7) { const b = '6/4'; return bau({ z: { r: gerecht(gehoert(from, v0, mu, 0)), d: [any(R, T7[b].m).slice(), any(R, T7[b].m).slice()], l: [], x: [], p: 0 }, m: 0, b, s: clamp(v.s, 200, 280), f: '', u: [] }); }
    if (from.k !== k) for (const b of [v.u || [], ...v.n]) for (const x of b) if (isN(x)) { x[0] = nah(mu, v.m, Song.pitch(from, v0.m, x[0]) + (x[2] === '+' ? 100 : x[2] === '-' ? -100 : 0))[0]; if (x[2] === '+' || x[2] === '-') x.splice(2, 1); }
    tidy(v, k); v.s = Math.round(clamp(v.s, ...SYS[k].tempo)); if (v.u && v.u.length && k !== 3) { const z = v.n[v.n.length - 1], ul = sum(v.u); v.n.unshift([[null, MET[v.b].bar - ul], ...v.u]); if (sum(z) + ul <= MET[v.b].bar) z.push([null, ul]); v.u = []; } return v;
  }
  // Der umgekehrte Weg: ein Lied von weit weg in den Ohren der Heimat. Gesucht ist die Kirchentonart (k 0) oder Naturtonreihe (k 1), die am wenigsten daran verbiegt.
  // Die Dreizehner kennen keine Oktave, ihre Duodezime wird auf eine zusammengeschoben. Das Instrument bleibt fremd, die Stufen sind die eigenen
  function heim(from, k) {
    const s = cur(from), v = copy(s), eng = from.k === 5 ? 1200 / SYS[5].per : 1, tief = k ? -3 : -4, hoch = k ? 9 : 10, bars = [v.u || [], ...v.n], a = []; delete v.z; zeichenlos(v);
    for (const b of bars) for (const x of b) if (isN(x)) a.push([x, (Song.pitch(from, s.m, x[0]) + (x[2] === '+' ? 100 : x[2] === '-' ? -100 : 0)) * eng, x[1]]);
    let best = null; for (let m = 0; m < (k ? 2 : 6); m++) { let q = k ? 0 : Math.abs(m - 2.5) * .5; const d = a.map(([, c, l]) => { const [i, e] = nah({ k }, m, c); q += e * l / 100; return i; }); if (!best || q < best.q - 1e-6) best = { q, m, d }; }
    a.forEach(([x], i) => { x[0] = best.d[i]; if (x[2] === '+' || x[2] === '-') x.splice(2, 1); }); v.m = best.m; v.f = ''; v.u = v.u || []; v.s = Math.round(clamp(v.s, 180, 420));
    const schub = d => { while (d > hoch) d -= 7; while (d < tief) d += 7; return d; }, lage = d => { let lo = 1e9, hi = -1e9; for (const x of d) { lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi <= hoch && lo >= tief; };
    if (!lage(best.d)) { const t = [-7, 7, -14, 14].find(t => lage(best.d.map(d => d + t))); a.forEach(([x]) => { x[0] = t === undefined ? schub(x[0]) : x[0] + t; }); } // lieber alles eine Oktave versetzen als die Linie knicken
    return { k: from.k, r: from.r, i: from.i, h: [v] };
  }
  function flasche(k, v, seed, y, o) { const R = rng(seed), q = hinein({ k: 0, r: o.r ?? 0 }, v, k, R), w = words(k, 'flasche', R, { ...o, t: undefined }); return { k, r: Math.floor(R() * 12), i: o.i % 4, fl: o.fl, ...(o.t ? { txt: o.t } : {}), h: [{ y, ...w, ...(o.t && k !== 7 ? { t: o.t } : {}), n: q.n, u: q.u || [], ...(q.z ? { z: q.z } : {}), m: q.m, b: q.b, s: q.s, f: '' }] }; }
  function abschauen(from, own, kind, seed, y, o) { const R = rng(seed), k = own.k, v = hinein(from, cur(from), k, R), mu = { k, r: own.r, i: own.i, ...(from.fl ? { fl: from.fl } : {}), ...(from.txt ? { txt: kind === 'wieder' ? from.txt : Song.verhoert(from.txt, R) } : {}), h: [] }; if (k !== 7 && kind !== 'wieder') any(R, [OP.schieben, OP.zieren, OP.schieben])(v, k, R, o, mu); v.f = ''; const w = words(k, kind, R, o); if (mu.txt && k !== 7) w.t = mu.txt; mu.h.push({ ...v, y, ...w }); return mu; }

  // ---------- Begleitung ----------
  // Fröstlinge: vierstimmiger Satz. Sucht zu jeder Harmonie die Lage mit der ruhigsten Stimmführung, ohne Quint- und Oktavparallelen
  function consort(mu, v) {
    const H = Song.harmonize({ ...v, m: v.m ? 4 : 1 }), M = MET[v.b], per = M.bar / M.seg, S = SYS[3].m[v.m][1], pc = pc3(mu, v.m), P = tonic(mu, v), oben = H.map((r, i) => { const b = v.n[Math.floor(i / per)], a = (i % per) * M.seg, st = starts(b); let q = null; b.forEach((x, j) => { if (st[j] < a + M.seg && st[j] + x[1] > a && isN(x) && (q === null || mod(x[0] - r, 7) % 2 === 0 && mod(x[0] - r, 7) < 5 && mod(q - r, 7) % 2)) q = x[0]; }); return q; }), semi = d => S[mod(d, 7)] + 12 * Math.floor(d / 7);
    const hoch = H.map((r, i) => v.m && r === 4 && (H[i + 1] === 0 || i === H.length / 2 - 1) && !v.n[Math.floor(i / per)].some(x => isN(x) && mod(x[0], 7) === 6)), klang = H.map((r, i) => [0, 2, 4].map(q => semi(r + q) + (hoch[i] && q === 2 ? 1 : 0))), base = Math.round(P);
    const opt = klang.map((c, i) => { const s = oben[i] === null ? 12 : semi(oben[i]), o = [], in1 = (lo, hi) => { const a = []; for (let z = lo - base; z <= hi - base; z++) if (c.some(x => mod(x - z, 12) === 0)) a.push(z); return a; }; for (const b of in1(38, 55)) { const bi = c.findIndex(x => mod(x - b, 12) === 0); if (bi === 2) continue; for (const t of in1(48, 66)) if (t >= b) for (const a of in1(55, 73)) if (a >= t && a <= s) { const set = [b, t, a, s].map(z => c.findIndex(x => mod(x - z, 12) === 0)); let q = (set.includes(0) ? 0 : 5) + (set.includes(1) ? 0 : 6) + (set.includes(2) ? 0 : 1.2) + (set.filter(z => z === 1).length > 1 ? hoch[i] ? 6 : 1.6 : 0) + (s - a > 12 ? 4 : 0) + (a - t > 12 ? 4 : 0) + (bi ? 1.5 : 0) + (a === t ? 1.5 : 0) + (a === s ? 1 : 0) + Math.abs(b + base - 46) * .04; o.push([q, b, t, a, s]); } } o.sort((x, y) => x[0] - y[0]); return o.length ? o.slice(0, 26) : [[0, c[0] - 24, c[2] - 12, c[1], s]]; });
    const par = (x, y) => { let c = 0; for (let i = 1; i < 5; i++) for (let j = i + 1; j < 5; j++) { const a = mod(x[j] - x[i], 12), b = mod(y[j] - y[i], 12); if ((a === 0 || a === 7) && a === b && x[i] !== y[i]) c += 7; } return c + Math.abs(y[1] - x[1]) * .09 + (Math.abs(y[2] - x[2]) + Math.abs(y[3] - x[3])) * .28; };
    let f = opt[0].map(x => x[0]); const bk = []; for (let i = 1; i < opt.length; i++) { const g = [], k = []; opt[i].forEach((y, j) => { let m = 1e9, n = 0; opt[i - 1].forEach((x, l) => { const c = f[l] + par(x, y); if (c < m) { m = c; n = l; } }); g[j] = m + y[0]; k[j] = n; }); bk.push(k); f = g; } let j = f.indexOf(Math.min(...f)); const out = [opt[opt.length - 1][j]]; for (let i = opt.length - 2; i >= 0; i--) { j = bk[i][j]; out.unshift(opt[i][j]); }
    return { H, per, P, hoch, st: out.map(x => x.slice(1)), ton: z => P + taste(pc, z) / 100 }; // Halbtöne über dem Grundton: Bass, Tenor, Alt, Sopran
  }
  // Dreizehner: je Taktgruppe der Dreiklang, der zu allen drei Zeilen zugleich passt
  function grund5(v) { const h = Math.max(1, Math.round(v.n.length / 3)), G = MET[v.b].grp, W = Array.from({ length: h * G.length }, () => new Float64Array(13)), cand = STEP5[v.m].filter(r => dreiklang(v.m, r)); v.n.forEach((b, i) => { let p = 0; for (const x of b) { let a = 0, g = 0; while (g < G.length - 1 && p >= a + G[g]) a += G[g++]; if (isN(x)) W[(i % h) * G.length + g][mod(STEP5[v.m][mod(x[0], 9)], 13)] += x[1] * (p === a ? 1.6 : 1); p += x[1]; } });
    let vor = 0; return W.map((w, i) => { if (!i || i >= W.length - 2) return vor = 0; let b = 0, bc = -1e9; for (const r of cand) { const c = dreiklang(v.m, r); let s = c.reduce((a, x) => a + w[mod(x, 13)], 0) + (r === vor ? 1.5 : 0) + (r ? 0 : .5) - [...w].reduce((a, x) => a + x, 0) * .1; if (s > bc) { bc = s; b = r; } } return vor = b; }).map(r => dreiklang(v.m, r)); }

  // ---------- Aufführung ----------
  function perform(mu, v, o = {}) {
    const k = mu.k, S = SYS[k], KEY = Song.KEY, M = MET[v.b], L = v.n.length, len = L * M.bar, ul = sum(v.u || []), F = v.f || '', soft = !!o.soft, R = rng(L * 977 + v.s * 31 + (o.seed || 0)), P = o.hz ?? tonic(mu, v), ev = [], lines = S.zeilen;
    const q = v.s / 2000 * (soft ? 1.16 : 1), N = o.passes || (soft ? 2 : k === 5 ? 3 : len * q > 21 ? 2 : 3), end = N * len, jit = () => (R() - .5) * .012, br = M.bar * 1.5, auf = k === 7 && end > br * 2;
    const T = x => { let y = x < 0 ? x : x; if (auf) y += x < br ? .64 * (x - x * x / (2 * br)) : .32 * br; return q * (x < end - br ? y : y + .32 * (x - end + br) ** 2 / br); }; // die Gerechten werden am Anfang so schneller, wie sie am Ende langsamer werden
    const at = (s, b, p) => s * len + ul + b * M.bar + p, put = (x, l, m, vel, i, p, e = {}) => ev.push({ t: Math.max(0, T(x) + (e.genau ? 0 : jit())), d: T(x + l) - T(x), m, v: vel, i, p, ...e });
    const hz = d => P + pitch(mu, v.m, d) / 100, fremd = k === 5 ? DREI / 100 : 1, note = x => hz(x[0]) + (x[2] === '+' ? fremd : x[2] === '-' ? -fremd : 0), bars = [[-1, v.u || []], ...v.n.map((b, i) => [i, b])];
    const flach = mu.fl ? bars.flatMap(([, ns]) => ns) : null, lang = x => { let i = flach.indexOf(x), l = x[1]; while (flach[i + 1] && haelt(flach[i], flach[i + 1])) l += flach[++i][1]; return l; };
    const mel = f => { let vor = null; for (const [b, ns] of bars) { let p = b < 0 ? -ul : 0; ns.forEach((x, j) => { if (!flach) f(p, x, b, j); else if (!haelt(vor, x)) f(p, x[0] === null ? x : [x[0], lang(x), x[2]], b, j); vor = x; p = Math.round((p + x[1]) * 12) / 12; }); } };
    const quiet = []; mel((p, x, b) => { if (x[2] === 't') quiet.push([b * M.bar + p, b * M.bar + p + x[1]]); }); const hush = x => quiet.some(([a, e]) => x >= a && x < e);
    const lead = KEY[k][mu.i], zwei = KEY[k][(mu.i + 1) % 4], drei = KEY[k][(mu.i + 2) % 4], ly = Song.underlay(v, lines).at, vow = (b, j) => (ly[b + ':' + j] || {}).y, zl = b => clamp(Math.floor(b * lines / L), 0, lines - 1), crowd = clamp(Math.round((o.pop || 24) / 9), 2, 5);
    // Stimme aus einem anderen Dorf: ihre Melodie, langsam, in unseren Tönen
    const gast = (vel, sch = 0) => { if (!mu.g) return; const g = mu.g, ds = g.n.map(d => nah(mu, v.m, Song.pitch({ k: g.k, r: g.r ?? 0 }, g.m || 0, d))[0]); for (let b = 0; b < L; b++) { let d = ds[b % ds.length]; while (hz(d) > 74) d -= S.n; while (hz(d) < 55) d += S.n; if (!hush(b * M.bar)) put(at(N - 1, b, sch), M.bar * .92, hz(d), vel, KEY[g.k][g.i], 'zwei', { y: 'o', n: 2 }); } };
    const war = F.includes('M'), sad = F.includes('T'), gay = F.includes('F'), G = F.includes('G');
    const lauf = (s, f) => mel((p, x, b, j) => { const pos = at(s, b, p); if (x[2] === 'x') return put(pos, 1, 60, .6, 'klopf', 'x', { b, j, a: 1 }); if (x[0] === null) return put(pos, x[1], 0, 0, '', 'r', { b, j, a: 1 }); f(pos, x, b, j, p, strength(v.b, mod(p, M.bar))); });
    const trommeln = s => { if (war && !soft) for (let b = 0; b < L; b++) M.grp.reduce((p, g, n) => { if (!hush(b * M.bar + p)) put(at(s, b, p), 2, n ? 45 : 40, n ? .3 : .55, 'trommel', 'x'); return p + g; }, 0); };

    if (o.nur) lauf(0, (pos, x, b, j, p, st) => put(pos, x[1] * .95, note(x), .6 + st * .06, o.nur, 'mel', { b, j, a: 1, y: vow(b, j), n: 1 }));
    else if (k === 2) {
      const allein = sad ? { solo: 1 } : {}, kreis = L % 4 ? L : 4;
      for (let s = 0; s < N; s++) {
        const voll = s > 0 && !soft;
        lauf(s, (pos, x, b, j, p, st) => { const r = zl(b) % 2; if (sad && r && s < N - 1 && x[1] < 8) { put(pos, x[1], note(x), .16, lead, 'mel', { b, j, a: 1, lr: .5, solo: 1 }); return; } put(pos, x[1], note(x), (soft ? .36 : .56) + st * .05, x[2] === '~' ? 'fauchen' : lead, 'mel', { b, j, a: 1, lr: r ? .38 : -.38, ...allein }); });
        if (voll) mel((p, x, b, j) => { // Zwei Spieler greifen ineinander: der eine auf den Schlag, der andere dazwischen. Zusammen klingt es wie einer, der sehr schnell ist
          if (!isN(x)) return; const n = Math.floor(x[1]); for (let i = 0; i < n; i++) { const u = i % 4, r = (Math.floor(i / 4) + b) % 2, d = x[0] + (r ? [2, 1, 0, 1] : [0, 1, 2, 1])[u]; if (u % 2 === 0 && s < 1) continue; let z = hz(d) + 12; while (z > 88) z -= 12; put(at(s, b, p + i), 1.6, z, (u ? .17 : .22) * (gay ? 1.2 : 1) * (sad ? .6 : 1), 'topf', 'akk', { lr: u % 2 ? .6 : -.6, solo: 1 }); } });
        for (let b = 0; b < L; b++) { const x = v.n[b].find(isN), d = x ? x[0] : 0; let t = hz(d) - 12; while (t > 62) t -= 12;
          if (!soft || b % 2 === 0) if (!hush(b * M.bar)) put(at(s, b, 0), M.bar / 2, t, soft ? .22 : .34, 'grosskessel', 'bass', allein); if (voll && !hush(b * M.bar + M.bar / 2)) put(at(s, b, M.bar / 2), M.bar / 2, hz(mod(d, 5) > 2 ? 0 : 3) - 12, .24, 'grosskessel', 'bass', allein);
          if (b % kreis === 0) put(at(s, b, 0), M.bar * 3, P - 24, soft ? .3 : .5, 'gong', 'bass', { lr: 0 }); else if (b % 2 === 0) put(at(s, b, 0), M.bar, P - 24 + pitch(mu, v.m, 3) / 100, .22, 'gong', 'bass', { lr: 0 });
          if (G && b % kreis === kreis - 1) put(at(s, b, M.bar / 2), M.bar, P - 36, .55, 'grollen', 'x'); if (voll) for (let p = 0; p < M.bar; p += 4) if (!hush(b * M.bar + p)) put(at(s, b, p + 2), 1, 84, .1, 'klick', 'x', { lr: .2 }); }
        if (F.includes('K') && !soft) v.n[0].forEach((x, j) => isN(x) && put(Math.max(0, at(s, 0, starts(v.n[0])[j] - 2)), x[1], note(x) - 12, .3, 'grosskessel', 'horn')); trommeln(s); }
      gast(.3, 1); put(end, M.bar * 2, P - 24, soft ? .22 : .42, 'gong', 'bass', { lr: 0 });
    } else if (k === 3) {
      const C = consort(mu, v), n = C.st.length, org = G || lead === 'orgel', chor = org ? 'orgel' : 'gambe', seg = M.seg;
      for (let s = 0; s < N; s++) {
        const reich = s > 0 && !soft; lauf(s, (pos, x, b, j, p, st) => { const vel = (soft ? .36 : .52) + st * .05; put(pos, x[1] * .96, note(x), vel, x[2] === '~' ? 'niesen' : G ? 'summen' : lead, 'mel', { b, j, a: 1, y: vow(b, j), n: 3 }); if (reich && s === N - 1 && x[1] >= 2 && note(x) < 82) put(pos, x[1], note(x) + 12, .15, 'zapfen', 'horn'); });
        C.st.forEach((c, i) => { const b = Math.floor(i / C.per), p = (i % C.per) * seg, nx = C.st[i + 1], l = i === n - 1 ? seg : seg; if (hush(b * M.bar + p)) return;
          [0, 1, 2].forEach(a => { const vel = (soft ? .24 : a ? .28 : .34), z = c[a]; if (i && C.st[i - 1][a] === z && a && !reich) { const e = ev.filter(e => e.st === a && e.s === s).pop(); if (e && Math.abs(e.x + e.l - at(s, b, p)) < .01) { e.l += l; e.d = T(e.x + e.l * .98) - T(e.x); return; } }
            const ziel = nx ? nx[a] - z : 0, terz = reich && a && (Math.abs(ziel) === 3 || Math.abs(ziel) === 4), vh = C.hoch[i] && a && mod(z - C.st[i][0], 12) === 4 && seg >= 8; // Durchgang zur Terz, Vorhalt vor dem Schluss
            const setz = (q, m2, l2) => { put(at(s, b, p + q), l2 * .98, C.ton(m2), vel, chor, ['bass', 'akk', 'zwei'][a]); Object.assign(ev[ev.length - 1], { st: a, s, x: at(s, b, p + q), l: l2 }); };
            if (vh) { setz(0, z + 1, seg / 2); setz(seg / 2, z, l - seg / 2); } else if (terz) { const w = z + Math.sign(ziel) * 2, hat = SYS[3].m[v.m][1].includes(mod(w, 12)) ? w : z + Math.sign(ziel); setz(0, z, seg / 2); setz(seg / 2, hat, l - seg / 2); } else setz(0, z, l); }); });
        if (v.m === 2 && !soft) [Math.floor(L / 2) - 1, L - 1].forEach((b, i) => put(at(s, b, M.bar * .5), M.bar * .8, C.ton(3 + 12) , .2 + .08 * i, 'heulen', 'echo', { lr: i ? .7 : -.7 })); // Gis unter Es: er antwortet
        if (F.includes('K') && !soft) v.n[0].forEach((x, j) => isN(x) && put(at(s, 0, starts(v.n[0])[j]), x[1], note(x) - 12, .3, 'horn', 'horn')); trommeln(s); if (gay && s === N - 1) for (let b = 0; b < L; b++) put(at(s, b, 0), 2, hz(b % 2 ? 4 : 0) + 24 > 96 ? 84 : hz(b % 2 ? 4 : 0) + 12, .16, 'zapfen', 'x'); }
      ev.forEach(e => { delete e.x; delete e.l; delete e.st; delete e.s; }); gast(.26);
    } else if (k === 4) {
      const weit = F.includes('W'), Zb = Math.max(1, Math.round(L / 3)), seiten = [-.75, .7, -.2];
      put(0, end, P - 24, soft ? .2 : .34, 'dunst', 'bordun', { lr: 0 });
      for (let s = 0; s < N; s++) {
        const viele = s > 0 && !soft; lauf(s, (pos, x, b, j, p, st) => { const z = zl(Math.max(0, b)), vel = (soft ? .36 : .56) + st * .03; put(pos, x[1] * 1.02, note(x), vel, x[2] === '~' ? 'unke' : G || viele && lead === 'rufer' ? 'rufer' : lead, 'mel', { b, j, a: 1, y: vow(b, j), n: viele ? crowd : 1, lr: viele ? 0 : seiten[z], fern: weit && !viele ? .5 : .1 });
          if (viele) { let u = x[0] - 4; put(pos, x[1] * 1.02, hz(u), vel * .55, 'rufer', 'zwei', { y: vow(b, j), n: 2, lr: -.3, fern: .2 }); if (note(x) - 12 >= 45) put(pos, x[1] * 1.02, note(x) - 12, vel * .5, 'rufer', 'bass', { y: vow(b, j), n: 2, lr: .3, fern: .2 }); } }); // Quinten darunter, eine nach der anderen
        for (let z = 0; z < 3; z++) { const b = Math.min(L - 1, (z + 1) * Zb - 1), ns = v.n.slice(z * Zb, b + 1).flat().filter(isN).slice(-3), r = v.n[b][v.n[b].length - 1], frei = r[0] === null ? r[1] : 0, a = M.bar - (frei || 6); if (r[2] === 't' || hush(b * M.bar + a)) continue; // Hier hat immer jemand geantwortet
          if (frei) ns.forEach((x, i) => put(at(s, b, a + 1.5 + i * frei / 4.2), frei / 3.6, note(x), (soft ? .16 : .22) - i * .03, viele ? 'muschel' : 'rufer', 'echo', { y: 'o', n: 1, lr: -seiten[z], fern: weit ? 1 : .75 }));
          if (viele || z === 2) put(at(s, b, Math.min(a + 4, M.bar - 4)), 14, P - 24, z === 2 ? .4 : .26, 'nebelhorn', 'horn', { lr: z === 1 ? .8 : -.8 }); }
        for (let i = 0; i < 2; i++) put(at(s, Math.floor(R() * L), Math.floor(R() * 12) * 2), 4, hz(any(R, [0, 4, 7])) + 12, .1, 'boje', 'x', { lr: R() * 1.6 - .8 }); if (F.includes('K')) put(at(s, 0, 0), 12, P - 12, .3, 'muschel', 'horn'); trommeln(s); }
      gast(.28);
    } else if (k === 5) {
      const Gr = grund5(v), h = Math.max(1, Math.round(L / 3)), gl = M.grp.length, off = M.grp.map((_, i) => sum(M.grp.slice(0, i).map(x => [0, x]))), sus = P - 0, sound = x => P + x * DREI / 100;
      const stimme = (s, shift, i, vel, lr) => mel((p, x, b) => { const pos = at(s, b, p) + shift; if (isN(x) && pos < end - 1) put(pos, x[1] * .95, note(x), vel, i, 'zwei', { lr }); });
      for (let s = 0; s < N; s++) {
        lauf(s, (pos, x, b, j, p, st) => { put(pos, x[1] * .96, note(x), (soft ? .38 : .56) + st * .05, x[2] === '~' ? 'kraehe' : lead, 'mel', { b, j, a: 1 }); if (F.includes('K') && !b) put(pos, x[1], note(x) - 12 * lg(3) / 1200, .26, 'winkel', 'horn'); });
        for (let b = 0; b < L; b++) M.grp.forEach((g, n) => { const c = Gr[((b % h) * gl + n) % Gr.length], p = b * M.bar + off[n]; if (hush(p)) return; const vel = soft ? .2 : .28; if (!n) put(at(s, b, off[n]), g * .9, sound(c[0] - 13) , vel * 1.35, 'dreisait', 'bass'); else if (!soft || n === 2) [c[1], c[2], c[0] + 13].forEach((x, i) => put(at(s, b, off[n]) + i * .12, g * .8, sound(x - (x > 16 ? 13 : 0)), vel * .7, 'dreisait', 'akk')); if (!soft && !n) put(at(s, b, 0), 6, 91, .1, 'triangel', 'x', { lr: .5 }); });
        if (!soft && s >= 1) stimme(s - 0, h * M.bar, zwei, .3, .5); if (!soft && s >= 2) stimme(s, h * 2 * M.bar, drei, .26, -.55); trommeln(s); if (gay) for (let b = 0; b < L; b++) M.grp.forEach((g, n) => put(at(s, b, off[n]), 1, 60, .18, 'klatsch', 'x')); }
      if (!soft && N > 2) { const l = N - 1; mel((p, x, b) => { const c = b - h * 2; if (isN(x) && c < 0 && b >= 0) { } }); } gast(.24);
    } else if (k === 6) {
      const st0 = v.n.map(starts);
      for (let s = 0; s < N; s++) {
        const breit = s > 0 && !soft, spaet = .5 + R() * .7;
        lauf(s, (pos, x, b, j, p, st) => { const vel = (soft ? .38 : .56) + st * .05, m = note(x); if (!soft && x[1] >= 6 && R() < .5) { put(pos, .7, hz(x[0] + 1), vel * .6, lead, 'zwei'); put(pos + .7, x[1] - .7, m, vel, x[2] === '~' ? 'zischeln' : lead, 'mel', { b, j, a: 1, y: vow(b, j), n: 2, lr: -.12 }); } else put(pos, x[1] * .97, m, vel, x[2] === '~' ? 'zischeln' : lead, 'mel', { b, j, a: 1, y: vow(b, j), n: 2, lr: -.12 });
          if (breit) { const z = pos + spaet; // die zweite Stimme meint dasselbe, kommt aber etwas später und auf einem Umweg
            if (x[1] >= 6) { const u = R() < .5 ? 1 : -1; put(z, x[1] / 2, m, vel * .5, zwei, 'zwei', { y: 'a', n: 2, lr: .45 }); put(z + x[1] / 2, 1, hz(x[0] + u), vel * .45, zwei, 'zwei', { y: 'a', n: 2, lr: .45 }); put(z + x[1] / 2 + 1, Math.max(.8, x[1] / 2 - 1.6), m, vel * .48, zwei, 'zwei', { y: 'a', n: 2, lr: .45 }); } else put(z, Math.max(.8, x[1] * .85), m, vel * .48, zwei, 'zwei', { y: 'a', n: 2, lr: .45 });
            if ((st || x[1] >= 6) && s === N - 1) put(Math.max(0, pos - .5), x[1] * 1.1, m > 62 ? m - 12 : m, vel * .5, drei, 'bass', { y: 'o', n: 2, lr: -.5 }); } });
        for (let b = 0; b < L; b++) { const g = zl(b) % 2 ? 3 : 0; if (!hush(b * M.bar)) put(at(s, b, 0), M.bar * 1.02, hz(g) - 12 > 56 ? hz(g) - 24 : hz(g) - 12, soft ? .13 : .19, 'knie', 'bordun', { lr: .1 }); // Grundton? Vierte? Mal so, mal so
          if (!soft) M.grp.reduce((p, l, n) => { const x = b * M.bar + p; if (!hush(x) && (s || b > 1)) { put(at(s, b, p), 2, n === 0 ? 44 : 52, n === 0 ? .34 : n === 2 ? .24 : .13, 'fell', 'x', { lr: 0 }); for (let e = 2; e < l; e += 2) put(at(s, b, p + e), 1, 80, e === 4 ? .08 : .13, 'rassel', 'x', { lr: -.35 }); } return p + l; }, 0); }
        if (F.includes('K') && !soft) v.n[0].forEach((x, j) => isN(x) && put(at(s, 0, st0[0][j]), x[1], note(x) - 12, .3, 'knie', 'horn')); trommeln(s); if (gay && s === N - 1) for (let b = 0; b < L; b++) [6, 14].forEach(p => put(at(s, b, p), 1, 60, .22, 'klatsch', 'x')); }
      gast(.28, .5); const z = last(v); if (z && !soft) [[z.x[0] + 4, .24], [z.x[0] + 1, .2]].slice(0, G ? 0 : 1).forEach(([d, vel], i) => ev.push({ t: T(end) + .55 + i, d: 1.6, m: hz(d) - (hz(d) > 76 ? 12 : 0), v: vel, i: zwei, p: 'echo', y: 'a', n: 2, lr: .5 })); // oder doch dieser Schluss
    } else {
      const farbe = KEY[7], mitte = x => 1 - Math.abs(2 * x / end - 1), leise = x => (soft ? .3 : .34) + (soft ? .08 : .26) * mitte(x), fort = new Set(v.z ? v.z.l.map(i => mod(v.z.r[i], 12)) : []);
      const V = {}; mel((p, x, b, j) => { V[b + ':' + j] = 1; });
      for (let s = 0; s < N; s++) { let n = 0;
        lauf(s, (pos, x, b, j) => { const bunt = s === N - 1 && N > 1 && !soft; put(pos, x[1] * .98, note(x), leise(pos), x[2] === '~' ? 'uhu' : bunt ? farbe[(mu.i + mod(x[0], 4)) % 4] : lead, 'mel', { b, j, a: 1, genau: 1, lr: bunt ? [-.5, .5, -.2, .2][mod(x[0], 4)] : 0 }); n++; });
        // Zu jedem Vierteltakt der Reihe erklingen die drei Töne, die gerade nicht dran sind: Nach jeder halben Zeile war jeder genau einmal da
        const zeile = [[0, 1], [2, 3], [L - 4, L - 3], [L - 2, L - 1]]; if (v.z) zeile.forEach(([a, z], l) => { const ns = [], t = []; [a, z].forEach(b => { let p = 0; v.n[b].forEach(x => { ns.push(x); t.push([b, p, x[1]]); p += x[1]; }); }); for (let g = 0; g < 4; g++) { const von = t[g * 3], bis = t[g * 3 + 2], x0 = von[0] * M.bar + von[1], x1 = bis[0] * M.bar + bis[1] + bis[2], ak = ns.slice(mod(g + 2, 4) * 3, mod(g + 2, 4) * 3 + 3).filter(isN).filter(x => !fort.has(mod(x[0], 12))).map(x => { let m = hz(x[0]); while (m > 63) m -= 12; while (m < 48) m += 12; return m; }).sort((p, r) => p - r); if (soft && g % 2) continue; ak.forEach((m, i) => put(s * len + x0, (x1 - x0) * .96, m, leise(s * len + x0) * .42, s === N - 1 && !soft ? 'metall' : 'schalen', 'akk', { genau: 1, lr: [-.35, 0, .35][i] })); } });
        if (war && !soft) for (let b = 0; b < L; b++) [0, M.bar / 2 - 1, M.bar - 2].forEach((p, i) => put(at(s, b, p), 2, i === 1 ? 45 : 40, .34, 'trommel', 'x', { genau: 1 }));
        if (gay && s === N - 1) for (let b = 0; b < L; b++) put(at(s, b, M.bar / 2 - 1), 2, 84, .12, 'triangel', 'x'); }
      gast(.24);
    }
    ev.sort((a, b) => a.t - b.t); return { ev, len: T(end) + (k === 6 && !soft && !o.nur ? 1.4 : 0), pass: q * len, N, lines, at: ly, q, ul, bars: L, barLen: M.bar };
  }

  // ---------- Wie man es nennt und aufschreibt ----------
  const klang = (mu, v) => { const p = tonic(mu, v), n = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H']; return n[mod(Math.round(p), 12)]; };
  function keyName(mu, v) {
    const k = mu.k; if (k === 2) return SYS[2].m[v.m][0].replace(/^f/, 'F') + ' auf ' + klang(mu, v); if (k === 3) return v.m === 2 ? 'f-Moll mit Wolf, mitteltönig' : (n => v.m ? n.toLowerCase() + '-Moll' : n + '-Dur')(['D', 'G', 'A'][mu.r % 3]) + ', mitteltönig';
    if (k === 4) return Song.ROOT[R4[mu.r % 4]].n + '-' + SYS[4].m[v.m][0] + ', reine Quinten'; if (k === 5) return 'Dreizehn gleiche Stufen auf ' + klang(mu, v) + (v.m ? ', umgekehrt' : ''); if (k === 6) { const n = G6[mu.r % 3][1]; return `Weder ${n}-Dur noch ${n.toLowerCase()}-Moll`; } return 'Zwölftonreihe';
  }
  // Notenbild: base Linie des Grundtons, map Linien je Stufe, span Linien je Periode, key Vorzeichen je Linie (halbe = Viertelton), tag Zeichen über der Note, stiel feste Halsrichtung je Zeile, fuss Erklärung
  function stave(mu, v) {
    const k = mu.k, P = tonic(mu, v), okt = l => l + 7 * Math.round((P - 60 - [0, 2, 4, 5, 7, 9, 11][l]) / 12), c = SYS[k].m[v.m] ? SYS[k].m[v.m][1] : [], ct = a => a.map(x => Math.round(x)).join(' · ');
    if (k === 2) return { base: okt([1, 2, 0][mu.r % 3]), span: 7, map: v.m ? [0, 1, 3, 4, 5] : [0, 1, 3, 4, 6], tag: d => mod(d, 5) + 1, stiel: 1, fuss: `Hälse nach oben beginnen, Hälse nach unten beenden. Die Zahl nennt die Stufe, notiert ist die nächste Linie: 1 bis 5 liegen bei ${ct(c)} Cent.` };
    if (k === 3) { const pc = pc3(mu, v.m), l = { 2: 1, 7: 4, 9: 5, 5: 3 }[pc], f = { 2: 2, 7: 1, 9: 3, 5: -1 }[pc] + (v.m ? -3 : 0); return { base: l + 7 * Math.round((P - 60 - pc) / 12), span: 7, map: [0, 1, 2, 3, 4, 5, 6], ks: f, marke: v.m === 2 ? d => mod(d, 7) === 2 : null, fuss: v.m === 2 ? 'Mitteltönig gestimmt. As und Es bilden den Wolf: eine Quinte von 738 statt 697 Cent.' : 'Mitteltönig gestimmt: große Terzen ohne Schwebung, 386 Cent.' }; }
    if (k === 4) { const r = Song.ROOT[R4[mu.r % 4]]; return { base: r.l + 7 * Math.round((P - 60 - r.p) / 12), span: 7, map: [0, 1, 2, 3, 4, 5, 6], ks: r.q + Song.MODE[M4[v.m]].q, fuss: 'Gestimmt in reinen Quinten von 702 Cent.' }; }
    if (k === 5) return { base: 2, span: 9, per: 3, map: [0, 1, 2, 3, 4, 5, 6, 7, 8], tag: d => 'CDEFGHJAB'[mod(d, 9)], eigen: v.m ? [1, 8] : [], fuss: `Eigene Notenschrift: neun Töne aus dreizehn gleichen Stufen zu 146 Cent. Nach C bis B kommt wieder C, aber nicht eine Oktave höher, sondern im Verhältnis 3 : 1.${v.m ? ' D und B sind eine Stufe tiefer.' : ''}` };
    if (k === 6) { const r = mu.r % 3, l = [0, 4, 1][r], b = [[0, 0, -1, 0, 0, -1, -1], [0, 0, -1, 0, 0, -1, 1], [0, 0, 1, 0, 0, -1, 1]][r], e = SYS[6].m[v.m][1]; return { base: okt(l), span: 7, map: [0, 1, 2, 3, 4, 5, 6], viertel: b, fuss: `Halbe Vorzeichen: Die Terz liegt bei ${Math.round(e[2])} Cent, zwischen Moll (300) und Dur (400).` }; }
    return { base: okt(1), span: 7, map: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6], chrom: [0, 1, 0, 0, 1, 0, 1, 0, -1, 0, 0, 1], nr: v.z ? 1 : 0, fuss: 'Die Zahlen zählen mit: zwölf Töne, jeder genau einmal, dann die Umkehrung und danach alles von hinten.' };
  }
  const zeilen = k => k > 1 ? SYS[k].zeilen : k ? 3 : 4;
  return { SYS, MT, DREI, STEP5, pitch, tonic, nah, first, change, inherit, flasche, abschauen, hinein, heim, perform, keyName, stave, zeilen, consort, grund5, dreiklang, reihe, gerecht, bau, invent, OP, DO, tun, words, pc3 };
})(typeof module !== 'undefined' ? require('./song.js') : Song, typeof module !== 'undefined' ? require('./voelker.js') : Voelker);
if (typeof module !== 'undefined') module.exports = Fern;
