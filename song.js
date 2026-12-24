// Lieder der Insel: wie sie entstehen, weitergesungen werden und sich verändern. Reine Logik, kein Klang.
// Zeit in Sechzehnteln, Tonhöhe als Stufe der Leiter (0 = Grundton, 7 = eine Oktave höher).
// Note = [Stufe, Dauer, Zeichen]. Stufe null = Pause. Zeichen: 'x' geklatscht, 't' hier fehlt jemand, '+' '-' fremder Ton, '~' gemeckert.
//   Nur in einer Flaschenpost: eine vierte Stelle [Silbe, Lage im Wort] und eine fünfte 1, wenn der Ton über den Taktstrich gehalten wird.
// Fassung = { y Jahr, c Grund, t Strophe, n Takte, u Auftakt, m Tonart, b Taktart, s Achtel in ms, f Merkmale }
// Lied = { k Volk, r Grundton, i Instrument, h Fassungen, g zweite Stimme aus einem anderen Dorf, fl Nummer der Flaschenpost, aus der es kommt }
const Song = (() => {
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mod = (a, n) => ((a % n) + n) % n, copy = o => JSON.parse(JSON.stringify(o)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const any = (R, a) => a[Math.floor(R() * a.length)];
  const wpick = (R, a) => { let u = R() * a.reduce((s, x) => s + x[1], 0); for (const [x, g] of a) if ((u -= g) < 0) return x; return a[a.length - 1][0]; };
  const cur = mu => mu.h[mu.h.length - 1];
  const fern = () => typeof Fern !== 'undefined' ? Fern : require('./fern.js'); // Völker mit k > 1 haben ihre eigene Musik

  // ---------- Tonarten ----------
  // Strandleute: Kirchentonarten, von hell nach dunkel geordnet. Glück und Unglück schieben ein Lied hin und her
  const MODE = [['lydisch', [0, 2, 4, 6, 7, 9, 11], 1], ['Dur', [0, 2, 4, 5, 7, 9, 11], 0], ['mixolydisch', [0, 2, 4, 5, 7, 9, 10], -1], ['dorisch', [0, 2, 3, 5, 7, 9, 10], -2], ['Moll', [0, 2, 3, 5, 7, 8, 10], -3], ['phrygisch', [0, 1, 3, 5, 7, 8, 10], -4]].map(([n, s, q]) => ({ n, s, q }));
  // Schummerlinge: reine Töne nach dem Berg. Teiltöne 8 bis 14 der Obertonreihe, in der Trauer dieselbe Reihe gespiegelt nach unten
  const cent = q => 1200 * Math.log2(q);
  const OVER = [8, 9, 10, 11, 12, 13, 14].map(p => cent(p / 8)), UNDER = [16, 14, 13, 12, 11, 10, 9].map(p => cent(16 / p));
  // Grundtöne: Name, Notenlinie (c = 0), Halbton, Platz im Quintenzirkel
  const ROOT = [['C', 0, 0, 0], ['D', 1, 2, 2], ['Es', 2, 3, -3], ['E', 2, 4, 4], ['F', 3, 5, -1], ['G', 4, 7, 1], ['A', 5, 9, 3], ['B', 6, 10, -2],
    ['Des', 1, 1, -5], ['Cis', 0, 1, 7], ['Fis', 3, 6, 6], ['Ges', 4, 6, -6], ['As', 5, 8, -4], ['Gis', 4, 8, 8], ['H', 6, 11, 5], ['Dis', 1, 3, 9], ['Ais', 5, 10, 10], ['Ces', 0, -1, -7]].map(([n, l, p, q]) => ({ n, l, p, q }));
  const HIER = 8; // Die ersten acht kennt die Insel von selbst, die anderen kommen nur mit der Flaschenpost
  const MET = {
    '6/8': { bar: 12, grp: [6, 6], seg: 6 }, '3/4': { bar: 12, grp: [4, 4, 4], seg: 12 }, '4/4': { bar: 16, grp: [4, 4, 4, 4], seg: 8 },
    '7/8': { bar: 14, grp: [4, 4, 6], seg: 14 }, '9/8': { bar: 18, grp: [4, 4, 4, 6], seg: 18 }, '5/4': { bar: 20, grp: [4, 4, 4, 4, 4], seg: 20 },
    // Taktarten, die nur mit der Flaschenpost kommen. 9/8_3 ist der gewöhnliche Neunachtel, 9/8 der hinkende der Schummerlinge
    '2/4': { bar: 8, grp: [4, 4], seg: 8 }, '2/2': { bar: 16, grp: [8, 8], seg: 8 }, '3/2': { bar: 24, grp: [8, 8, 8], seg: 8 }, '6/4': { bar: 24, grp: [4, 4, 4, 4, 4, 4], seg: 12 }, '3/8': { bar: 6, grp: [6], seg: 6 }, '9/8_3': { bar: 18, grp: [6, 6, 6], seg: 6 }, '12/8': { bar: 24, grp: [6, 6, 6, 6], seg: 6 }, '5/8': { bar: 10, grp: [6, 4], seg: 10 }, '7/4': { bar: 28, grp: [4, 4, 4, 4, 4, 4, 4], seg: 28 } };
  const zaehler = b => b.split('_')[0].split('/'); // Taktart, wie man sie schreibt
  // Über den Taktstrich gehalten: kein neuer Ton, solange sich an der Stelle nichts verändert hat
  const haelt = (vor, x) => !!(x[4] && vor && vor[0] === x[0] && (vor[2] || '') === (x[2] || ''));
  const INS = [['Ziehharmonika', 'Flöte', 'Drehleier', 'Laute', 'Singende Säge'], ['Klangsteine', 'Gläser', 'Obertongesang', 'Berghorn']];
  const KEY = [['zieh', 'floete', 'leier', 'laute', 'saege'], ['stein', 'glas', 'berg', 'horn']];

  const pitch = (mu, m, d) => { if (mu.k > 1) return fern().pitch(mu, m, d); const o = Math.floor(d / 7), i = mod(d, 7); return o * 1200 + (mu.k ? (m ? UNDER : OVER)[i] : MODE[m].s[i] * 100); };
  // Grundton als MIDI-Zahl, bei den Strandleuten in der Oktave, in der sich die Melodie gut singen lässt
  function tonic(mu, v) {
    if (mu.k > 1) return fern().tonic(mu, v); if (mu.k) return 53 + [2, 4, 0][mu.r % 3] + 12; // F, G oder A: Der Berg hat auf jeder Insel nur einen Ton
    const p = 60 + ROOT[mu.r].p; let s = 0, l = 0; for (const b of v.n) for (const [d, q] of b) if (d !== null) { s += (p + pitch(mu, v.m, d) / 100) * q; l += q; }
    return p + 12 * Math.round((68.5 - s / Math.max(1, l)) / 12);
  }
  const strength = (met, pos) => { if (!pos) return 3; let a = 0; for (const g of MET[met].grp) { if (a === pos) return MET[met].bar === 12 && met === '3/4' ? 1 : a * 2 === MET[met].bar ? 2 : MET[met].grp.length === 2 ? 2 : 1; a += g; } return 0; };

  // ---------- Eine Melodie finden ----------
  // Sucht den billigsten Weg durch alle Stufen (dynamische Programmierung über Tonpaare).
  // un: Kosten eines Tons, pair: eines Schritts, T: Tabelle für drei Töne hintereinander; a, b: was unmittelbar davor klang
  const table = (D, f) => { const n = D.length, t = new Float64Array(n * n * n); let i = 0; for (const p of D) for (const q of D) for (const r of D) t[i++] = f(p, q, r); return { t, f }; };
  function path(P, D, un, pair, T, a, b) {
    const n = D.length, N = P.length, U = P.map((z, i) => D.map((q, qi) => z.fx !== undefined && q !== z.fx ? 1e9 : un(z, q, i, qi))), known = b !== undefined;
    const s0 = D.map((q, qi) => U[0][qi] + (known ? pair(P[0], null, b, q) + (a !== undefined ? T.f(a, b, q) : 0) : 0)), low = c => { let k = 0; for (let i = 1; i < c.length; i++) if (c[i] < c[k]) k = i; return k; };
    if (N === 1) return [D[low(s0)]];
    let f = new Float64Array(n * n); const back = []; for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) f[p * n + q] = s0[p] + U[1][q] + pair(P[1], P[0], D[p], D[q]) + (known ? T.f(b, D[p], D[q]) : 0);
    for (let i = 2; i < N; i++) {
      const g = new Float64Array(n * n), bk = new Uint8Array(n * n);
      for (let q = 0; q < n; q++) for (let r = 0; r < n; r++) { let m = 1e18, k = 0; for (let p = 0; p < n; p++) { const c = f[p * n + q] + T.t[(p * n + q) * n + r]; if (c < m) { m = c; k = p; } } g[q * n + r] = m + U[i][r] + pair(P[i], P[i - 1], D[q], D[r]); bk[q * n + r] = k; }
      back.push(bk); f = g;
    }
    let k = low(f), p = Math.floor(k / n), q = k % n; const o = [D[p], D[q]]; for (let i = N - 3; i >= 0; i--) { const z = back[i][p * n + q]; o.unshift(D[z]); q = p; p = z; } return o;
  }

  const RHY = { // Rhythmuszellen: m Motiv, h Halbschluss, e Ende. Mit Auftakt bleibt vor der nächsten Zeile Platz
    '6/8': { m: [[[4, 2, 4, 2], 4], [[6, 4, 2], 2], [[4, 2, 2, 2, 2], 2], [[2, 2, 2, 4, 2], 2], [[4, 2, 6], 2], [[6, 2, 2, 2], 2], [[3, 1, 2, 4, 2], 1.5]], h: [[[4, 2, 6], 2], [[6, 6], 2], [[12], 1]], e: [[[12], 2], [[4, 2, 6], 1]], hu: [[[6, 4], 3], [[4, 2, 4], 2]], eu: [[[6, 4], 1], [[4, 2, 4], 1]], u: [[2]] },
    '3/4': { m: [[[4, 4, 4], 2], [[8, 4], 3], [[6, 2, 4], 3], [[4, 2, 2, 4], 2], [[2, 2, 4, 4], 1], [[4, 4, 2, 2], 2]], h: [[[12], 1], [[8, 4], 1]], e: [[[12], 1]], hu: [[[8], 1]], eu: [[[8], 1]], u: [[4], [2, 2]] },
    '4/4': { m: [[[4, 4, 4, 4], 2], [[6, 2, 4, 4], 4], [[8, 4, 4], 1], [[4, 2, 2, 4, 4], 2], [[6, 2, 6, 2], 2], [[4, 4, 6, 2], 2], [[2, 2, 4, 8], 1], [[6, 2, 8], 1]], h: [[[8, 8], 1], [[4, 4, 8], 2], [[16], 1]], e: [[[4, 4, 8], 1], [[16], 1]], hu: [[[4, 4, 4], 2], [[12], 1], [[8, 4], 1]], eu: [[[6, 2, 4], 1], [[4, 4, 4], 1], [[12], 1]], u: [[4], [2, 2]] },
    '7/8': { m: [[[4, 4, 6], 3], [[8, 6], 3], [[4, 10], 2], [[2, 2, 4, 6], 2], [[4, 4, 4, 2], 2], [[6, 2, 6], 1]], h: [[[8, -6], 3], [[14], 1], [[4, 4, -6], 1]], e: [[[14], 1], [[8, -6], 1]] },
    '9/8': { m: [[[4, 4, 4, 6], 2], [[8, 4, 6], 3], [[4, 8, 6], 2], [[2, 2, 4, 4, 6], 1], [[12, 6], 1], [[4, 4, 10], 2]], h: [[[12, -6], 3], [[8, -10], 1]], e: [[[12, -6], 1], [[18], 1]] },
    '5/4': { m: [[[8, 4, 8], 3], [[4, 4, 12], 2], [[12, 4, 4], 2], [[4, 4, 4, 8], 2], [[6, 2, 4, 8], 2]], h: [[[12, -8], 3], [[8, 4, -8], 1]], e: [[[12, -8], 1], [[20], 1]] } };
  // Harmoniegerüste je Halbtakt, nur als Leitplanke beim Erfinden; begleitet wird später nach der fertigen Melodie
  const PLAN = { 1: ['0033004400334400', '0000334400554400', '0055334400114400', '0033440033004400'], 2: ['0066006600663300', '0033006600336600', '0066330000666600'], 3: ['0033006600336600', '0000666600226600', '0033660022666600'], 4: ['0033006600556600', '0055660033006600', '0066556600336600'] };

  const D0 = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9], D1 = [-3, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8];
  const TRI0 = table(D0, (o, p, q) => { const w = p - o, v = q - p, a = Math.abs(v); let c = o === q && a ? .3 : o === p && !a ? .8 : 0; if (Math.abs(w) > 2) c += Math.sign(v) === Math.sign(w) && a > 1 ? 2.2 : a === 1 && v * w < 0 ? -.3 : 0; return c; }); // nach einem Sprung geht es gern zurück
  const TRI1 = table(D1, (o, p, q) => o === q ? .8 : 0);
  // Kopfmotiv eines alten Lieds im neuen Rhythmus; bei gleicher Taktart bleibt auch der Rhythmus
  const graft = (head, b, cells) => { const src = head.n.slice(0, 2).map(q => q.filter(x => x[0] !== null && x[2] !== 'x')), len = q => q.reduce((s, x) => s + x[1], 0), ds = src.flat().map(x => x[0]); if (head.b === b && src.every(q => q.length && len(q) === MET[b].bar)) return src.map(q => q.map(x => [x[0], x[1]])); const m = cells.flat().filter(l => l > 0).length; let i = 0; return cells.map(c => c.map(l => l > 0 ? [ds[Math.min(ds.length - 1, Math.floor(i++ * ds.length / m))], l] : [null, -l])); };
  function sing0(R, head) { // Strandleute: geschlossene Achttakter mit Bogen, Höhepunkt und Heimkehr
    const m = wpick(R, [[1, 4], [2, 3], [3, 3], [4, 1.2]]), b = wpick(R, [['6/8', 4], ['3/4', 3], ['4/4', 3]]), X = RHY[b], bar = MET[b].bar, up = R() < .6 ? any(R, X.u) : [], ul = up.reduce((x, y) => x + y, 0);
    const form = b === '3/4' ? wpick(R, [['abac', 3], ['seq', 2]]) : wpick(R, [['abac', 2], ['aaba', 2], ['seq', 2]]), plan = [...any(R, PLAN[m])].map(Number);
    const r1 = wpick(R, X.m), r2 = wpick(R, X.m), r3 = wpick(R, X.m), rh = wpick(R, ul ? X.hu : X.h), re = wpick(R, ul ? X.eu : X.e), semi = d => pitch({ k: 0 }, m, d) / 100, D = D0;
    const inChord = (q, ch) => { const c = mod(q - ch, 7); return c === 0 || c === 2 || c === 4; };
    const pair = (z, y, p, q) => { const v = q - p, a = Math.abs(v); let c = [z.st || z.l > 3 ? .7 : 1.1, 0, .35, .8, .9, 1.9, 5, 1.6][a] ?? 9; if (a > 2 && y && y.l <= 2) c += .8; if (Math.abs(semi(q) - semi(p)) === 6) c += 2; if (m <= 1 && mod(p, 7) === 6 && v !== 1) c += .9; if (y && a !== 1 && !inChord(p, y.ch)) c += 2.2; return c; };
    const unit = (cells, at, tg, ctx, fx) => { // zwei Takte ab Takt at
      const P = []; cells.forEach((cell, i) => { let pos = 0; for (const l of cell) { const seg = Math.min(15, Math.floor(((at + i) * bar + pos) / (bar / 2))), u = (i + pos / bar) / cells.length; P.push({ l, st: strength(b, pos), ch: plan[seg], tg: tg(u) }); pos += l; } });
      if (fx !== undefined) P[P.length - 1].fx = fx;
      const ds = path(P, D, (z, q) => R() * 1.5 + (inChord(q, z.ch) ? 0 : z.st >= 2 ? 4 : z.st ? 1.5 : .2) + Math.abs(q - z.tg) * .24, pair, TRI0, ctx[0], ctx[1]); let j = 0; return cells.map(cell => cell.map(l => [ds[j++], l]));
    };
    const lead = (...a) => head ? graft(head, b, [r1, r2]) : unit(...a), tail = bs => { const f = bs.flat().map(x => x[0]); return [f[f.length - 2], f[f.length - 1]]; }, arc = (a, t, e) => u => u < .5 ? a + (t - a) * u * 2 : t + (e - t) * (u - .5) * 2;
    let n; const s0 = any(R, [0, 0, 2, 4]), hi = any(R, [6, 7, 7, 8]);
    if (form === 'abac') { const A = lead([r1, r2], 0, arc(s0, any(R, [3, 4, 5]), any(R, [2, 4])), []), B = unit([r1, rh], 2, arc(4, any(R, [3, 5, 6]), 1), tail(A), any(R, m === 1 ? [1, 1, 4] : [1, 3, 6])), C = unit([r3, re], 6, arc(hi, 4, 0), tail(A), 0); n = [...A, ...B, ...copy(A), ...C]; }
    else if (form === 'aaba') { const h = plan[3]; plan.splice(0, 16, 0, 0, h, h, 0, 0, m <= 1 ? 4 : 6, 0, 3, 3, m <= 1 ? 4 : 6, m <= 1 ? 4 : 6, 0, 0, m <= 1 ? 4 : 6, 0); const a1 = lead([r1, r2], 0, arc(s0, 4, any(R, [1, 4])), []), a = a1[0], z = unit([re], 7, arc(3, 1, 0), tail([a]), 0), B = unit([r3, rh], 4, arc(5, hi, 4), tail(z), any(R, [1, 4])); n = [a, a1[1], copy(a), z[0], ...B, copy(a), copy(z[0])]; if (ul) n[3] = copy(z[0]); }
    else { const M = lead([r1, r2], 0, arc(s0, 3, 2), []), t = any(R, [1, 1, -1, 2]), M2 = copy(M).map(q => q.map(([d, l]) => [d + t, l])), B = unit([r3, r3], 4, arc(4, hi, 5), tail(M2)), C = unit([r1, re], 6, arc(5, 3, 0), tail(B), 0); n = [...M, ...M2, ...B, ...C]; for (let q = n[3], r = ul; r > 0;) { const z = q[q.length - 1]; if (z[1] > r) { z[1] -= r; r = 0; } else { r -= z[1]; q.pop(); } } }
    // Auftakt: ein kurzer Anlauf von unten oder von oben, auch vor der zweiten Hälfte
    let u = []; if (ul) { const f = n[0][0][0]; u = up.length === 1 ? [[any(R, f >= 2 ? [f - 1, f - 2, f - 4] : [-3, -3, f + 1]), up[0]]] : (f >= 2 ? [[f - 2, 2], [f - 1, 2]] : [[-3, 2], [-1, 2]]); u.forEach(x => x[0] = clamp(x[0], -3, 8)); const len = q => q.reduce((x, y) => x + y[1], 0); n.forEach((q, i) => { if (i < n.length - 1 && len(q) + ul === bar) q.push(...u.map(([d, l]) => [clamp(d - f + n[i + 1][0][0], -3, 8), l])); }); }
    return { n, u, m, b, s: b === '6/8' ? 205 + R() * 60 : b === '3/4' ? 200 + R() * 60 : 250 + R() * 60 };
  }
  function judge0(v) { // Geschmack: Umfang, ein klarer Höhepunkt, wenige Sprünge, nicht zu viel Grundton
    const f = v.n.flat().filter(x => x[0] !== null), d = f.map(x => x[0]), hi = Math.max(...d), lo = Math.min(...d), tot = f.reduce((s, x) => s + x[1], 0); let c = Math.abs(hi - lo - 8) * .7, top = 0, leap = 0, same = 0, sm = 0, run = 0; let pos = 0, at = 0;
    f.forEach((x, i) => { if (x[0] === hi && (!i || d[i - 1] !== hi)) { top++; at = pos / tot; } pos += x[1]; if (i) { const a = Math.abs(d[i] - d[i - 1]); if (a > 2) leap++; if (!a) { same++; run++; if (run > 2) c += 1.5; } else run = 0; if (a === 1) sm++; } });
    const bars = v.n.map(b => JSON.stringify(b)), uniq = new Set(bars).size; c += Math.max(0, top - 2) * 1.2 + (at > .45 && at < .92 ? 0 : 1.5) + Math.max(0, leap - 7) * .8 + Math.max(0, 2 - leap) + Math.max(0, same - 6) * .6 + Math.abs(sm / f.length - .58) * 6 + (uniq < 5 ? 2 : 0);
    const own = [3, null, 6, 5, 5, 1][v.m]; if (own !== null && !d.some(x => mod(x, 7) === own)) c += 2.5;
    return c + Math.max(0, f.slice(0, -1).filter(x => mod(x[0], 7) === 0).reduce((s, x) => s + x[1], 0) / tot - .27) * 14;
  }
  function sing1(R, head) { // Schummerlinge: drei fallende Rufe, dazwischen Stille für das Echo
    const b = wpick(R, [['7/8', 4], ['9/8', 2], ['5/4', 2]]), X = RHY[b], D = D1, W = { 0: 0, 2: .1, 4: 0, 6: .1, 1: .4, 3: .75, 5: .95 };
    const r1 = wpick(R, X.m), r2 = wpick(R, X.m), rh = wpick(R, X.h), re = wpick(R, X.e);
    const unit = (cells, tg, ctx, fx) => {
      const P = []; cells.forEach((cell, i) => { let pos = 0; for (const q of cell) { const l = Math.abs(q); if (q > 0) P.push({ l, st: strength(b, pos), tg: tg((i + pos / MET[b].bar) / cells.length) }); pos += l; } }); P[P.length - 1].fx = fx;
      const ds = path(P, D, (z, q) => R() * 1.7 + W[mod(q, 7)] * (z.st > 1 || z.l > 6 ? 2 : 1) + Math.abs(q - z.tg) * .3, (z, y, p, q) => ([1.3, .1, .05, .35, .5, .8, 1.4, .9][Math.abs(q - p)] ?? 5) + (q > p && q - p < 3 ? .15 : 0), TRI1, ctx[0], ctx[1]);
      let j = 0; return cells.map(cell => cell.map(q => q > 0 ? [ds[j++], q] : [null, -q]));
    };
    const tail = bs => { const f = bs.flat().map(x => x[0]).filter(x => x !== null); return [f[f.length - 2], f[f.length - 1]]; }, top = any(R, [6, 7, 7, 8]);
    const e1 = any(R, [2, 4, 4]), A = head ? graft(head, b, [r1, rh]) : unit([r1, rh], u => top - u * 4, [], e1), B = unit([r1, rh], u => top - 1 - u * 5, tail(A), any(R, [1, 2, 6, 0].filter(x => x !== e1))), C = unit([r2, re], u => 5 - u * 6, tail(B), any(R, [0, 0, -3]));
    return { n: [...A, ...B, ...C], u: [], m: 0, b, s: b === '5/4' ? 300 + R() * 50 : 290 + R() * 70 };
  }
  function judge1(v) { const f = v.n.flat().filter(x => x[0] !== null), d = f.map(x => x[0]); let c = Math.abs(Math.max(...d) - Math.min(...d) - 8) * .5, same = 0; d.forEach((x, i) => { if (i && x === d[i - 1]) same++; }); return c + same * .7 + (d.some(x => mod(x, 7) === 3) ? 0 : 1.2) + (new Set(d).size < 5 ? 1.5 : 0); }
  function invent(k, R, head) { let best = null, bc = 1e9; for (let i = 0; i < (k ? 14 : 36) * (head ? 2 : 1); i++) { const v = k ? sing1(R, head) : sing0(R, head); if (head && v.b === head.b && i % 5) continue; const c = k ? judge1(v) : judge0(v); if (c < bc) { bc = c; best = v; } } best.s = Math.round(best.s); return best; }

  // ---------- Was mit einem Lied geschehen kann ----------
  const sum = b => b.reduce((s, x) => s + x[1], 0), isN = x => x[0] !== null && x[2] !== 'x';
  const all = v => { const o = []; v.n.forEach((b, i) => b.forEach((x, j) => o.push({ x, b: i, j }))); return o; };
  const last = v => { const a = all(v).filter(q => isN(q.x)); return a[a.length - 1]; };
  const gaps = v => all(v).filter(q => q.x[2] === 't').length, count = v => all(v).filter(q => isN(q.x)).length;
  let weit = 0; // Lieder aus der Flasche dürfen zwei Stufen höher und tiefer hinaus, damit ihr Bogen ganz bleibt
  const LO = k => (k ? -3 : -4) - weit, HI = k => (k ? 9 : 10) + weit;
  function tidy(v, k) { for (const { x } of all(v).concat((v.u || []).map(x => ({ x })))) if (x[0] !== null) { while (x[0] > HI(k)) x[0] -= 7; while (x[0] < LO(k)) x[0] += 7; } return v; }
  const home = (v, k) => { const z = last(v); if (!z) return; z.x[0] = z.x[0] > 3 ? 7 : 0; if (z.x[2] === '+' || z.x[2] === '-') z.x.splice(2, 1); }; // zurück zum Grundton
  // Nur für Flaschenlieder: Vorzeichen wandern mit, und kein Ton heißt umständlicher als nötig (Eses ist einfach D)
  const zeichenlos = v => { for (const b of [v.u || [], ...v.n]) for (const x of b) if (x.length > 3) { if (x[4]) x[3] = null; else x.length = 3; } return v; };
  function sauber(v, m0) { const S = MODE[v.m].s, A = MODE[m0].s; for (const b of [v.u || [], ...v.n]) for (const x of b) { if (x[0] === null || (x[2] !== '+' && x[2] !== '-')) continue; const i = mod(x[0], 7), e = x[2] === '+' ? 1 : -1; if (Math.sign(S[i] - A[i]) === e) x[2] = ''; else if ((e > 0 ? (i === 6 ? 12 : S[i + 1]) : (i ? S[i - 1] : S[6] - 12)) === S[i] + e) { x[0] += e; x[2] = ''; } } }
  // Nur die erste Hälfte blieb hängen: Der Rest wird aus ihr weitergesponnen, höher, tiefer oder verkehrt herum, und findet nach Hause
  function weiter(v, k, R) { const h = Math.ceil(v.n.length / 2), t = any(R, [1, -1, 2, -2]), art = any(R, ['stufe', 'stufe', 'spiegel']), a = v.n.slice(0, h).flat().find(isN); for (let i = h; i < v.n.length; i++) v.n[i] = copy(v.n[i - h]).map(x => { if (x[0] === null) return [null, x[1]]; const d = art === 'spiegel' && a ? 2 * a[0] - x[0] + (a[0] < 3 ? 2 : 0) : x[0] + (i === v.n.length - 1 ? 0 : t); return [d, x[1]]; }); const z = v.n[v.n.length - 1], ul = sum(v.u || []); if (ul && sum(z) + ul > MET[v.b].bar) z[z.length - 1][1] = Math.max(1, z[z.length - 1][1] - ul); while (z.length > 1 && z[z.length - 1][0] === null) { const p = z.pop(); z[z.length - 1][1] += p[1]; } tidy(v, k); home(v, k); }
  const refit = (bars, src) => { let ds = src.filter(isN).map(x => x[0]); if (!ds.length) return; const m = bars.flat().filter(isN); m.forEach((x, i) => { x[0] = ds[Math.min(ds.length - 1, Math.floor(i * ds.length / m.length))]; }); }; // fremde Tonfolge im eigenen Rhythmus
  const OP = {
    umkehren(v, k, R, o, mu) { for (const { x } of all(v)) if (x[0] !== null) { x[0] = (k ? 7 : 4) - x[0]; if (mu && mu.fl && (x[2] === '+' || x[2] === '-')) x[2] = x[2] === '+' ? '-' : '+'; } (v.u || []).forEach(x => { x[0] = 4 - x[0]; if (mu && mu.fl && (x[2] === '+' || x[2] === '-')) x[2] = x[2] === '+' ? '-' : '+'; }); tidy(v, k); home(v, k); },
    rueckwaerts(v, k, R, o, mu) { const a = all(v).filter(q => isN(q.x)), d = a.map(q => q.x[0]).reverse(), z = a.map(q => q.x[2]).reverse(); a.forEach((q, i) => { q.x[0] = d[i]; if (mu && mu.fl) q.x[2] = z[i] || ''; }); home(v, k); },
    dunkler(v, k) { if (k) { if (!v.m) { v.m = 1; for (const { x } of all(v)) if (x[0] !== null) x[0] = 7 - x[0]; tidy(v, k); } } else v.m = Math.min(5, v.m + 1); },
    heller(v, k) { if (k) { if (v.m) { v.m = 0; for (const { x } of all(v)) if (x[0] !== null) x[0] = 7 - x[0]; tidy(v, k); } } else v.m = Math.max(0, v.m - 1); },
    pause(v, k, R) { if (gaps(v) > 1) return false; const e = last(v), a = all(v).filter(q => isN(q.x) && q.x !== e.x && q.b > 0 && q.x[1] >= 2 && q.x[1] <= 8 && !(v.n[q.b][q.j - 1] && v.n[q.b][q.j - 1][0] === null)); if (!a.length) return false; const hi = Math.max(...a.map(q => q.x[0] + strength(v.b, sum(v.n[q.b].slice(0, q.j))) * .8)), q = any(R, a.filter(q => q.x[0] + strength(v.b, sum(v.n[q.b].slice(0, q.j))) * .8 >= hi - 1.2)); q.x[0] = null; q.x[2] = 't'; return q.b; },
    klatschen(v) { const q = all(v).find(q => q.x[2] === 't'); if (q) q.x[2] = 'x'; return !!q; },
    wellen(v, k, R) { const t = k ? 2 : any(R, [2, 5]), b = v.n[t], w = MET[v.b].bar, l = k ? 4 : 2, a = any(R, [0, 2]); if (!b) return; const o = []; let p = 0, i = 0; const f = [0, 2, 4, 6, 4, 2, 1, 3]; const full = sum(b); while (p < full) { const d = Math.min(l, full - p); o.push([a + f[i++ % 8] - (i > 5 ? 1 : 0), d]); p += d; } v.n[t] = o; },
    fremd(v, k, R) { const e = last(v), a = all(v).filter(q => isN(q.x) && !q.x[2] && q.x !== e.x && q.x[1] >= 2 && [1, 3, 5, 6].includes(mod(q.x[0], 7))); if (!a.length) return false; const q = any(R, a), i = mod(q.x[0], 7); q.x[2] = k ? '-' : v.m <= 1 ? (i === 3 ? '+' : '-') : i === 6 ? '+' : i === 3 ? '+' : '-'; if (!k) { const s = MODE[v.m].s, up = q.x[2] === '+', nb = up ? (i === 6 ? 12 : s[i + 1]) : s[i - 1]; if (s[i] + (up ? 1 : -1) === nb) q.x[2] = up ? '-' : '+'; } return true; },
    fanfare(v, k) { const w = sum(v.n[0]), F = { 12: v.b === '6/8' ? [[0, 3], [0, 1], [0, 2], [4, 6]] : [[0, 3], [0, 1], [4, 8]], 16: [[0, 3], [0, 1], [2, 4], [4, 8]], 14: [[0, 4], [4, 4], [7, 6]], 18: [[0, 4], [2, 4], [4, 4], [7, 6]], 20: [[0, 4], [4, 4], [7, 12]] }[w] || (w > 5 && [[0, 3], [0, 1], [4, w - 4]]); if (F) v.n[0] = copy(F); },
    anfang(v, k, R, o, mu) { const q = mu.h.slice().reverse().find(x => !(x.f || '').includes('K') && x.b === v.b && sum(x.n[0]) === sum(v.n[0])); if (q) v.n[0] = copy(q.n[0]); },
    tier(v) { const b = v.n[2], q = b && b.find(isN); if (q) q[2] = '~'; },
    amen(v, k) { const L = v.n.length, a = sum(v.n[L - 2]), z = sum(v.n[L - 1]); if (k) { v.n[L - 1] = [[0, z]]; } else { v.n[L - 2] = [[3, a]]; v.n[L - 1] = [[2, z]]; } v.s = Math.round(clamp(v.s * 1.22, 190, 430)); },
    schluss(v, k) { const z = last(v); if (z) z.x[0] = mod(z.x[0], 7) === 0 ? z.x[0] + 4 - (z.x[0] > 3 ? 7 : 0) : mod(z.x[0], 7) === 4 ? 2 : 0; },
    marsch(v, k) { v.n.forEach((b, i) => { for (let j = b.length - 1; j >= 0; j--) { const x = b[j]; if (x[0] !== null && !x[2] && x[1] === 4 && i !== v.n.length - 1 && b.length < 7 && strength(v.b, sum(b.slice(0, j))) >= (v.b === '4/4' ? 2 : 3)) b.splice(j, 1, [x[0], 3], [x[0], 1]); } }); v.s = Math.round(clamp(v.s * .88, 170, 400)); },
    gewohnt(v, k, R, o, mu) { v.s = Math.round((v.s + mu.h[0].s * 2) / 3); }, langsam(v) { v.s = Math.round(clamp(v.s * 1.14, 170, 430)); }, schnell(v) { v.s = Math.round(clamp(v.s * .88, 170, 430)); },
    rund(v, k, R) { const t = v.n.length > 6 ? 4 : 2, w = sum(v.n[t]), c = any(R, [2, 4]), F = { 12: v.b === '6/8' ? [[c, 2], [c + 1, 2], [c + 2, 2], [c + 1, 2], [c, 2], [c - 1, 2]] : [[c, 4], [c + 1, 2], [c + 2, 2], [c + 1, 2], [c, 2]], 16: [[c, 4], [c + 1, 2], [c + 2, 2], [c + 1, 4], [c, 4]], 14: [[c, 4], [c + 2, 4], [c, 4], [c - 1, 2]], 18: [[c, 4], [c + 2, 4], [c + 4, 4], [c + 2, 4], [c, 2]], 20: [[c, 4], [c + 1, 4], [c + 2, 4], [c + 1, 4], [c, 4]] }[w] || (w > 5 && Array.from({ length: Math.ceil(w / 4) }, (_, i, n = Math.ceil(w / 4)) => [c + Math.min(i, n - 1 - i), i < n - 1 ? 4 : w - 4 * (n - 1)])); if (F) v.n[t] = copy(F); },
    oktave(v, k, R) { const t = any(R, v.n.map((_, i) => i).slice(1, -1)), b = v.n[t], hi = Math.max(...b.filter(isN).map(x => x[0]), 0), s = hi > (k ? 2 : 3) ? -7 : 7; b.forEach(x => { if (x[0] !== null) x[0] += s; }); tidy(v, k); return t; },
    tiefer(v) { for (const { x } of all(v)) if (x[0] !== null && x[0] > 6) x[0] -= 2; },
    versetzen(v, k, R) { const c = v.n.map((b, i) => i).filter(i => i && i < v.n.length - 1 && isN(v.n[i][0]) && v.n[i][0][1] >= 4); if (!c.length) return false; const b = v.n[any(R, c)]; b[0][1] -= 2; b.unshift([null, 2]); return true; },
    hoch(v, k) { const a = all(v).filter(q => isN(q.x)), hi = Math.max(...a.map(q => q.x[0])); if (hi >= HI(k)) return false; const q = a.filter(q => q.x[0] === hi).pop(); q.x[0]++; if (q.x[1] >= 2 && !k) q.x[1] = q.x[1]; return true; },
    schieben(v, k, R) { const e = last(v), A = all(v).filter(q => isN(q.x)), c = A.map((q, i) => i).filter(i => i && i < A.length - 1 && A[i].x !== e.x && !A[i].x[2]); for (let t = 0; t < 12 && c.length; t++) { const i = any(R, c), d = A[i].x[0], z = d + any(R, k ? [-2, 2, -3, 3, -1] : [-2, -1, 1, 2]); if (z < LO(k) || z > HI(k) || Math.abs(z - A[i - 1].x[0]) > 4 || Math.abs(z - A[i + 1].x[0]) > 4 || (z === A[i - 1].x[0] && z === A[i + 1].x[0])) continue; const same = JSON.stringify(v.n[A[i].b]); A[i].x[0] = z; v.n.forEach((b, j) => { if (j !== A[i].b && JSON.stringify(b) === same) b[A[i].j][0] = z; }); return true; } return false; }, // wiederholte Takte ändern sich gemeinsam
    zieren(v, k, R) { const e = last(v); let n = 0; for (let t = 0; t < 14 && n < 2; t++) { const a = all(v).filter(q => isN(q.x) && !q.x[2] && q.x !== e.x && q.x[1] >= 4 && v.n[q.b].length < (k ? 5 : 6)); if (!a.length) break; const q = any(R, a), b = v.n[q.b], [d, l] = q.x, nx = b[q.j + 1], up = nx && nx[0] !== null && nx[0] < d ? 1 : any(R, [1, 1, -1]); if (nx && nx[0] !== null && Math.abs(nx[0] - d) === 2) b.splice(q.j, 1, [d, l - 2], [(d + nx[0]) / 2, 2]); else if (!k && l === 4) b.splice(q.j, 1, [d, 2], [clamp(d + up, LO(k), HI(k)), 1], [d, 1]); else b.splice(q.j, 1, [d, l - 2], [clamp(d + (k ? up * 2 : up), LO(k), HI(k)), 2]); n++; } return n > 0; },
    weglassen(v, k, R) { if (count(v) < (k ? 9 : 18)) return false; let n = 0; for (let t = 0; t < 14 && n < 2; t++) { const i = Math.floor(R() * v.n.length), b = v.n[i]; if (b.length < 3) continue; const j = 1 + Math.floor(R() * (b.length - 1)); if (!isN(b[j]) || !isN(b[j - 1]) || b[j][2] || (i === v.n.length - 1 && j === b.length - 1)) continue; const l = b[j - 1][1] + b[j][1]; if (![2, 4, 6, 8, 12].includes(l) || strength(v.b, sum(b.slice(0, j))) > 1) continue; b[j - 1][1] = l; b.splice(j, 1); n++; } return n > 0; },
    fremderSchluss(v, k, R, o) { const s = o.from && cur(o.from); if (!s) return; refit(v.n.slice(-2), s.n.slice(-2).flat()); tidy(v, k); home(v, k); },
    tausch(v, k, R, o) { const s = o.from && cur(o.from), t = v.n.length > 6 ? 5 : 2; if (!s) return; const own = JSON.stringify(v.n[t]), rich = s.n.slice().sort((a, b) => new Set(b.map(x => x[0])).size - new Set(a.map(x => x[0])).size); refit([v.n[t]], rich[0]); if (JSON.stringify(v.n[t]) === own) refit([v.n[t]], rich[1]); tidy(v, k); },
    anfangvon(v, k, R, o) { const s = o.from && cur(o.from), h = v.n.length > 6 ? 2 : 1; if (!s) return false; refit(v.n.slice(0, h), s.n.slice(0, Math.max(1, Math.round(s.n.length / 4))).flat()); tidy(v, k); } // ein Anfang übers Meer, im eigenen Rhythmus
  };

  // Anlass → Werkzeuge, Merkmale. Merkmale: K Fanfare, Z Tier, G heilig, M Marsch, T Trauer, F fröhlich
  const DO = {
    streit: [['umkehren']], traum: [['rueckwaerts', 'langsam']], sturm: [['wellen']], tod: [['pause', 'dunkler'], 'T'], licht: [['heller', 'gewohnt'], '-T'], luecke: [['klatschen']], fremder: [['fremd']], koenig: [['fanfare'], 'K'], topf: [['anfang'], '-K'], tier: [['tier'], 'Z'],
    glaube: [['amen'], 'G'], spaltung: [['schluss']], hochzeit: [[]], zwei: [['heller']], krieg: [['marsch', 'dunkler'], 'M'], frieden: [['heller', 'langsam'], '-M'], ernte: [['rund', 'heller'], 'F'], dunkel: [['dunkler']], strandgut: [['oktave']], versungen: [['schieben']], kinder: [['schnell', 'schieben']],
    verloren: [['weglassen']], verziert: [['zieren']], hoch: [['hoch']], leer: [['fremderSchluss', 'dunkler']], not: [['langsam', 'dunkler']], zank: [['versetzen']], fest: [['heller', 'schnell'], 'F'], markt: [['tausch']], tor: [['tiefer', 'schieben']], schiff: [['anfangvon']] };

  const TEXT = [{ // Strandleute: Volksliedstrophe, vier Zeilen
    erst: [['Am ersten Abend am Strand gesungen. Das Lied war das Einzige, was trocken geblieben war.'], ['Wir kamen mit der Zuversicht,|die Zuversicht ging unter.|Den Käpten, den vermisst man nicht,|den Käse schon, mitunter.']],
    alt: [['So lange man denken kann, wird es so gesungen. Man kann hier allerdings nicht sehr lange denken.'], ['So hat’s schon Großmama gebrummt|und deren Großmama auch.|Wer es nicht kann, der steht und summt,|so ist es hier der Brauch.']],
    eng: [['Vom Lied aus {o} war unterwegs nur der Anfang hängen geblieben. Den Rest hat man hier selbst erfunden.', 'Der Anfang stammt noch aus {o}. Danach wusste niemand weiter, also sang jeder etwas anderes, bis es passte.', 'Aus {o} mitgebracht, aber nur bis zur zweiten Zeile. Ab da war man auf dem ganzen Weg uneinig.'], ['In {o} saß man Knie an Knie|und aß aus einer Schüssel.|Wir zogen los mit Kind und Vieh,|nur ohne Haustürschlüssel.', 'In {o} war der Platz so knapp,|wir schliefen schon im Stehen.|Jetzt haben wir ein ganzes Dorf,|und keiner kommt es sehen.']],
    streit: [['Dasselbe Lied wie in {o}, aus Trotz auf dem Kopf und in einer Tonart, die so weit weg liegt wie möglich.'], ['Wir gehen nicht nach {o} zurück,|wir haben unsre Gründe.|Es ging um Käse, um ein Stück,|und das war eine Sünde.', 'In {o} singt man dieses Lied,|man singt es dort verkehrt.|Wir singen’s, wie es sich gehört,|und zwar genau umgekehrt.']],
    traum: [['{n} hat das Lied geträumt, allerdings rückwärts. Man hat sich daran gewöhnt.'], ['{n} hat geträumt, wir sollten gehn,|und keiner hat gefragt.|Jetzt müssen wir im Regen stehn,|so hat’s der Traum gesagt.']],
    sturm: [['Seit dem Sturm geht die Melodie auf und ab wie das Meer. Empfindliche singen sie im Sitzen.'], ['Der Sturm nahm erst das Dach vom Haus|und dann das Haus vom Keller.|{n} hielt uns fest, so gut es ging,|der Wind war manchmal schneller.', 'Der Sturm hat uns das Dach geklaut,|wir haben’s kaum vermisst.|{n} hielt uns fest und schrie so laut,|dass er gegangen ist.']],
    tod: [['{n} setzte an dieser Stelle immer zu laut ein. Jetzt ist dort eine Pause.', 'Seit {n} tot ist, bleibt eine Stelle frei. Man singt drum herum.', 'Den Ton von {n} will niemand übernehmen. Er wird jetzt ausgelassen.', '{n} hielt diesen Ton immer länger als alle anderen. Jetzt hält ihn keiner.', 'Bei {n} kam an dieser Stelle immer ein Husten. Man lässt den Platz frei.'], ['Hier setzte {n} sonst immer ein,|zu früh und viel zu laut.|Jetzt lassen wir die Stelle frei,|weil keiner sich mehr traut.', '{n} sang das Lied ein Leben lang|und immer leicht daneben.|Nun singen wir’s, wie sich’s gehört,|es will nicht richtig leben.', 'Wo sonst die Stimme kam von {n},|da kommt jetzt eine Pause.|Wir warten sie gemeinsam ab|und gehen dann nach Hause.', '{n} kannte zwanzig Strophen mehr|und hat sie nie verraten.|Jetzt summen wir den Rest vom Lied|und essen {seinen} Braten.']],
    licht: [['Irgendwann hat beim Trauern jemand gelacht. Seitdem klingt das Lied wieder etwas heller.', '{n} sang einen Ton höher, einfach so. Niemand hat widersprochen, da wurde es heller.', 'Die schwarzen Tücher wurden zu Küchentüchern. Das Lied klingt seitdem heller.'], ['Wir haben lang genug geweint,|die Eimer sind schon voll.|Wir gießen jetzt den Kohl damit,|er wächst davon ganz toll.', 'Die Trauer zog im Frühling aus,|sie grüßt noch auf den Straßen.|Nun lüften wir das ganze Haus|und lachen schon in Maßen.']],
    luecke: [['Niemand weiß mehr, für wen die Pause war. Jetzt wird dort geklatscht.', 'Die Pause war den Kindern unheimlich. Jetzt wird dort in die Hände geklatscht.'], ['Hier war es früher einmal still,|es war wohl für wen frei.|Jetzt klatscht, wer will und wann er will,|und denkt sich nichts dabei.', 'Hier ist ein Loch in unserm Lied,|kein Mensch weiß mehr, warum.|Wir klatschen einfach zweimal drauf|und sehn uns fröhlich um.']],
    fremder: [['{n} singt einen Ton, den es hier nicht gab. Erst hat man gelacht, dann hat man ihn behalten.'], ['{n} kam allein und nass ans Land|und wollte nur was essen.|Das Lied, das {er} von drüben kennt,|hat {er} schon halb vergessen.']],
    koenig: [['{n} wünschte sich einen Anfang, bei dem man aufsteht. Seitdem beginnt das Lied mit einer Fanfare.'], ['{n} trägt den Topf jetzt auf dem Kopf,|das nennt man hier regieren.|Die Suppe kocht in einem Schuh,|man muss sie nicht probieren.', 'Hoch lebe {n}, so laut es geht,|das hat {er} selbst geschrieben.|Und wer beim Singen sitzen bleibt,|der ist nicht lang geblieben.']],
    topf: [['Die Fanfare wurde zusammen mit der Krone abgeschafft.'], ['Der Topf ist wieder auf dem Herd,|der Kopf ist wieder leer.|So manches Reich war gar nichts wert,|die Suppe umso mehr.']],
    tier: [['Ziege {n} regiert. An einer Stelle wird ihr zu Ehren gemeckert.'], ['Wir haben lang und breit gezählt,|am Schluss war’s nicht zu fassen:|Wir haben eine Ziege gewählt|und wollen’s dabei lassen.']],
    glaube: [['Das Lied ist jetzt heilig. Es ist langsamer geworden und hört mit einem Amen auf.'], ['Einst war es nur ein alter Witz,|jetzt ist es heilig worden.|Wer lacht, der kriegt den harten Sitz|ganz vorne in dem Orden.']],
    spaltung: [['Über den letzten Ton konnte man sich nicht einigen. Hier hört das Lied jetzt woanders auf.'], ['Wir glauben ganz genau wie die,|nur andersrum im Kreise.|Drum grüßen wir die andern nie|und singen extra leise.']],
    hochzeit: [['{n} hat aus {o} eine zweite Stimme mitgebracht. Dort war es die erste.', '{n} summte beim Abwasch ein Lied aus {o}. Nach einem Jahr summte das ganze Dorf mit.'], ['{n} kam aus {o} zu uns herauf|mit einem zweiten Liede.|Nun singen wir sie alle zwei,|das nennt man hier wohl Friede.', '{n} kam aus {o} mit leichtem Gepäck,|ein Hemd und eine Weise.|Das Hemd war bald vom Waschen weg,|die Weise singt noch leise.']],
    zwei: [['{n} kam aus {o} und hat Klangsteine mitgebracht. Jetzt singt der Berg die zweite Stimme.'], ['Eins schläft am Tag und eins bei Nacht,|sie teilen sich ein Kissen.|Das Kissen ist noch immer warm,|mehr muss man gar nicht wissen.']],
    krieg: [['Im Krieg lernte man marschieren, und das Lied musste mit.'], ['Wir zogen mittags in den Krieg,|da lag der Feind und schlief.|Das zählen wir als halben Sieg,|der Rest ging leider schief.']],
    frieden: [['Der Marsch ist vorbei. Es klingt wieder heller, aber noch vorsichtig.'], ['Der Krieg ist aus, wir sind so frei|und lassen ihn jetzt liegen.|Und kommt noch mal ein Krieg vorbei,|der darf uns gar nicht kriegen.']],
    ernte: [['Ein ganzer Takt ist jetzt dem Kürbis gewidmet. Er ist entsprechend rund.'], ['Der Kürbis war so dick und rund,|er passte durch kein Tor.|Wir wohnen jetzt aus diesem Grund|im Sommer gern davor.']],
    dunkel: [['Seit der Finsternis wird es dunkler gesungen. Nur zur Sicherheit.'], ['Da ging am Mittag aus das Licht,|wir dachten: Das ist’s dann.|{n} sagte: Leute, weint doch nicht,|und machte Kerzen an.']],
    strandgut: [['Seit dem Fund springt ein Takt plötzlich weg, als hätte sich jemand erschreckt.'], ['Am Strand lag etwas angespült,|wir wissen nicht, wozu.|Es hat bisher nichts angestellt|und schaut uns manchmal zu.']],
    flasche: [['Stand auf dem Blatt aus der Flasche. {n} hat es vorgesungen, und niemand konnte sagen, ob es richtig war.', 'Kam mit der Flut. {n} sang vom Blatt, obwohl {er} nicht lesen kann.', 'Fünf Linien und viele Punkte. {n} hat die Punkte gesungen und die Linien weggelassen.'], ['Fünf Linien lagen auf dem Blatt|und Punkte, dick wie Fliegen.|Wer immer das geschrieben hat,|wir lassen es nicht liegen.', 'Wer das geschrieben hat, der wohnt|weit hinter allem Wasser.|Wir singen laut, damit sich’s lohnt,|das Blatt wird immer nasser.', 'Ein Lied kam an, ganz ohne Schiff,|ein Korken saß darauf.|Wir warfen es zurück ans Riff,|da hörte es nicht auf.', '{n} zog die Flasche aus dem Sand,|wir hofften erst auf Wein.|Es war ein Lied. Nun singt der Strand|und gießt sich Wasser ein.']],
    ohrwurm: [['Der Wind hat es aus {o} herübergetragen. Man hat das Fenster zugemacht, aber da war es schon drin.', 'In {o} singt man es den ganzen Tag. Erst hat man sich beschwert, dann mitgesungen.'], ['Das Lied ist nicht von uns, es kam|aus {o} auf eignen Füßen.|Es setzte sich ins Ohr und blieb|und lässt euch alle grüßen.', 'Wir singen, was man drüben singt,|es ist uns unterlaufen.|Und wer uns jetzt zum Schweigen bringt,|dem summen wir’s beim Schnaufen.']],
    geerbt: [['Die letzten Leute aus {o} brachten nichts mit außer diesem Lied. Das eigene singt man seitdem beim Abwasch.'], ['In {o} ist keiner mehr zu Haus,|das Lied ging ganz alleine.|Es klopfte an und sah so aus,|als hätt es kalte Beine.']],
    wieder: [['Niemand konnte es mehr. Dann fand {n} die Flasche noch einmal, hinter dem Schrank, und die Noten waren noch drin.'], ['Das Lied war weg, das Lied war fort,|wir haben’s nicht vermisst.|Es lag die ganze Zeit schon dort,|wo man den Rest vergisst.']],
    versungen: [['{n} hat sich versungen. Es klang besser.', '{n} kannte die Stelle nicht und sang laut etwas anderes. Das gilt jetzt.', '{n} schwört, es sei schon immer so gegangen. Niemand wollte streiten.'], ['{n} hat sich hier einmal vertan,|jetzt singen’s alle so.|Und wer es richtig singen kann,|der wird hier nicht mehr froh.', 'Der Ton hier war nicht so gemeint,|er ist {n} bloß passiert.|Jetzt wohnt er hier und hat sich längst|im Dorfe etabliert.', '{n} schlief beim Singen einmal ein|und rutschte in die Terz.|Das ganze Dorf sang hinterher|und fasste sich ans Herz.']],
    kinder: [['Die Kinder singen es so. Irgendwann waren die Kinder das Dorf.', 'Die Jungen fanden es zu langsam, die Alten fanden die Jungen zu schnell.', 'Die Kinder singen es beim Seilspringen. Das Seil gibt das Tempo vor.'], ['Die Kleinen singen’s kreuz und quer|beim Hüpfen und beim Laufen.|Wir tun, als ob’s das alte wär,|und müssen trotzdem schnaufen.', 'So singen es die Kinder jetzt,|die Alten sind empört.|Das waren sie beim letzten Mal,|nur hat’s da keiner gehört.', 'Die Kinder singen’s viel zu schnell,|sie müssen noch wohin.|Wir Alten singen’s wie zuvor|und sitzen mittendrin.']],
    verloren: [['Ein paar Töne sind verloren gegangen. Man hat kurz gesucht.', 'Im Winter sang man mit klappernden Zähnen. Seitdem sind es weniger Töne.', 'Der einzige Mensch, der diese Töne kannte, hat sie für sich behalten.'], ['Der Wind hat uns das Blatt verweht,|auf dem die Noten waren.|Wir singen, was noch übrig ist,|und wollen Kräfte sparen.', 'Hier waren früher Töne mehr,|die sind uns weggekommen.|Vielleicht hat sie ein Vogel jetzt,|der hat sie mitgenommen.', 'Das Lied war früher doppelt lang,|das hat man uns erzählt.|Wir wissen nur noch, dass es hier|an irgendetwas fehlt.']],
    verziert: [['{n} verziert jeden Ton. Das Dorf machte es aus Spott nach, und jetzt gehört es dazu.', 'Beim Erntefest hat {n} drei Töne gesungen, wo vorher einer war. Niemand hat sie wieder weggeräumt.'], ['{n} singt nie bloß den einen Ton,|es müssen dreie sein.|Wir andern sind am Ende schon,|da biegt {er} grad erst ein.', 'Ein Schnörkel hier, ein Schnörkel da,|{n} kann es gar nicht lassen.|Das Lied ist jetzt so schwer geschmückt,|wir kriegen’s kaum zu fassen.']],
    hoch: [['{n} erreicht einen Ton, den sonst niemand erreicht. Deshalb kommt er jetzt vor.', '{n} trat beim Singen auf eine Wespe. Der Ton passte erstaunlich gut.'], ['Hoch oben wohnt ein kleiner Ton,|da kommt sonst keiner hin.|{n} geht ihn jeden Tag besuchen|und bleibt ein Weilchen drin.', '{n} hat da einen hohen Ton,|den kann {er} sich nicht schenken.|Die Möwen sind davongeflohn,|was soll man davon denken.']],
    leer: [['Die letzten Leute aus {o} haben den Schluss mitgebracht. Dort singt ihn niemand mehr.'], ['In {o} brennt kein Licht mehr jetzt,|die Türen stehen offen.|Den Schluss vom Lied, den haben wir|dort noch im Flur getroffen.']],
    not: [['In dem mageren Winter sang man langsamer, um Kraft zu sparen.', 'In dem Winter, als es nur eine Möhre gab, sang man, um nicht an die Möhre zu denken.'], ['Die letzte Möhre lag allein,|sie war nicht zu vergleichen.|Wir sangen ihr ein Abendlied|und baten sie, zu reichen.', 'Die Suppe war in diesem Jahr|im Wesentlichen Wasser.|Wer nachts vom Braten träumte, war|am Morgen noch viel blasser.']],
    zank: [['Die Familien {a} und {b} fangen aus Prinzip nicht mehr gleichzeitig an. Das hört man.'], ['Zwei Häuser reden nicht mehr viel,|man weiß nicht mehr, weswegen.|Sie schweigen um die Wette jetzt,|das Dorf ist sehr dagegen.', 'Der eine singt, der andre nicht,|so geht es jetzt seit Jahren.|Wer angefangen hat damit,|das war nicht zu erfahren.']],
    fest: [['Vom gemeinsamen Fest ist ein Stück hängen geblieben. Es ist fröhlicher als der Rest.'], ['Die einen kamen viel zu früh,|die andern viel zu spät.|Dazwischen lag ein Augenblick,|um den sich alles dreht.']],
    markt: [['Ein Takt wurde auf dem Dämmerungsmarkt eingetauscht, gegen einen Hering.'], ['Ein Hering für ein Kerzenlicht,|so wird bei uns gehandelt.|Wer wen betrügt, das weiß man nicht,|das hat sich oft gewandelt.']],
    tor: [['Seit die Schummerlinge da sind, singt man abends leiser. Man hat es jedenfalls vor.'], ['Im Berg ging eine Türe auf,|da kamen Leute raus.|Sie baten uns, ganz still zu sein.|Wir hielten’s zwei Tage aus.']],
    schiff: [['Ein Schiff aus {o} brachte einen Anfang mit. Den eigenen hat man in eine Schublade gelegt, falls jemand fragt.', 'Die Leute aus {o} sangen beim Anlegen. Seitdem fängt das Lied so an und geht dann normal weiter.'], ['Aus {o} kam ein Boot vorbei,|das hatte nichts geladen|als eine halbe Melodei|und einen nassen Faden.', 'Ein Schiff legt an, man singt an Bord,|es klingt ein bisschen schräg.|Wir singen’s nach in einem fort|und stehen gern im Weg.']],
    uebersee: [['Es kam mit dem Schiff aus {o}, zwischen zwei Kisten. Auf dem Frachtbrief stand: ein Lied, gebraucht.', 'In {o} singt man es mit Tönen, die es hier nicht gibt. Man hat die nächstbesten genommen.'], ['Das Lied hat eine Fahrt gemacht|und kam ganz anders wieder.|Es hat drei Töne mitgebracht|und legte vier dort nieder.']],
    heim: [['Das Lied war lange fort und kam mit dem Schiff aus {o} zurück. Man erkennt es am Gang.'], ['Es ging als junges Lied aufs Meer|und kam als altes wieder.|Es hinkt ein wenig, bitte sehr,|dafür kennt’s fremde Lieder.']]
  }, { // Schummerlinge: drei Zeilen, kein Reim, viel Platz
    erst: [['Aus dem Berg mitgebracht. Dort dauert eine Strophe zwölf Jahre, hier hat man gekürzt.'], ['Tropf.|Lange nichts.|Tropf. Das war die erste Strophe.']],
    alt: [['So lange man denken kann, klingt der Berg so.'], ['Tropf.|Lange nichts.|Tropf. Das war die erste Strophe.']],
    eng: [['Der erste Ruf stammt noch aus {o}. Die anderen zwei hat hier jemand gefunden, im Dunkeln, mit dem Fuß.', 'Aus {o} mitgebracht, aber nur der erste Ruf. Der Rest war zu laut zum Tragen.'], ['Es wurde eng.|Jeder hörte jeden denken.|Da gingen wir.']],
    streit: [['Dasselbe Lied wie in {o}, nur andersherum: Was dort fällt, das steigt hier.'], ['In {o} hat jemand gehustet.|Wir haben es gehört.|Wir wohnen jetzt hier.']],
    traum: [['{n} hat das Lied geträumt, allerdings rückwärts. Bei Kerzenlicht merkt man es kaum.'], ['{n} hat geträumt,|wir seien anderswo.|Jetzt sind wir anderswo.']],
    sturm: [['Seit dem Sturm schwankt die Melodie. Man hält sich beim Singen an den Händen.'], ['Der Wind war da.|Er hat nichts gesagt.|Er hat nur mitgenommen.']],
    tod: [['An dieser Stelle sang {n}. Jetzt ist dort Stille, und niemand räumt sie weg.', '{n} sang diesen Ton so leise, dass man erst jetzt merkt, dass er fehlt.'], ['{n} hat die Kerze ausgemacht.|Wir sitzen noch.|Es riecht nach {ihm}.', '{n} ist still.|Das war {er} immer.|Jetzt fällt es auf.', 'Hier sang {n}.|Hier singt {n} nicht.|Man hört den Unterschied.', 'Eine Kerze weniger.|Es ist nicht viel dunkler.|Aber anders.'], 'Seit {n} tot ist, singt man das Lied nach oben, als würde man jemandem nachsehen.'],
    licht: [['Jemand hat eine Kerze angemacht. Das Lied hat sich zu ihr umgedreht.', 'Nach Jahren im tiefsten Stollen ist das Lied wieder heraufgekommen. Es blinzelt noch.'], ['Eine Kerze.|Dann zwei.|Man gewöhnt sich daran.', 'Es ist heller geworden.|Niemand war es.|Wir lassen es an.']],
    luecke: [['Niemand weiß mehr, wem die Stille gehörte. Jetzt klopft dort jemand auf Stein.', 'Die Kinder haben die Stille gefunden und etwas hineingelegt. Es klickt.'], ['Die Stille war leer.|Ein Kind hat geklopft.|Jetzt macht jemand auf.', 'Hier war eine Stille,|die jemandem gehörte.|Wir haben sie weitervermietet.']],
    fremder: [['{n} singt einen Ton, den es im Berg nicht gibt. Der Berg hat sich noch nicht geäußert.'], ['{n} kam aus dem Wasser.|{Er} hat laut Guten Tag gesagt.|Wir haben es {ihm} verziehen.']],
    koenig: [['{n} wünschte sich einen Anfang, bei dem man aufwacht.'], ['{n} trägt einen Topf.|Es ist kein Topf, sagt {er}.|Es ist ein Topf.']],
    topf: [['Der laute Anfang ist wieder weg. Man hat ihn in den Berg zurückgebracht.'], ['Der Topf ist wieder Topf.|Die Suppe weiß nichts davon.|Sie schmeckt nach Macht.']],
    tier: [['Eule {n} regiert. An einer Stelle darf sie mitsingen.'], ['Die Eule regiert.|Sie sagt: Schuhu.|Endlich spricht es jemand aus.']],
    glaube: [['Das Lied ist jetzt heilig. Zwischen den Tönen wird länger gewartet.'], ['Früher war es eine Geschichte.|Jetzt ist es wahr.|Bitte nicht nachfragen.']],
    spaltung: [['Über den letzten Ton konnte man sich nicht einigen. Hier bleibt er in der Luft.'], ['Sie beten mit offenen Augen,|wir mit geschlossenen.|So sehen wir sie nicht.']],
    hochzeit: [['{n} hat aus {o} ein zweites Echo mitgebracht.', '{n} summt im Schlaf ein Lied aus {o}. Man hat beschlossen, es zu mögen.'], ['{n} kam aus {o}|und summte etwas.|Jetzt summt es zu zweit.', '{n} brachte eine Kerze mit.|Sie brennt in einer anderen Farbe.|Wir sagen nichts.']],
    zwei: [['{n} kam aus {o} und hat eine Ziehharmonika mitgebracht. Man hat eine Decke darübergelegt. Sie spielt trotzdem.'], ['Du schläfst, ich wache.|Eine halbe Stunde lang|sind wir verheiratet.']],
    krieg: [['Es ist Krieg. Das Lied geht jetzt im Gleichschritt.'], ['Sie kamen am Mittag.|Wir haben geschlafen.|Es soll sehr schlimm gewesen sein.']],
    frieden: [['Der Gleichschritt ist weg. Das Lied darf wieder sitzen.'], ['Es ist Frieden.|Man hört ihn nicht.|Daran erkennt man ihn.']],
    ernte: [['Ein Takt ist jetzt sehr rund. Er handelt vom Kürbis.'], ['Der Kürbis ist groß.|Er leuchtet nicht.|Wir essen ihn trotzdem.']],
    dunkel: [['Seit dem herrlichen dunklen Mittag singt man schneller. Fast schon fröhlich.'], ['Mittags ging die Sonne aus.|Wir hatten gar nichts gesagt.|Nur gedacht.']],
    strandgut: [['Seit dem Fund springt ein Takt plötzlich weg. Er will wohl gesehen werden.'], ['Etwas lag am Wasser.|Es wartet.|Wir auch, aber wir wissen nicht, worauf.']],
    flasche: [['Stand auf dem Blatt aus der Flasche. Töne, die es im Berg nicht gibt, hat man zum nächsten gebeten.', 'Kam mit dem Wasser. {n} hat die Punkte im Dunkeln mit dem Finger gelesen.'], ['Eine Flasche.|Darin kein Wein, nur Töne.|Wir haben sie trotzdem geleert.', 'Jemand hat geschrieben.|Wir wissen nicht, wem.|Wir antworten leise.', 'Fünf Linien.|Dazwischen Dunkelheit mit Punkten.|Das können wir lesen.']],
    ohrwurm: [['Aus {o} herübergekommen, nachts, ohne zu klopfen. Es hat sich auf die Ohren gesetzt.', 'In {o} singt man es so laut, dass man es hier mitlernen musste.'], ['Ein Lied saß auf der Schwelle.|Wir haben es nicht hereingelassen.|Es war schon drin.', 'Das ist nicht unser Lied.|Wir singen es nur,|damit es endlich schläft.']],
    geerbt: [['Die letzten Leute aus {o} haben ihr Lied mitgebracht. Es war das Einzige, was noch warm war.'], ['In {o} brennt nichts mehr.|Das Lied kam allein den Weg herauf.|Wir haben ihm eine Kerze gegeben.']],
    wieder: [['Das Lied war ausgegangen. {n} hat die Flasche noch einmal aufgemacht und es wieder angezündet.'], ['Es war vergessen.|Dann war es wieder da.|Es hat nicht gefragt, wo wir waren.']],
    versungen: [['{n} hat sich versungen. Niemand wollte es laut sagen.', '{n} sang im Halbschlaf etwas anderes. Es passte besser.'], ['{n} sang einen Ton zu tief.|Er ist geblieben.|Unten war noch Platz.', '{n} hat sich geirrt.|Der Irrtum war schöner.|Wir geben es ungern zu.', 'Es war ein Versehen.|{n} hat sich entschuldigt.|Der Ton nicht.']],
    kinder: [['Die Kinder singen es so. Irgendwann waren die Kinder das Dorf.', 'Die Kinder kennen das Lied nur vom Lauschen an der Tür. So klingt es jetzt.'], ['Die Kinder singen es schneller.|Sie haben noch so viel vor|und so wenig Nacht.', 'Ein Kind hat gefragt, warum.|Wir wussten es nicht.|Jetzt geht das Lied anders.']],
    verloren: [['Ein paar Töne sind verschwunden. Man vermutet sie im Berg.', 'Man hat das Lied so leise gesungen, dass ein paar Töne nicht mehr ankamen.'], ['Ein Ton ist weg.|Wir haben im Berg nachgesehen.|Dort ist es jetzt etwas heller.', 'Das Lied wird leichter.|Jedes Jahr ein Ton.|Am Ende ist es vielleicht fertig.']],
    verziert: [['{n} kann keinen Ton allein lassen. Allein sei er im Dunkeln so klein.'], ['{n} singt viele kleine Töne.|Sie liegen überall.|Wir fegen morgens.', '{n} streut Töne wie Salz.|Man schmeckt sie|noch am nächsten Abend.']],
    hoch: [['{n} erreicht einen Ton, den sonst nur Fledermäuse singen. Deshalb kommt er jetzt vor.'], ['{n} geht hinauf.|Oben ist nicht mehr viel.|Aber das hat {er} für sich.', '{n} kann einen hohen Ton.|Die Fledermäuse nicken.|Wir hören ihn nicht.']],
    leer: [['Die letzten Leute aus {o} haben den Schluss mitgebracht. Dort singt ihn niemand mehr.'], ['In {o} ist es still.|Das wollten wir immer.|So nicht.']],
    not: [['In dem mageren Winter hat man das Lied gestreckt.', 'In dem mageren Winter hat man jeden Ton zweimal benutzt.'], ['Im Topf war Dunkelheit.|Wir haben sie umgerührt.|Sie wurde nicht mehr.', 'Es gab eine Suppe.|Es war dieselbe wie gestern.|Nicht die gleiche. Dieselbe.']],
    zank: [['Die Familien {a} und {b} fangen nicht mehr gleichzeitig an. Das hört man.'], ['Zwei Familien schweigen sich an.|Bei uns merkt man das erst|nach vier Jahren.', 'Zwei Familien.|Eine Kerze.|Jede bläst.']],
    fest: [['Vom gemeinsamen Fest ist ein Stück hängen geblieben. Es ist fröhlicher als der Rest.'], ['Wir haben gelacht.|Laut.|Es tut uns leid.']],
    markt: [['Ein Takt wurde auf dem Dämmerungsmarkt eingetauscht, gegen drei Kerzen.'], ['Ein Hering, eine Kerze.|Der Hering leuchtet nicht.|Wir haben es niemandem gesagt.']],
    tor: [['Seit draußen Leute wohnen, singt man noch leiser.'], ['Die Tür geht auf.|Draußen ist sehr viel draußen.|Wir hätten klopfen sollen.']],
    schiff: [['Ein Schiff aus {o} brachte einen Ton mit. Man hat ihn gewaschen und an den Anfang gestellt.'], ['Ein Schiff legt an.|Jemand singt.|Wir haben nicht geschlafen. Wir haben zugehört.']],
    uebersee: [['Aus {o}, mit dem Schiff. Man hat es im Dunkeln ausgepackt, damit es sich nicht erschreckt.'], ['Es kam übers Wasser.|Es tropft noch.|Wir lassen es liegen und summen.']],
    heim: [['Es war fort und kam aus {o} zurück. Es ist leiser geworden, das gefällt allen.'], ['Es war weg.|Es ist wieder da.|Es riecht nach woanders.']]
  }];
  const PRON = { m: { er: 'er', Er: 'Er', ihm: 'ihm', ihn: 'ihn', seinen: 'seinen' }, f: { er: 'sie', Er: 'Sie', ihm: 'ihr', ihn: 'sie', seinen: 'ihren' } };
  function words(k, kind, R, o, mu) { // Grund und Strophe; was das Dorf schon singt, kommt möglichst nicht noch einmal
    const T = TEXT[k][kind], put = s => s.replace(/\{(\w+)\}/g, (_, q) => (PRON[o.s] || PRON.m)[q] ?? o[q] ?? ''), old = (mu ? mu.h : []).map(v => v.t);
    let c = any(R, T[0]), t = o.t !== undefined ? T[1][o.t] : any(R, T[1].filter(x => !old.includes(put(x))).concat(T[1].every(x => old.includes(put(x))) ? T[1] : [])); if (T[2] && o.up) c = T[2]; return { c: put(c), t: put(t) };
  }

  // Stille Post mit dem Text aus der Flasche: Jedes Mal wird ein Wort falsch verstanden
  const VERHOERT = 'Liebe:Rübe Herz:Scherz Scherz:Sterz Nacht:Fracht Fracht:Tracht Licht:Gedicht Stern:Kern Sterne:Laterne Himmel:Schimmel Mond:Mohn Meer:Teer Meere:Beere Wind:Rind Haus:Maus Maus:Laus Welt:Geld Geld:Zelt Zeit:Kleid Traum:Baum Baum:Schaum Träume:Bäume Sonne:Tonne Tonne:Nonne Wald:Spalt Schnee:See See:Klee Klee:Tee Regen:Segen Tod:Brot Brot:Boot Blume:Krume Blumen:Krumen Seele:Kehle Kehle:Stelle Hand:Sand Sand:Wand Hände:Wände Berg:Zwerg Feuer:Steuer Engel:Bengel König:Honig Freude:Kreide Fluss:Kuss Kuss:Nuss Tränen:Zähnen Leben:Reben Lied:Glied Stein:Schwein Wein:Stein Tal:Schal Ruhe:Truhe Truhe:Schuhe Mut:Hut Hut:Huhn Glück:Stück Weg:Steg Steg:Speck Ferne:Laterne Morgen:Sorgen Sorgen:Orgel Abend:Raben Land:Sand Stadt:Salat Wasser:Fass Insel:Pinsel Flasche:Tasche Tasche:Asche Winter:Splitter Frühling:Frühstück Sommer:Kummer Kummer:Hummer Stille:Brille Brille:Rille Engeln:Bengeln Augen:Tauben Wolken:Molke Kind:Rind Mutter:Butter Vater:Kater Kater:Krater allein:zu klein schlafen:strafen weinen:meinen singen:springen springen:schwimmen gehen:drehen lieben:schieben fliegen:biegen träumen:räumen leise:Meise weit:breit still:Dill'.split(/ (?=[^ ]+:)/).map(x => x.split(':'));
  function verhoert(t, R) { const c = VERHOERT.map(([a, b]) => [new RegExp('(^|[^\\p{L}])' + a + '(?=$|[^\\p{L}])', 'u'), b]).filter(([re]) => re.test(t)); if (!c.length) return t; const [re, b] = any(R, c); return t.replace(re, '$1' + b); }
  const GESUNGEN = new Set(['versungen', 'kinder', 'verloren', 'verziert', 'hoch', 'zank', 'fest', 'markt', 'hochzeit', 'spaltung', 'eng', 'ohrwurm', 'geerbt', 'wieder', 'schiff', 'uebersee', 'heim']); // hier ändert sich das Lied, nicht das Leben

  // ---------- Öffentlich: Lied beginnen, vererben, verändern ----------
  const MAXV = 10;
  // Der Berg kennt nur ganze Teiltöne: Auf Nummer sechseinhalb schwingt nichts
  const rein = v => { v.n.forEach(b => b.forEach(x => { if (x[0] === (v.m ? 9 : -2)) x[0] = v.m ? 8 : -1; })); return v; };
  const seat = (R, m) => any(R, ROOT.slice(0, HIER).map((_, i) => i).filter(i => Math.abs(ROOT[i].q + MODE[m].q) <= 2)); // Grundton mit höchstens zwei Vorzeichen
  function first(k, seed, y, kind = 'erst', o = {}) {
    if (k > 1) return fern().first(k, seed, y, kind, o);
    const R = rng(seed), v = k ? rein(invent(k, R)) : invent(k, R), mu = { k, r: 0, i: k ? wpick(R, [[0, 4], [1, 3], [2, 2], [3, 2]]) : wpick(R, [[0, 4], [1, 3], [2, 2], [3, 2], [4, 1]]), h: [] };
    mu.r = k ? (o.r ?? Math.floor(R() * 3)) : seat(R, v.m); mu.h.push({ y, ...words(k, kind, R, o), ...v, f: '' }); return mu;
  }
  function change(mu, kind, seed, y, o = {}) { // hängt eine neue Fassung an
    if (mu.k > 1) return fern().change(mu, kind, seed, y, o); if (o.from && o.from.k > 1) o = { ...o, from: fern().heim(o.from, mu.k) };
    const R = rng(seed), k = mu.k, fl = mu.fl, old = fl ? zeichenlos(copy(cur(mu))) : cur(mu), v = copy(old); weit = fl ? 2 : 0; delete v.c; delete v.t; v.y = y; v.f = (v.f || '').replace(y - old.y > 3 || kind !== 'tod' ? /[TF]/g : /[F]/g, '');
    const [ops, flag] = k && kind === 'dunkel' ? [['heller', 'schnell'], 'F'] : DO[kind]; let ok = ops.length === 0, m0 = v.m; for (const p of ops) if (OP[p](v, k, R, o, mu) !== false) ok = true; if (!ok) return null; if (fl) { zeichenlos(v); if (!k) { sauber(v, m0); tidy(v, k); } } if (k) rein(v);
    if (flag) v.f = flag[0] === '-' ? v.f.replace(flag[1], '') : v.f.includes(flag) ? v.f : v.f + flag;
    if (kind === 'hochzeit' || kind === 'zwei' || (kind === 'fest' && !mu.g)) { const s = o.from && cur(o.from); if (s) mu.g = { k: o.from.k, i: o.from.i, o: o.o, n: s.n.map(b => (b.find(isN) || [0])[0]) }; }
    if (JSON.stringify(v.n) === JSON.stringify(old.n) && v.m === old.m && v.s === old.s && v.f === old.f && kind !== 'hochzeit' && kind !== 'zwei') return null;
    const { y: _, ...rest } = v, w = words(k, kind, R, { ...o, up: k && v.m && !m0 && kind === 'tod' }, mu); if (mu.txt && GESUNGEN.has(kind)) w.t = mu.txt = verhoert(mu.txt, R); mu.h.push({ y, ...w, ...rest }); if (mu.h.length > MAXV) mu.h.splice(1, 1); return cur(mu);
  }
  function inherit(from, kind, seed, y, o) { // ein neues Dorf nimmt das alte Lied mit und macht es anders
    if (from.k > 1) return fern().inherit(from, kind, seed, y, o);
    const R = rng(seed), k = from.k, mu = { k, r: from.r, i: from.i, h: [copy(cur(from))] }; if (from.g) mu.g = copy(from.g); if (from.fl) { mu.fl = from.fl; if (from.txt) mu.txt = from.txt; } weit = from.fl ? 2 : 0;
    if (!k && kind === 'streit') { const q = ROOT[from.r].q; let b = 0; ROOT.slice(0, HIER).forEach((x, i) => { if (Math.abs(x.q - q) > Math.abs(ROOT[b].q - q)) b = i; }); mu.r = b; }
    const n = KEY[k].length, j = Math.floor(R() * (n - 1)); mu.i = j >= from.i ? j + 1 : j;
    if (kind === 'eng' && from.fl) { const v = zeichenlos(mu.h[0]); weiter(v, k, R); if (k) rein(v); else { sauber(v, v.m); tidy(v, k); } const w = words(k, kind, R, o); if (mu.txt) w.t = mu.txt = verhoert(mu.txt, R); mu.h = [{ ...v, y, ...w, f: '' }]; return mu; }
    if (kind === 'eng') { const v = invent(k, R, cur(from)); if (k) rein(v); else mu.r = seat(R, v.m); delete mu.g; mu.h = [{ y, ...words(k, kind, R, o), ...v, f: '' }]; return mu; } // nur der Anfang blieb hängen, der Rest ist neu mu.h[0].f = (mu.h[0].f || '').replace(/[KZTF]/g, '');
    if (!change(mu, kind, seed + 1, y, { ...o, from })) { const v = copy(mu.h[0]); mu.h.push({ ...v, y, ...words(k, kind, R, o) }); } mu.h.shift(); return mu;
  }

  // Eine Melodie aus der Flasche wird zum Dorflied. v kommt fertig umgerechnet aus flasche.js, o: { r Grundton, i Instrument, fl Nummer, n und s wer es fand, t eigener Text }
  function flasche(k, v, seed, y, o) {
    if (k > 1) return fern().flasche(k, v, seed, y, o);
    const R = rng(seed), q = copy(v); if (k) rein(q); const w = words(k, 'flasche', R, { ...o, t: undefined }); return { k, r: o.r, i: o.i, fl: o.fl, ...(o.t ? { txt: o.t } : {}), h: [{ y, ...w, ...(o.t ? { t: o.t } : {}), n: q.n, u: q.u || [], m: q.m, b: q.b, s: q.s, f: '' }] };
  }

  // Der Berg kennt nur seine Teiltöne: Stufe d der Tonart m (mit Vorzeichen f) rutscht auf den nächstgelegenen. un = Untertonreihe. Gibt [Stufe, Abstand in Cent]
  function bergwaerts(d, f, m, un) { const c = pitch({ k: 0 }, m, d) + (f === '+' ? 100 : f === '-' ? -100 : 0); let best = 0, bc = 1e9; for (let i = -8; i < 17; i++) { const e = Math.abs(pitch({ k: 1 }, un, i) - c); if (e < bc) { bc = e; best = i; } } return [best, bc]; }
  // Ein Dorf übernimmt das Flaschenlied eines anderen, wenn nötig über die Grenze der Völker hinweg. own: das Lied, das es bisher sang
  function abschauen(from, own, kind, seed, y, o) {
    if (own.k > 1) return fern().abschauen(from, own, kind, seed, y, o); if (from.k > 1) from = { ...fern().heim(from, own.k), k: own.k, ...(from.fl ? { fl: from.fl } : {}), ...(from.txt ? { txt: from.txt } : {}) };
    const R = rng(seed), k = own.k, v = copy(cur(from)), treu = kind === 'wieder' && from.k === k; delete v.c; delete v.t; if (!treu) zeichenlos(v); weit = 2;
    if (from.k !== k) { const m = v.m; v.m = k ? (m > 2 ? 1 : 0) : (m ? 4 : 2); for (const b of [v.u || [], ...v.n]) for (const x of b) { if (x[0] === null) continue; if (k) x[0] = bergwaerts(x[0], x[2], m, v.m)[0]; if (x[2] === '+' || x[2] === '-') x[2] = ''; } tidy(v, k); }
    const mu = { k, r: k ? own.r : treu ? from.r : seat(R, v.m), i: own.i, fl: from.fl, ...(from.txt ? { txt: from.txt } : {}), h: [] }; if (!treu) any(R, [OP.schieben, OP.zieren, OP.schieben])(v, k, R, o, mu); if (k) rein(v); v.f = (v.f || '').replace(/[KZTF]/g, '');
    const w = words(k, kind, R, o); if (mu.txt) w.t = treu ? mu.txt : (mu.txt = verhoert(mu.txt, R)); mu.h.push({ ...v, y, ...w }); return mu;
  }

  // ---------- Begleitung ----------
  // Harmonien entstehen nachträglich zur fertigen Melodie: günstigster Weg durch die Dreiklänge der Tonart (Viterbi)
  const tri = (m, r) => [0, 2, 4].map(i => MODE[m].s[mod(r + i, 7)] + 12 * Math.floor((r + i) / 7));
  // Wie gern ein Dreiklang in der Tonart steht; die Farbe der Kirchentonarten bekommt Vorrang
  const LIKE = [[0, .3, 1.2, 9, .5, .8, 1.3], [0, .7, 1.1, .2, .1, .5, 9], [0, 1, 9, .4, .8, .9, .15], [0, .9, .8, .2, .6, 9, .3], [0, 9, .7, .5, .7, .3, .2], [0, .2, .9, .6, 9, .8, .5]];
  function harmonize(v) {
    const M = MET[v.b], S = M.seg, per = M.bar / S, N = v.n.length * per, W = Array.from({ length: N }, () => new Float64Array(7)), C = [0, 1, 2, 3, 4, 5, 6].filter(r => LIKE[v.m][r] < 9);
    v.n.forEach((b, i) => { let p = 0; for (const x of b) { if (x[0] !== null) for (let a = p, e = p + x[1]; a < e;) { const g = Math.floor(a / S), z = Math.min(e, (g + 1) * S); W[i * per + g][mod(x[0], 7)] += (z - a) * (a === p ? 1 + strength(v.b, a) * .7 : .8); a = z; } p = Math.round((p + x[1]) * 12) / 12; } });
    const own = (i, r) => { const w = W[i], t = w.reduce((a, b) => a + b, 0); let c = LIKE[v.m][r]; if (t) c += (1 - (w[r] + w[mod(r + 2, 7)] + w[mod(r + 4, 7)]) / t) * 6 - (w[r] / t) * .3; if (i === 0) c += r ? 1.2 : 0; if (i === N - 1) c += r ? 3 : -1; if (i === N / 2 - 1) c += r ? 0 : .8; return c; };
    const go = (a, b, i) => a === b ? (i % per ? 0 : .55) : (i % per ? .75 : 0) + ({ 3: 0, 4: .15, 1: .2, 6: .25, 5: .4, 2: .5 })[mod(b - a, 7)];
    let f = C.map(r => own(0, r)); const bk = [];
    for (let i = 1; i < N; i++) { const g = [], k = []; C.forEach((r, j) => { let m = 1e9, q = 0; C.forEach((s, l) => { const c = f[l] + go(s, r, i); if (c < m) { m = c; q = l; } }); g[j] = m + own(i, r); k[j] = q; }); bk.push(k); f = g; }
    let j = f.indexOf(Math.min(...f)); const o = [C[j]]; for (let i = N - 2; i >= 0; i--) { j = bk[i][j]; o.unshift(C[j]); } return o; // Stufe je Abschnitt
  }
  // Drei Töne nah an der vorigen Lage
  function voicing(t, last) { let best = null, bc = 1e9; for (let i = 0; i < 3; i++) for (let o = -3; o < 3; o++) { const c = [t[i], t[(i + 1) % 3] + (i > 1 ? 12 : 0), t[(i + 2) % 3] + (i > 0 ? 12 : 0)].map(x => x + o * 12); if (c[0] < 50 || c[2] > 69) continue; const d = last ? c.reduce((s, x, q) => s + Math.abs(x - last[q]), 0) : Math.abs(c[1] - 59); if (d < bc) { bc = d; best = c; } } return best || t; }

  // Textunterlegung: Welche Silbe fällt auf welche Note? Silben gehen auf lange und betonte Noten, der Rest wird gebunden. Eine Zeile beginnt mit ihrem Auftakt
  const VOK = { ei: 'a', ai: 'a', au: 'a', eu: 'o', äu: 'o', ie: 'i', ä: 'e', ö: 'e', ü: 'i', y: 'i' }, SYL = /ei|ai|au|äu|eu|ie|[aeiouäöüy]/g;
  function underlay(v, lines) {
    if ([v.u || [], ...v.n].some(b => b.some(x => x[3]))) { // steht schon fest, welche Silbe wohin gehört
      const T = (v.t || '').split('|').map(z => z.split(' ').filter(Boolean).length), alle = T.reduce((a, b) => a + b, 0) || 1, at = {}, words = []; let n = -1, y = 'a', l = 0;
      [[-1, v.u || []], ...v.n.map((b, i) => [i, b])].forEach(([b, ns]) => ns.forEach((x, j) => { if (x[3]) { const [w, h] = x[3], z = w.toLowerCase().match(SYL); if (h < 2) { let c = ++n % alle; l = 0; while (l < T.length - 1 && c >= T[l]) c -= T[l++]; } if (z) y = VOK[z[0]] || z[0]; words.push({ l, w, h, b, j }); } at[b + ':' + j] = { l, y }; })); return { at, words, genau: 1 };
    }
    const M = MET[v.b], ul = sum(v.u || []), unit = v.n.length / lines * M.bar, T = (v.t || '').split('|'), at = {}, words = [], L = Array.from({ length: lines }, () => []);
    [[-1, v.u || []], ...v.n.map((b, i) => [i, b])].forEach(([b, ns]) => { let p = b < 0 ? -ul : b * M.bar; ns.forEach((x, j) => { const l = clamp(Math.floor((p + ul) / unit), 0, lines - 1); at[b + ':' + j] = { l, y: 'a' }; if (isN(x)) L[l].push({ k: b + ':' + j, b, j, q: x[1] + strength(v.b, mod(p, M.bar)) * 1.5 }); p += x[1]; }); });
    L.forEach((ns, l) => {
      if (!ns.length) { if (T[l]) words.push({ l, w: T[l], b: Math.floor(l * v.n.length / lines), j: 0 }); return; }
      const ws = (T[l] || '').split(' ').filter(Boolean), sy = ws.flatMap((w, i) => (w.toLowerCase().match(SYL) || ['a']).map((x, n) => ({ y: VOK[x] || x, w: n ? null : ws[i] }))); if (!sy.length) return;
      let on = ns; if (sy.length < ns.length) { ns[0].q += 99; ns[ns.length - 1].q += 50; const keep = new Set(ns.slice().sort((a, b) => b.q - a.q).slice(0, sy.length)); on = ns.filter(n => keep.has(n)); }
      sy.forEach((s, i) => { const n = on[Math.floor(i * on.length / sy.length)]; if (!n.s) { n.s = 1; at[n.k].y = s.y; } if (s.w) words.push({ l, w: s.w, b: n.b, j: n.j }); }); let y = sy[0].y; ns.forEach(n => { if (n.s) y = at[n.k].y; else at[n.k].y = y; });
    });
    return { at, words };
  }

  // ---------- Aufführung ----------
  // Macht aus einer Fassung eine Liste von Klängen: t Beginn, d Dauer (s), m Tonhöhe (MIDI, gebrochen), v Stärke, i Instrument, p Rolle, b/j Takt und Note
  function perform(mu, v, o = {}) {
    if (mu.k > 1) return fern().perform(mu, v, o);
    const k = mu.k, M = MET[v.b], L = v.n.length, len = L * M.bar, ul = sum(v.u || []), F = v.f || '', soft = !!o.soft, R = rng(L * 977 + v.s * 31 + (o.seed || 0)), P = o.hz ?? tonic(mu, v), ev = [];
    const q = v.s / 2000 * (soft ? 1.16 : 1), N = o.passes || (soft ? 2 : mu.fl ? (len * q > 24 ? 2 : 3) : k ? 3 : v.b === '4/4' ? 2 : 3), end = N * len, jit = () => (R() - .5) * .012;
    // Zeit in Sekunden zu einer Stelle in Sechzehnteln; die letzten anderthalb Takte werden breiter
    const br = M.bar * 1.5, T = x => q * (x < end - br ? x : x + .32 * (x - end + br) ** 2 / br), at = (pass, b, p) => pass * len + ul + b * M.bar + p;
    const put = (x, l, m, vel, i, p, e = {}) => ev.push({ t: Math.max(0, T(x) + jit()), d: T(x + l) - T(x), m, v: vel, i, p, ...e });
    const note = x => P + pitch(mu, v.m, x[0]) / 100 + (x[2] === '+' ? 1 : x[2] === '-' ? -1 : 0), bars = [[-1, v.u || []], ...v.n.map((b, i) => [i, b])];
    // Melodie einmal durchgehen: Stelle, Note, Takt, Nummer
    const flach = mu.fl ? bars.flatMap(([, ns]) => ns) : null, lang = x => { let i = flach.indexOf(x), l = x[1]; while (flach[i + 1] && haelt(flach[i], flach[i + 1])) l += flach[++i][1]; return l; }; // gehaltene Töne klingen durch
    const mel = f => { let vor = null; for (const [b, ns] of bars) { let p = b < 0 ? -ul : 0; ns.forEach((x, j) => { if (!flach) f(p, x, b, j); else if (!haelt(vor, x)) f(p, x[0] === null ? x : [x[0], lang(x), x[2]], b, j); vor = x; p = Math.round((p + x[1]) * 12) / 12; }); } };
    const quiet = []; mel((p, x, b) => { if (x[2] === 't') quiet.push([b * M.bar + p, b * M.bar + p + x[1]]); }); const hush = x => quiet.some(([a, e]) => x >= a && x < e); // wo jemand fehlt, schweigen alle
    const lead = KEY[k][mu.i], lines = k ? 3 : 4, ly = underlay(v, lines).at, vow = (b, j) => (ly[b + ':' + j] || {}).y, crowd = clamp(Math.round((o.pop || 24) / 9), 2, 5), top = Math.max(...v.n.flat().filter(isN).map(note));
    if (o.nur) mel((p, x, b, j) => { const pos = at(0, b, p), st = strength(v.b, mod(p, M.bar)); if (x[0] === null) put(pos, x[1], 0, 0, '', 'r', { b, j, a: 1 }); else put(pos, x[1] * .95, note(x), .6 + st * .06, o.nur, 'mel', { b, j, a: 1, y: vow(b, j), n: 1 }); });
    else if (!k) {
      const H = harmonize(v), per = M.bar / M.seg, G = F.includes('G'), war = F.includes('M'), sad = F.includes('T'), gay = F.includes('F'), cho = (b, p) => H[Math.min(H.length - 1, b * per + Math.floor(p / M.seg))];
      const semi = r => tri(v.m, r).map(x => x + P), vo = []; let last = null; H.forEach((r, i) => { last = voicing(semi(r), last); vo[i] = last; }); const inCh = (d, r) => { const c = mod(d - r, 7); return c === 0 || c === 2 || c === 4; };
      const main = G ? 'stimmen' : sad ? 'saege' : lead, acc = G ? 'harmonium' : lead === 'laute' ? 'zieh' : 'laute';
      for (let s = 0; s < N; s++) {
        const full = s > 0 && !soft, grand = s === N - 1 && !soft;
        mel((p, x, b, j) => {
          const pos = at(s, b, p), st = strength(v.b, mod(p, M.bar)), vel = (soft ? .4 : .62) + st * .07 + (x[0] !== null && note(x) === top ? .08 : 0);
          if (x[2] === 'x') { put(pos, Math.min(2, x[1]), 60, .8, 'klatsch', 'x', { b, j, a: 1 }); if (x[1] >= 4) put(pos + x[1] / 2, 2, 60, .7, 'klatsch', 'x'); return; } if (x[0] === null) { put(pos, x[1], 0, 0, '', 'r', { b, j, a: 1 }); return; }
          const m = note(x), hold = x[1] * (main === 'laute' ? 1 : x[1] > 2 ? .93 : .86);
          put(pos, hold, m, vel, x[2] === '~' ? 'maeh' : main, 'mel', { b, j, a: 1, y: vow(b, j), n: crowd });
          if (full && !G) put(pos, hold, m > 79 ? m - 12 : m, vel * .62, x[2] === '~' ? 'maeh' : 'stimmen', 'chor', { y: vow(b, j), n: crowd });
          if (F.includes('K') && b === 0) put(pos, hold, m - (m > 74 ? 12 : 0), vel * .8, 'horn', 'horn');
          if (full && !mu.g && b >= 0) { // zweite Stimme: Terz darunter, auf betonten Zeiten nur Akkordtöne
            const r = cho(b, p); let d = x[0] - 2; if (st > 0 || x[1] >= 6) while (!inCh(d, r) && d > x[0] - 6) d--; put(pos, hold, P + pitch(mu, v.m, d) / 100, vel * .5, G ? 'stimmen' : sad ? 'floete' : lead === 'floete' ? 'zieh' : 'floete', 'zwei', { y: vow(b, j), n: 2 });
          }
        });
        if (full && mu.g) for (let b = 0; b < L; b++) for (let g = 0; g < per; g++) { // Stimme aus dem anderen Dorf: ihre Melodie, langsam, in unserer Harmonie
          const d0 = mu.g.n[(b * per + g) % mu.g.n.length], r = H[b * per + g]; let d = d0; for (let e = 0; e < 5 && !inCh(d, r); e++) d = d0 + (e % 2 ? 1 : -1) * Math.ceil((e + 1) / 2); while (P + pitch(mu, v.m, d) / 100 > 76) d -= 7;
          const l = b === L - 1 && ul ? Math.min(M.seg, M.bar - ul - g * M.seg) : M.seg; if (l > 0 && !hush(b * M.bar + g * M.seg)) put(at(s, b, g * M.seg), l * .95, P + pitch(mu, v.m, d) / 100, .4, KEY[mu.g.k][mu.g.i], 'zwei');
        }
        for (let b = 0; b < L; b++) {
          const room = b === L - 1 && ul ? M.bar - ul : M.bar, hit = (p, l, ms, vel, i, part) => { if (p < room && !hush(b * M.bar + p)) ms.forEach((m, n) => put(at(s, b, p) + (i === 'laute' ? n * .09 : 0), Math.min(l, room - p), m, vel, i, part)); };
          for (let g = 0; g < per; g++) {
            const i = b * per + g, c = vo[i], root = semi(H[i])[0], bass = root - 12 * Math.ceil((root - 52) / 12), fifth = bass + 7 > 53 ? bass - 5 : bass + 7, p0 = g * M.seg, lv = (soft ? .3 : full ? .5 : .42), low = tri(v.m, H[i])[2] - tri(v.m, H[i])[0] === 7 ? fifth : bass;
            if (s === N - 1 && b === L - 1 && g === 0) { hit(0, room, [bass, ...c], lv, acc === 'zieh' ? 'zieh' : acc, 'akk'); break; } // Schlussakkord
            if (G) { if (i === 0 || H[i] !== H[i - 1] || b % 2 === 0 && g === 0) hit(p0, M.seg * (H[i + 1] === H[i] && !(per === 2 && g === 1) ? 2 : 1), [bass, ...c], lv * .8, 'harmonium', 'akk'); }
            else if (soft || sad) c.concat(c[1]).slice(0, M.seg === 6 ? 3 : 4).forEach((m, n) => { const w = M.seg === 6 ? 2 : M.seg / 4 >= 3 ? 4 : 2; if (n * w < M.seg) hit(p0 + n * w, w * 2, [n ? m : bass], lv * (n ? .75 : 1), 'laute', n ? 'akk' : 'bass'); });
            else if (M.seg === 6) { hit(p0, 4, [g % 2 ? low : bass], lv, acc, 'bass'); hit(p0 + 4, 1.6, c, lv * .62, acc, 'akk'); }
            else if (M.seg === 12) { hit(p0, 4, [b % 2 || g ? low : bass], lv, acc, 'bass'); hit(p0 + 4, 2.4, c, lv * .62, acc, 'akk'); hit(p0 + 8, 2.4, c, lv * .56, acc, 'akk'); }
            else if (M.seg === 8) { hit(p0, 4, [g ? low : bass], lv, acc, 'bass'); hit(p0 + 4, 2.4, c, lv * .62, acc, 'akk'); }
            else M.grp.reduce((p, z, n) => { const n1 = M.grp.length, t = !n || n === (n1 > 3 ? 3 : n1 - 1) || n === 5; hit(p, 4, t ? [n ? low : bass] : c, lv * (t ? 1 : .62), acc, t ? 'bass' : 'akk'); if (z === 6) hit(p + 4, 1.6, c, lv * .56, acc, 'akk'); return p + z; }, 0); // ungerade Takte: Bass auf der Eins und dort, wo es hinkt
          }
          if (lead === 'leier' && !G && !soft) { hit(0, room, [P - 12 - (P > 68 ? 12 : 0), P - 5 - (P > 68 ? 12 : 0)], .2, 'leier', 'bordun'); M.grp.reduce((p, g) => { hit(p, 1, [P - 12], .3, 'schnarr', 'x'); return p + g; }, 0); }
          if (G && b % 4 === 0 && !soft) hit(0, 4, [P - (P > 66 ? 12 : 0)], b ? .16 : .28, 'glocke', 'x');
          if (war && !soft) M.grp.reduce((p, g, n) => { hit(p, 2, [n ? 47 : 43], n ? .4 : .7, 'trommel', 'x'); if (n === M.grp.length - 1) [g - 2, g - 1].forEach(z => hit(p + z, 1, [50], .3, 'trommel', 'x')); return p + g; }, 0);
          if (gay && grand) M.grp.reduce((p, g, n) => { if (n % 2 || v.b === '3/4' && n) hit(p, 2, [60], .34, 'klatsch', 'x'); return p + g; }, 0);
        }
      }
    } else {
      const two = KEY[1][(mu.i + 1) % 4], third = KEY[1][(mu.i + 2) % 4], war = F.includes('M'), f0 = P - 36; // P ist Teilton 8
      ev.push({ t: 0, d: T(end) + 1.5, m: f0, v: soft ? .3 : .45, i: 'bordun', p: 'bordun', w: v.m });
      for (let s = 0; s < N; s++) {
        const voice = (shift, i, g, p2, tilt = 0) => mel((p, x, b, j) => { // jede weitere Stimme ist dieselbe, nur später und leiser: Echo als Kanon
          const pos = at(s, b, p) + shift; if (x[0] === null || x[2] === 'x') { if (!p2) put(pos, x[1], 60, x[2] === 'x' ? .5 : 0, x[2] === 'x' ? 'klopf' : '', x[2] === 'x' ? 'x' : 'r', { b, j, a: 1 }); return; }
          if (pos >= end - 1) return; const st = strength(v.b, p), m = note(x); put(pos, x[1] * (x[1] > 4 ? 1 : 1.25), (g < 1 && o.temper ? Math.round(m) : m) + tilt, ((soft ? .4 : .62) + st * .05) * g, x[2] === '~' ? 'uhu' : i, p2 || 'mel', p2 ? {} : { b, j, a: 1 });
        });
        voice(0, lead, 1);
        if (F.includes('K') && !soft) v.n[0].forEach((x, j) => isN(x) && put(at(s, 0, sum(v.n[0].slice(0, j))), x[1], note(x) - 12, .4, 'horn', 'horn'));
        if (s === 0 || soft) v.n.forEach((b, i) => { const r = b[b.length - 1], z = b.filter(isN).slice(-2); if (r[0] !== null || r[2] || r[1] < 6 || !z.length) return; const a = M.bar - r[1]; z.forEach((x, n) => put(at(s, i, a + n * 2 + 1), 3, note(x), .2 - n * .04, two, 'echo')); }); // der Berg antwortet
        if (s >= 1 && !soft) voice(M.bar, mu.g && !mu.g.k ? 'zieh' : mu.g ? KEY[mu.g.k][mu.g.i] : two, .42, 'echo', mu.g && !mu.g.k ? -12 : 0);
        if (s >= 2 && !soft) voice(M.bar * 2, third, .3, 'echo', third === 'horn' || third === 'berg' ? -12 : 0);
        if (F.includes('F') && s === N - 1) v.n.forEach((b, i) => [0, 2, 4, 7].forEach((d, n) => put(at(s, i, n * 2), 6, P + pitch(mu, v.m, d) / 100 + 12, .14, 'glas', 'echo')));
        if (war && !soft) for (let b = 0; b < L; b++) M.grp.reduce((p, g, n) => { put(at(s, b, p), 2, n ? 45 : 40, n ? .28 : .5, 'trommel', 'x'); return p + g; }, 0);
        for (let i = 0; i < 3; i++) if (R() < .7) put(at(s, Math.floor(R() * L), Math.floor(R() * M.bar)), 1, P + 12 + pitch(mu, 0, Math.floor(R() * 7)) / 100, .16 + R() * .12, 'tropf', 'x');
      }
    }
    ev.sort((a, b) => a.t - b.t); return { ev, len: T(end), pass: q * len, N, lines, at: ly, q, ul, bars: L, barLen: M.bar };
  }
  // Grundton, wie man ihn schreibt: Mit acht Kreuzen will niemand spielen, dann heißt Gis eben As
  function wurzel(mu, v) { const R = ROOT[mu.r], q = MODE[v.m].q; return Math.abs(R.q + q) <= 7 ? R : ROOT.find(x => mod(x.p - R.p, 12) === 0 && Math.abs(x.q + q) <= 7) || R; }
  // Wie ein Mensch die Tonart nennt. Die Schummerlinge schreiben ihre Lieder wie für ein Naturhorn: notiert in C, klingend im Ton des Bergs
  const keyName = (mu, v) => mu.k > 1 ? fern().keyName(mu, v) : mu.k ? (v.m ? 'Untertonreihe' : 'Obertonreihe') + ' auf ' + ['G', 'A', 'F'][mu.r % 3] : (n => v.m === 1 ? n + '-Dur' : v.m === 4 ? n[0].toLowerCase() + n.slice(1) + '-Moll' : n + '-' + MODE[v.m].n)(wurzel(mu, v).n);

  const lib = { path, table, any, wpick, copy, clamp, rein, tidy, home, seat, refit, sauber };
  return { lib, zeilen: k => k > 1 ? fern().zeilen(k) : k ? 3 : 4, OVN: [8, 9, 10, 11, 12, 13, 14], UNN: [16, 14, 13, 12, 11, 10, 9], underlay, harmonize, voicing, tri, perform, keyName, wurzel, isN, rng, mod, first, change, inherit, flasche, abschauen, verhoert, bergwaerts, haelt, zaehler, sum, cur, pitch, tonic, strength, gaps, MODE, ROOT, MET, INS, KEY, TEXT, DO, OP, OVER, UNDER };
})();
if (typeof module !== 'undefined') module.exports = Song;
