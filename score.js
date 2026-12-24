// Notenstich: macht aus einer Liedfassung ein Notenbild als SVG. Alle Zeichen sind hier selbst gezeichnet.
// Strandleute stehen in ihrer Tonart. Schummerlinge schreiben wie für ein Naturhorn: notiert in C, darüber die Nummer des Teiltons.
// Wie die fernen Völker schreiben, sagt Fern.stave.
const createScore = (() => {
  const f2 = v => Math.round(v * 100) / 100, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), md = (a, b) => ((a % b) + b) % b;
  const STEP = [0, 2, 4, 5, 7, 9, 11], SHARP = [10, 7, 11, 8, 5, 9, 6], FLAT = [6, 9, 5, 8, 4, 7, 3]; // Staffelung der Vorzeichen, Schritt 0 = c'

  // ---------- Zeichen, Maßeinheit ist der Abstand zweier Notenlinien ----------
  const ell = (cx, cy, rx, ry, rot = 0, n = 22) => { const c = Math.cos(rot), s = Math.sin(rot); let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, x = Math.cos(a) * rx, y = Math.sin(a) * ry; d += (i ? 'L' : 'M') + f2(cx + x * c - y * s) + ' ' + f2(cy + x * s + y * c); } return d + 'Z'; };
  // Strich mit wechselnder Breite entlang einer weichen Linie, wie mit der Feder gezogen
  function pen(pts, n = 9) {
    const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), q = [];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n + (i === pts.length - 2 ? 1 : 0); k++) q.push([0, 1, 2].map(j => cr(P(i - 1)[j], P(i)[j], P(i + 1)[j], P(i + 2)[j], k / n)));
    const L = [], R = []; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = Math.max(.02, p[2]) / 2; L.push([p[0] - dy / l * w, p[1] + dx / l * w]); R.push([p[0] + dy / l * w, p[1] - dx / l * w]); });
    return 'M' + L.concat(R.reverse()).map(p => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z';
  }
  const CLEF = pen([[.12, 3.36, .1], [-.42, 3.18, .14], [-.38, 2.5, .17], [.22, 2.14, .2], [.92, 2.5, .3], [1.08, 3.2, .34], [.66, 3.84, .22], [-.1, 4.02, .16], [-.92, 3.68, .24], [-1.28, 2.84, .36], [-1.02, 1.9, .34], [-.3, 1.02, .28], [.34, .28, .24], [.66, -.5, .17], [.56, -1.24, .1], [.3, -1.38, .08], [.02, -1.0, .2], [-.1, -.3, .26], [.06, 1, .18], [.36, 3, .14], [.6, 4.6, .13], [.54, 5.3, .14], [.12, 5.72, .16], [-.38, 5.54, .14]]) + ell(-.42, 5.2, .36, .36);
  const G = {
    sharp: 'M-.26-1.18h.13V1.32h-.13ZM.14-1.32h.13V1.18h-.13ZM-.52-.36L.52-.7V-.36L-.52-.02ZM-.52 .54L.52 .2V.54L-.52 .88Z', dsharp: 'M-.42-.42L0-.1 .42-.42V-.2L.2 0 .42 .2V.42L0 .1-.42 .42V.2L-.2 0-.42-.2Z',
    flat: 'M-.42-2.05h.13V-.32C-.1-.62 .5-.6 .5-.12 .5 .3 .02 .54-.42 .86ZM-.29 .02V.5C0 .28 .2 .08 .2-.12 .2-.4-.16-.32-.29 .02Z', natural: 'M-.32-1.45h.13V-.42L.32-.6V1.45H.19V.42L-.32 .6ZM-.19-.06V.24L.19 .1V-.2Z',
    fl1: 'M0 0C.08 .62 .42 .9 .76 1.36 1.14 1.86 1.16 2.5 .84 3.2 .96 2.44 .72 1.8 0 1.36Z', r4: 'M-.26-1.5L.4-.62C.02-.3 .02-.02 .5 .62-.06 .4-.3 .72 .1 1.4-.66 1-.58 .28 .06 .34L-.46-.34C-.04-.74 .02-1-.26-1.5Z',
    r8: ell(-.32, -.56, .26, .26) + 'M-.5-.5C-.1-.24 .22-.4 .5-.86L.62-.8-.02 1.1-.16 1.06 .32-.36C.06-.16-.34-.14-.5-.5Z', r16: ell(-.18, -.56, .25, .25) + ell(-.42, .42, .25, .25) + 'M-.36-.5C0-.24 .32-.4 .6-.86L.72-.8-.14 2.06-.28 2.02 .12 .6C-.14 .8-.46 .84-.6 .48-.24 .72 .08 .54 .22 .28L.42-.36C.16-.16-.2-.14-.36-.5Z'
  };
  const HEAD = { 4: ell(0, 0, .66, .45, -.42), 8: ell(0, 0, .68, .47, -.42) + ell(0, 0, .55, .2, -.62).replace(/^M/, 'M'), 16: ell(0, 0, .88, .48) + ell(0, 0, .46, .27, .9), x: 'M-.5-.42L-.36-.52 0-.12 .36-.52 .5-.42 .13 0 .5 .42 .36 .52 0 .12-.36 .52-.5 .42-.13 0Z' };

  // Vierteltöne: halbes Kreuz und gespiegeltes B. Die Dreizehner schreiben statt mit Violinschlüssel mit einem Dreieck, dessen Fuß auf ihrem C steht
  G.hsharp = 'M-.065-1.3h.13V1.3h-.13ZM-.38-.36L.38-.64V-.3L-.38-.02ZM-.38 .46L.38 .18V.52L-.38 .8Z'; G.hflat = 'M.42-2.05h-.13V-.32C.1-.62-.5-.6-.5-.12-.5 .3-.02 .54 .42 .86ZM.29 .02V.5C0 .28-.2 .08-.2-.12-.2-.4 .16-.32 .29 .02Z';
  const DREIECK = 'M-1.05 4.12L.1 .1 1.25 4.12ZM-.62 3.86H.8L.1 1.42Z', LAUT = { 0: 'mäh', 1: 'uhu', 2: 'fffch', 3: 'hatschi', 4: 'unk', 5: 'krah', 6: 'zisch', 7: 'uhu' }, ACC = { 1: ['sharp'], 0: ['natural'], '-1': ['flat'], 2: ['dsharp'], '-2': ['flat', 'flat'], .5: ['hsharp'], '-0.5': ['hflat'], 1.5: ['sharp', 'hsharp'], '-1.5': ['flat', 'hflat'] };
  G.r32 = ell(-.02, -1.06, .24, .24) + ell(-.22, -.08, .24, .24) + ell(-.44, .9, .24, .24) + 'M-.2-1C.12-.74 .42-.9 .68-1.36L.8-1.3-.2 2.4-.34 2.36 .04 .92C-.2 1.16-.5 1.2-.62 .84-.26 1.1 .04 .96 .16 .5L.3-.02C.06 .2-.24 .22-.4-.1-.08 .16 .26 .04 .38-.34L.52-.84C.26-.62-.06-.62-.2-1Z';
  // Bassschlüssel für tiefe Melodien aus der Flaschenpost
  const BASS = ell(-.55, 1.12, .4, .4) + pen([[-.86, 1.1, .1], [-.72, .42, .16], [-.1, .02, .22], [.62, .34, .34], [.86, 1.1, .4], [.56, 2.12, .3], [-.12, 2.98, .18], [-1.02, 3.56, .08]]) + ell(1.52, .5, .19, .19) + ell(1.52, 1.5, .19, .19);

  // ---------- Rhythmus: lange Werte an den Zählzeiten teilen und binden ----------
  const OKV = [24, 16, 12, 8, 6, 4, 3, 2, 1.5, 1, .75, .5, .25], PUNKT = [24, 12, 6, 3, 1.5, .75], fahnen = d => d < 1 ? 3 : d < 2 ? 2 : 1;
  function split(b, p, d, frei) {
    const M = Song.MET[b]; if (frei && M.grp[0] % 4 === 0 && p % 4 === 0 && [6, 8, 12].includes(d) && p + d <= M.bar) return [[p, d]]; // ferne Völker: punktiert ab jedem Viertel
    const edge = [0]; M.grp.forEach(g => edge.push(edge[edge.length - 1] + g)); const out = [];
    while (d > 0) { const next = edge.find(e => e > p) ?? M.bar, on = edge.includes(p); let t = OKV.find(o => o <= d && (on ? o < 6 || edge.includes(p + o) || p + o >= M.bar && o === d : p + o <= next || o === d && o <= 4 && b !== '6/8')); if (!t) t = OKV.find(o => o <= Math.min(d, next - p)) || d; out.push([p, t]); p = Math.round((p + t) * 12) / 12; d = Math.round((d - t) * 12) / 12; } return out;
  }
  const wide = d => ({ 1: 1.75, 2: 2.1, 3: 2.5, 4: 2.75, 6: 3.3, 8: 3.7, 12: 4.4, 16: 5, 24: 5.6 })[d] || Math.max(1.5, 1.75 + Math.log2(d) * .52);
  // Triolen und Verwandte: Was in keinen gewöhnlichen Notenwert passt, gehört unter eine Klammer. Gibt je Note { w geschriebener Wert, g Gruppe, z Ziffer } oder null
  function ntolen(b, ns, p0 = 0) {
    const T = x => Math.round(x * 12), out = ns.map(() => null); if (ns.every(x => T(x[1]) % 6 === 0 || T(x[1]) % 9 === 0)) return out; const E = []; let p = T(p0), id = 0; ns.forEach(x => { E.push([p, p + T(x[1])]); p += T(x[1]); });
    for (let i = 0; i < ns.length; i++) { const l = E[i][1] - E[i][0]; if (out[i] || l % 6 === 0 || l % 9 === 0) continue;
      search: for (const W of Song.MET[b].grp[0] === 6 ? [24, 72, 144] : [24, 48, 96, 192]) { const g = Math.floor(E[i][0] / W) * W, a = E.findIndex(e => e[0] === g), z = E.findIndex(e => e[1] === g + W); if (a < 0 || z < i || a > i || out.slice(a, z + 1).some(Boolean)) continue;
        for (const n of [3, 5, 6, 7, 9, 10, 11, 12, 13]) { const u = W / n, K = E.slice(a, z + 1).map(e => Math.round((e[1] - g) / u) - Math.round((e[0] - g) / u)); if (!E.slice(a, z + 1).every((e, q) => [1, 2, 3, 4, 6, 8].includes(K[q]) && Math.abs(Math.round((e[0] - g) / u) * u - (e[0] - g)) < 1.01)) continue; const m = W === 72 || W === 144 ? (n > 5 ? 6 * (W / 72) : 3 * (W / 72)) : 2 ** Math.floor(Math.log2(n)); id++; for (let q = a; q <= z; q++) out[q] = { w: K[q - a] * W / 12 / m, g: id, z: n, a: q === a, e: q === z, m }; break search; } } }
    return out;
  }

  let meas = null; const textW = (s, px) => { if (typeof document === 'undefined') return s.length * px * .46; meas = meas || document.createElement('canvas').getContext('2d'); meas.font = `500 ${px}px 'Alegreya Sans'`; return meas.measureText(s).width; };

  // width: Breite in Pixeln. Gibt das Markup und die Lage der Noten zurück
  function engrave(mu, v, width, o = {}) {
    const k = mu.k, S = k > 1 ? (typeof Fern !== 'undefined' ? Fern : require('./fern.js')).stave(mu, v) : null, M = Song.MET[v.b], L = v.n.length, per = o.per || (S && S.per || (M.bar < 10 ? 4 : 2)), sys = Math.ceil(L / per), P = o.hz ?? Song.tonic(mu, v), root = S ? null : Song.wurzel(mu, v), ks = S ? S.ks || 0 : k ? 0 : root.q + Song.MODE[v.m].q, PN = v.m ? Song.UNN : Song.OVN;
    const base = S ? S.base : k ? 7 : root.l + 7 * Math.round((P - 60 - root.p) / 12), key = Array(7).fill(0); for (let i = 0; i < Math.abs(ks); i++) key[ks > 0 ? [3, 0, 4, 1, 5, 2, 6][i] : [6, 2, 5, 1, 4, 0, 3][i]] = Math.sign(ks);
    // Ferne Völker: Linie je Stufe und eigene Vorzeichnung (Vierteltöne, eigene Schrift)
    const eigen = S && (S.viertel || S.eigen) ? S.map.flatMap((l, d) => { const a = S.viertel ? S.viertel[d] / 2 : S.eigen.includes(d) ? -1 : 0; if (!a) return []; let st = base + l; while (st > 9) st -= S.span; while (st < 3) st += S.span; return [[st, a, l]]; }) : [], el = {}; eigen.forEach(([, a, l]) => { el[l] = a; });
    const nks = Math.abs(ks) || eigen.length, vz = st => S && !S.ks ? el[md(st - base, S.span)] || 0 : key[md(st, 7)];
    const spell = x => { // Schritt im System und Vorzeichen
      if (S) { const n = S.map.length, d = md(x[0], n), st = base + S.span * Math.floor(x[0] / n) + S.map[d]; return [st, (S.chrom ? S.chrom[d] : vz(st)) + (x[2] === '+' ? 1 : x[2] === '-' ? -1 : 0)]; }
      const st = base + x[0]; if (!k) return [st, key[md(st, 7)] + (x[2] === '+' ? 1 : x[2] === '-' ? -1 : 0)];
      const semi = Math.round(Song.pitch(mu, v.m, x[0]) / 100) + (x[2] === '+' ? 1 : x[2] === '-' ? -1 : 0); return [st, semi - (12 * Math.floor(x[0] / 7) + STEP[md(x[0], 7)])];
    };
    const tief = o.hz !== undefined && (() => { let s = 0, l = 0; for (const b of v.n) for (const x of b) if (x[0] !== null) { s += (P + Song.pitch(mu, v.m, x[0]) / 100) * x[1]; l += x[1]; } return s / Math.max(1, l) < 58; })(), off = tief ? 12 : 0; let vor = null, letzt = null, ng = 0;
    // Zwölf Töne zählen mit: zweimal vorwärts, zweimal rückwärts
    const nr = {}; if (S && S.nr) [[0, 1], [2, 3], [L - 4, L - 3], [L - 2, L - 1]].forEach((z, l) => { let n = 0; z.forEach(b => v.n[b].forEach((x, j) => { n++; nr[b + ':' + j] = l < 2 ? n : 13 - n; })); });
    const zl = b => Math.max(0, Math.min(Song.zeilen(k) - 1, Math.floor(b * Song.zeilen(k) / L)));
    const ly = Song.underlay(v, Song.zeilen(k)), silbe = {}, rows = Array.from({ length: sys }, () => ({ bars: [], words: [] })), at = {}; let legend = {};
    [[-1, v.u || []], ...v.n.map((b, i) => [i, b])].forEach(([b, ns]) => {
      if (!ns.length) return; const seen = {}, items = [], nt = ntolen(v.b, ns, b < 0 ? M.bar - (v.u || []).reduce((s, x) => s + x[1], 0) : 0); let p = b < 0 ? M.bar - (v.u || []).reduce((s, x) => s + x[1], 0) : 0; const whole = ns.length === 1 && ns[0][0] === null && !ns[0][2];
      ns.forEach((x, j) => { const parts = whole || nt[j] ? [[p, x[1]]] : split(v.b, p, x[1], S), held = Song.haelt(vor, x); vor = x; if (held && letzt) letzt.over = 1; parts.forEach(([q, l], n) => { const d = nt[j] ? nt[j].w : l, it = { b, j, p: q, d, l, nt: nt[j] && { ...nt[j], g: ng + nt[j].g }, held: held && !n, tie: n > 0, more: n < parts.length - 1, t: x[0] === null ? 'r' : x[2] === 'x' ? 'x' : 'n', whole, sign: x[2] }; if (x[2] === 'x') it.t = 'x'; if (it.t === 'x') it.st = 6; else if (it.t === 'n') { const [st, al] = spell(x); it.st = st + off; const was = seen[st] ?? (S ? vz(st) : k ? 0 : key[md(st, 7)]); if (!n && !held && (al !== was || S && S.chrom && al)) it.acc = al; if (!held) seen[st] = al; if (S) { if (!n && !held) { if (S.tag) it.no = S.tag(x[0]); else if (S.nr) it.no = nr[b + ':' + j]; if (S.marke && S.marke(x[0])) it.say = 'Wolf'; } } else if (k && !n && !x[2]) it.no = PN[md(x[0], 7)] * (v.m ? 2 ** -Math.floor(x[0] / 7) : 2 ** Math.floor(x[0] / 7)); } if (x[2] === 't' && !n) { it.dead = 1; legend.t = 1; } if (x[2] === '~' && !n) { it.say = LAUT[k]; } items.push(it); if (it.t === 'n') letzt = it; }); p = Math.round((p + x[1]) * 12) / 12; }); ng += 20;
      rows[b < 0 ? 0 : Math.floor(b / per)].bars.push({ b, items });
    });
    // Breite je System, daraus der Maßstab
    if (ly.genau) ly.words.forEach(w => silbe[w.b + ':' + w.j] = w); const sp0 = o.sp || 7.6;
    const zwei = Song.zaehler(v.b)[0] > 9 ? .8 : 0, front = i => 2.9 + nks * .88 + (i ? 0 : 2.1 + zwei); rows.forEach((r, i) => { r.min = front(i) + .4; r.bars.forEach(B => { B.w = .9; B.items.forEach(it => { it.w = it.whole ? 5 : wide(it.l) + (it.acc !== undefined ? .95 : 0); const w = !it.tie && silbe[it.b + ':' + it.j]; if (w) it.w = Math.max(it.w, (textW(w.w, 14) + (w.h === 1 || w.h === 2 ? 9 : 5)) / sp0); B.w += it.w; }); r.min += B.w; }); });
    const breit = Math.max(...rows.map(r => r.min)); if ((mu.fl || S || o.hz !== undefined) && per > 1 && breit * 5.4 > width) return engrave(mu, v, width, { ...o, per: per === 3 ? 1 : per / 2 });
    const sp = Math.max(mu.fl ? 4 : 5.4, Math.min(o.sp || 7.6, width / breit)), W = width / sp; let y0 = 0, out = '';
    const put = (d, x, y, c = '') => `<path d="${d}" transform="translate(${f2(x)} ${f2(y)})"${c}/>`, line = (x1, y1, x2, y2, w) => `<path d="M${f2(x1)} ${f2(y1)}L${f2(x2)} ${f2(y2)}" stroke="currentColor" stroke-width="${w}" fill="none"/>`, Y = st => 4 - (st - 2) / 2;
    const px = o.px || 15;
    rows.forEach((r, ri) => {
      let s = '', lo = 4.6, hi = -1.5, x = front(ri); const fix = x + .4 + r.bars.reduce((a, B) => a + .9, 0), flex = r.min - fix, stretch = Math.max(1, (W - fix) / flex);
      for (let i = 0; i < 5; i++) s += line(0, i, W, i, .125); s += put(S && S.eigen ? DREIECK : tief ? BASS : CLEF, 1.35, 0, S && S.eigen ? ' fill-rule="evenodd"' : ''); hi = Math.min(hi, -1.5); lo = 5.7;
      for (let i = 0; i < Math.abs(ks); i++) s += put(ks > 0 ? G.sharp : G.flat, 3.2 + i * .88, Y((ks > 0 ? SHARP : FLAT)[i] - (tief ? 2 : 0))); eigen.forEach(([st, a], i) => { s += put(G[ACC[a][0]], 3.2 + i * .88, Y(st + (tief ? -2 : 0))); }); if (!ri) { const [a, b] = Song.zaehler(v.b), tx = front(0) - 1.05 - zwei / 3; s += `<text class="ts" x="${f2(tx)}" y="1.86">${a}</text><text class="ts" x="${f2(tx)}" y="3.86">${b}</text>`; }
      r.bars.forEach((B, bi) => {
        x += .9; const its = B.items; its.forEach(it => { const w = it.w * stretch - (it.acc !== undefined ? .95 * stretch : 0); it.x = x + (it.acc !== undefined ? 1.15 : 0) + .5; if (it.whole) it.x = x + it.w * stretch / 2; x += Math.max(it.w * stretch, w); });
        // Balkengruppen
        const M2 = M.grp; let e = 0; const ends = M2.map(g => e += g), grp = its.map(it => ends.findIndex(z => it.p < z)); let run = []; const runs = [], flush = () => { if (run.length > 1) runs.push(run); run = []; };
        its.forEach((it, i) => { if (it.t !== 'r' && it.d < 4) { if (run.length && grp[its.indexOf(run[0])] !== grp[i]) flush(); run.push(it); } else flush(); }); flush();
        const beamed = new Set(runs.flat());
        for (const it of its) {
          if (it.t === 'r') { const h = it.whole ? 16 : it.d >= 16 ? 16 : it.d >= 8 ? 8 : it.d >= 4 ? 4 : it.d >= 2 ? 2 : it.d >= 1 ? 1 : .5, g = h === 16 ? `<path d="M-.62 0h1.24v.5h-1.24Z" transform="translate(${f2(it.x)} 1)"/>` : h === 8 ? `<path d="M-.62-.5h1.24v.5h-1.24Z" transform="translate(${f2(it.x)} 2)"/>` : put(G[{ 4: 'r4', 2: 'r8', 1: 'r16', .5: 'r32' }[h]], it.x, h === 4 ? 2 : 1.75); s += `<g data-n="${it.b}:${it.j}" class="rest${it.dead ? ' dead' : ''}">${g}${!it.whole && PUNKT.includes(it.d) ? put(ell(0, 0, .19, .19), it.x + 1, 1.5) : ''}${it.dead ? `<text class="mk" x="${f2(it.x)}" y="-.75">†</text>` : ''}</g>`; if (it.dead) hi = Math.min(hi, -2.4); (at[it.b + ':' + it.j] = at[it.b + ':' + it.j] || { x: it.x, r: ri }); continue; }
          it.y = Y(it.st); if (!beamed.has(it)) it.up = S && S.stiel ? zl(it.b) % 2 === 0 : it.t === 'x' || it.st < 6;
        }
        for (const g of runs) { const far = g.reduce((a, q) => Math.abs(q.st - 6) > Math.abs(a.st - 6) ? q : a), up = S && S.stiel ? zl(g[0].b) % 2 === 0 : g.some(q => q.t === 'x') || far.st < 6, d = up ? -1 : 1, a = g[0], z = g[g.length - 1], sx = q => q.x + (up ? .6 : -.6); let sl = Math.max(-.16, Math.min(.16, (z.y - a.y) / Math.max(1, z.x - a.x) * .5)), y1 = a.y + d * 3.3; const need = Math.max(...g.map(q => { const by = y1 + sl * (sx(q) - sx(a)); return d < 0 ? by - (q.y - 2.7) : (q.y + 2.7) - by; })); if (need > 0) y1 += d * need; g.forEach(q => { q.up = up; q.sy = y1 + sl * (sx(q) - sx(a)); }); a.beam = { g, sl, y1, up, sx }; }
        for (const it of its) {
          if (it.t === 'r') continue; const stem = it.d < 16, h = it.t === 'x' ? 'x' : it.d >= 16 ? 16 : it.d >= 8 ? 8 : 4, sx = it.x + (it.up ? .6 : -.6), ey = it.sy ?? it.y + (it.up ? -1 : 1) * Math.max(3.4, it.up ? it.y - 2 : 2 - it.y); let g = '';
          for (let q = 0; q >= it.st; q -= 2) g += line(it.x - 1.02, Y(q), it.x + 1.02, Y(q), .12); for (let q = 12; q <= it.st; q += 2) g += line(it.x - 1.02, Y(q), it.x + 1.02, Y(q), .12);
          g += put(HEAD[h], it.x, it.y, h === 8 || h === 16 ? ' fill-rule="evenodd"' : ''); if (stem) g += line(sx, it.y + (it.up ? -.12 : .12), sx, ey, .13); if (it.d < 4 && !beamed.has(it)) for (let q = 0; q < fahnen(it.d); q++) g += `<path d="${G.fl1}" transform="translate(${f2(sx - .06)} ${f2(ey + (it.up ? 1 : -1) * q * .85)})${it.up ? '' : ' scale(1 -1)'}"/>`;
          if (PUNKT.includes(it.d)) g += put(ell(0, 0, .2, .2), it.x + 1.1, it.y - (md(it.st, 2) ? 0 : .5)); if (it.acc !== undefined) { (ACC[it.acc] || ['natural']).forEach((q, i) => { g += put(G[q], it.x - 1.32 - i * .63, it.y); }); }
          if (it.beam) { const { g: q, sl, y1, up, sx: X } = it.beam, bar = (a, b, n) => { const u = (up ? 1 : -1) * n * .78, t = up ? .5 : -.5, ya = y1 + sl * (a - X(q[0])) + u, yb = y1 + sl * (b - X(q[0])) + u; return `<path d="M${f2(a - .06)} ${f2(ya)}L${f2(b + .06)} ${f2(yb)}L${f2(b + .06)} ${f2(yb + t)}L${f2(a - .06)} ${f2(ya + t)}Z"/>`; }; s += bar(X(q[0]), X(q[q.length - 1]), 0); for (const e of [1, 2]) q.forEach((n, i) => { const ja = m => m && fahnen(m.d) > e; if (!ja(n)) return; if (ja(q[i + 1])) s += bar(X(n), X(q[i + 1]), e); else if (!ja(q[i - 1])) s += i ? bar(X(n) - 1.05, X(n), e) : bar(X(n), X(n) + 1.05, e); }); }
          const topY = Math.min(it.y - .6, it.up && stem ? ey - .1 : 9), botY = Math.max(it.y + .6, !it.up && stem ? ey + .1 : -9); it.top = topY; it.bot = botY;
          s += `<g data-n="${it.b}:${it.j}">${g}</g>`; (at[it.b + ':' + it.j] = at[it.b + ':' + it.j] || { x: it.x, r: ri }); lo = Math.max(lo, botY + .2); hi = Math.min(hi, topY - .2);
        }
        // Haltebögen
        its.forEach((it, i) => { if (!it.more || it.t === 'r') return; const n = its[i + 1], u = it.up ? 1 : -1, a = it.x + .55, b = n.x - .55, y = it.y + u * .62, m = (a + b) / 2, hgt = Math.min(1, .35 + (b - a) * .1); s += `<path d="M${f2(a)} ${f2(y)}Q${f2(m)} ${f2(y + u * hgt * 1.5)} ${f2(b)} ${f2(y)}Q${f2(m)} ${f2(y + u * hgt * 1.05)} ${f2(a)} ${f2(y)}Z"/>`; lo = Math.max(lo, y + (u > 0 ? .9 : 0)); });
        // Klammern über Triolen und Verwandten
        const Q = {}; its.forEach(it => { if (it.nt) (Q[it.nt.g] ??= []).push(it); }); for (const g of Object.values(Q)) { const no = g.filter(i => i.t === 'n'), up = no.length ? no.filter(i => i.up).length * 2 >= no.length : true, d = up ? -1 : 1, eins = runs.some(q => g.every(i => q.includes(i)) && q.length === g.length), y = up ? Math.min(-.3, ...no.map(i => i.top)) - .55 : Math.max(4.3, ...no.map(i => i.bot)) + .55, a = g[0].x - .7, z = g[g.length - 1].x + .7, m = (a + z) / 2; if (!eins) s += line(a, y, m - .8, y, .12) + line(m + .8, y, z, y, .12) + line(a, y, a, y - d * .6, .12) + line(z, y, z, y - d * .6, .12); s += `<text class="tu" x="${f2(m)}" y="${f2(y + .55)}" font-size="1.7">${g[0].nt.z}</text>`; if (up) hi = Math.min(hi, y - .9); else lo = Math.max(lo, y + .7); }
        const last = ri === rows.length - 1 && bi === r.bars.length - 1; if (bi === r.bars.length - 1) x = W; if (last) s += line(W - .75, 0, W - .75, 4, .14) + `<path d="M${f2(W - .42)}-.05h.42v4.1h-.42Z"/>`; else s += line(x - .07, 0, x - .07, 4, .14);
      });
      // Töne, die über den Taktstrich gehalten werden
      { const A = r.bars.flatMap(B => B.items).filter(i => i.t !== 'r'), bog = (it, a, b) => { const u = it.up ? 1 : -1, y = it.y + u * .62, m = (a + b) / 2, hgt = Math.min(1, .35 + (b - a) * .1); s += `<path d="M${f2(a)} ${f2(y)}Q${f2(m)} ${f2(y + u * hgt * 1.5)} ${f2(b)} ${f2(y)}Q${f2(m)} ${f2(y + u * hgt * 1.05)} ${f2(a)} ${f2(y)}Z"/>`; if (u > 0) lo = Math.max(lo, y + .9); }; A.forEach((it, i) => { if (it.over) bog(it, it.x + .55, A[i + 1] ? A[i + 1].x - .55 : W - .5); if (it.held && !i) bog(it, it.x - 2.1, it.x - .55); }); }
      // Teiltonnummern, Tierlaute
      const all = r.bars.flatMap(B => B.items); if (k === 1 || all.some(i => i.no)) { const ny = Math.min(-1.1, ...all.filter(i => i.no).map(i => i.top - .35)); all.forEach(i => { if (i.no) s += `<text class="no" x="${f2(i.x)}" y="${f2(ny)}" font-size="${f2(12.5 / sp)}">${i.no}</text>`; }); hi = Math.min(hi, ny - 1.7); }
      let wolf = 0; all.forEach(i => { if (i.say === 'Wolf' && wolf++) return; if (i.say) { const yy = k === 1 || S && (S.tag || S.nr) ? hi - .2 : Math.min(i.top - .5, -.6); s += `<text class="say2" x="${f2(i.x + .7)}" y="${f2(yy)}" font-size="${f2(14 / sp)}">${i.say}</text>`; hi = Math.min(hi, yy - 1.6); } });
      // Text unter die Noten: Wörter beginnen unter ihrer ersten Silbe und rücken weiter, wenn es eng wird
      const ws = ly.words.filter(w => (w.b < 0 ? 0 : Math.floor(w.b / per)) === ri); let fs = px; for (; fs > 13; fs -= .5) if (ws.reduce((a, w) => a + textW(w.w, fs) + fs * .26, 0) <= width - 2) break;
      let end = 0; const trenn = w => w.h === 1 || w.h === 2; if (ly.genau) fs = Math.max(13, Math.min(14, fs)); ws.forEach(w => { w.W = textW(w.w, fs); const x = (at[w.b + ':' + w.j] || { x: 1 }).x; w.x = Math.max(end, ly.genau ? x * sp - w.W / 2 : (x - .75) * sp); end = w.x + w.W + fs * (trenn(w) ? .5 : .3); }); let over = end - fs * .3 - width; for (let i = ws.length - 1; i >= 0 && over > 0; i--) { const nx = i === ws.length - 1 ? width - ws[i].W : Math.min(ws[i].x, ws[i + 1].x - ws[i].W - fs * .28); ws[i].x = Math.max(0, nx); }
      const ty = lo + .55 + fs / sp; ws.forEach((w, i) => { if (trenn(w)) { const a = w.x + w.W, b = ws[i + 1] ? ws[i + 1].x : Math.min(width, a + fs), n = b - a > fs * 5 ? 2 : 1; for (let q = 0; q < n; q++) s += `<text class="ly" data-l="${w.l}" x="${f2((a + (b - a) * (q + .5) / n - fs * .13) / sp)}" y="${f2(ty)}" font-size="${f2(fs / sp)}">-</text>`; } });
      ws.forEach(w => { s += `<text class="ly" data-l="${w.l}" x="${f2(w.x / sp)}" y="${f2(ty)}" font-size="${f2(fs / sp)}">${esc(w.w)}</text>`; });
      y0 -= hi; out += `<g transform="translate(0 ${f2(y0)})">${s}</g>`; y0 += (ws.length ? ty + .5 : lo) + .5;
    });
    if (S) legend.fuss = S.fuss; return { html: `<g transform="scale(${f2(sp)})" fill="currentColor">${out}</g>`, height: Math.ceil(y0 * sp + 2), legend };
  }

  function make(mu, v, width, o = {}) { // fertiges Bild mit Methode mark(Takt, Note)
    const e = engrave(mu, v, width, o), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${width} ${e.height}`); s.setAttribute('width', width); s.setAttribute('height', e.height); s.setAttribute('class', 'score'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', o.label || 'Noten'); s.innerHTML = e.html; let on = [], key = '', line = -1;
    s.mark = (b, j, l) => { const q = b === null ? '' : b + ':' + j; if (q !== key) { key = q; on.forEach(n => n.classList.remove('on')); on = q ? [...s.querySelectorAll(`[data-n="${q}"]`)] : []; on.forEach(n => n.classList.add('on')); } if (l !== line) { line = l; s.querySelectorAll('.ly').forEach(t => t.classList.toggle('on', +t.dataset.l === l)); } }; return s;
  }
  return { engrave, make, split, ntolen };
})();
if (typeof module !== 'undefined') module.exports = createScore;
