// Die Seekarte: das Ungefähre Meer. Küsten, Tiefen- und Höhenlinien folgen den echten Inselformen, alles andere stammt aus Erzählungen.
// karte.js malt die Karte (Canvas über der Insel) und füllt den Reiter „Meer“. Gefahren wird in fahrt.js, gerechnet in meer.js
const createKarte = ({ el, calm, stand, segeln, ansehen }) => {
  const S = Sim, V = Voelker, $ = id => document.getElementById(id), C = $('mC'), g = C.getContext('2d'), { hash } = S, Z = Meer.Z, HEIM = Meer.HEIM, WEIT = 250; // WEIT: So viele Meilen schafft ein kleines Boot am Stück
  const SEE = '#0f3c47', TINTE = '#d3ebe5', GOLD = '#ffd84d', ROT = '#ff7a68', MASS = .5; // MASS: Meilen je Schritt auf der Insel. Maßstabsgetreu wäre sie ein Punkt
  const LAND = { 0: ['#9fb368', '#3c4a24'], 2: ['#b8664a', '#4a1f18'], 3: ['#dde9ec', '#50707f'], 4: ['#93aaa0', '#33463f'], 5: ['#d8a94c', '#5a3d14'], 6: ['#e6cd8c', '#6b5021'], 7: ['#86bd86', '#234a2c'] };
  const INK = (a, c = TINTE) => c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0'), ZEIGE = "'Grenze Gotisch','Alegreya Sans',serif", TEXT = "'Alegreya Sans','Gill Sans',sans-serif", mod = (x, n) => ((x % n) + n) % n;
  const K = { an: false, x: 0, y: 0, s: 2, sel: HEIM, t: 0, flug: null, W: 1, H: 1 }, zelle = id => Meer.zelle(stand().m.seed, ...Meer.ort(id)), kennt = id => stand().m.k[id];
  const NUM = ['null', 'einen', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'], monate = n => n === 1 ? 'einen Monat' : `${NUM[n] || n} Monate`, meilen = d => `${Math.max(5, Math.round(d / 5) * 5)} Meilen`;

  // ---------- Küsten ----------
  // Höhenschnitt durch die Insel, Land immer rechts vom Strich. Die Linien werden so rund, wie eine ruhige Hand sie zöge
  const FALL = { 1: ['TL'], 2: ['RT'], 3: ['RL'], 4: ['BR'], 5: ['TL', 'BR'], 6: ['BT'], 7: ['BL'], 8: ['LB'], 9: ['TB'], 10: ['RT', 'LB'], 11: ['RB'], 12: ['LR'], 13: ['TR'], 14: ['LT'] }, N = 54, R = 54;
  function linie(h, lv) {
    const n = N + 1, d = 2 * R / N, von = new Map(), P = i => i * d - R, zw = (a, b) => (lv - a) / (b - a || 1e-9);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = j * n + i, a = h[o], b = h[o + 1], c = h[o + n + 1], e = h[o + n], q = FALL[(a > lv) | (b > lv) << 1 | (c > lv) << 2 | (e > lv) << 3]; if (!q) continue;
      const K1 = { T: o * 2, B: (o + n) * 2, L: o * 2 + 1, R: (o + 1) * 2 + 1 }, XY = { T: () => [P(i) + d * zw(a, b), P(j)], B: () => [P(i) + d * zw(e, c), P(j + 1)], L: () => [P(i), P(j) + d * zw(a, e)], R: () => [P(i + 1), P(j) + d * zw(b, c)] }; for (const [x, y] of q) von.set(K1[x], [K1[y], XY[x]()]);
    }
    let s = ''; const f = x => (Math.round(x * 10) / 10).toString(); while (von.size) { const p = []; let k = von.keys().next().value; for (let q; q = von.get(k); k = q[0]) { von.delete(k); p.push(q[1]); } if (p.length < 5) continue; const m = p.map((a, i) => { const b = p[(i + 1) % p.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }); s += `M${f(m[p.length - 1][0])} ${f(m[p.length - 1][1])}` + p.map((a, i) => `Q${f(a[0])} ${f(a[1])} ${f(m[i][0])} ${f(m[i][1])}`).join('') + 'Z'; } return s;
  }
  const bilder = new Map();
  function bild(id) { // Umriss einer Insel, einmal gerechnet
    const z = zelle(id), k = kennt(id) || {}, seed = z.heim ? stand().m.seed : k.sd ?? z.seed, key = id + ':' + seed; if (bilder.has(key)) return bilder.get(key);
    if (z.a > 1) S.FORM.set(seed, z.a); else S.FORM.delete(seed); const n = N + 1, h = new Float32Array(n * n), d = 2 * R / N; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = S.height(seed, i * d - R, j * d - R);
    const land = linie(h, 0), o = { land, l: new Path2D(land), tief: [-.75, -1.35].map(x => new Path2D(linie(h, x))), hoch: [2.6, 4.6, 7, 10].map(x => new Path2D(linie(h, x))) }; S.use(stand().w); if (bilder.size > 90) bilder.delete(bilder.keys().next().value); bilder.set(key, o); return o;
  }
  const fleck = id => { const [x, y] = Meer.ort(id), n = 22; let p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = 30 + 9 * Math.sin(a * 3 + hash(x, y, 5) * 6) + 6 * Math.sin(a * 5 + hash(x, y, 6) * 6); p.push([Math.cos(a) * r * 1.15, Math.sin(a) * r]); } return p.map((a, i) => { const b = p[(i + 1) % n]; return `${i ? '' : `M${((p[n - 1][0] + a[0]) / 2).toFixed(1)} ${((p[n - 1][1] + a[1]) / 2).toFixed(1)}`}Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; }).join('') + 'Z'; }, flecken = new Map(), fleckP = id => { if (!flecken.has(id)) flecken.set(id, new Path2D(fleck(id))); return flecken.get(id); };
  // Was auf leerem Wasser steht, in 24 × 24 gezeichnet
  const DING = {
    turm: 'M9 17V9.500l3-6.500 3 6.500V17M12 3V.800M10.800 1.700h2.400M11.200 12.500v-1.200q.8-1.100 1.600 0v1.200M3 18q2.200-2 4.500 0t4.500 0 4.500 0 4.500 0M6 21q1.500-1.300 3 0t3 0 3 0 3 0', tuer: 'M8 18V4.500h8V18M13.700 11.500h.4M4 18.500q2-2 4 0t4 0 4 0 4 0',
    wal: 'M2.500 15q1.500-7.500 9.500-7.500 7.500 0 9 6 1 .5 2.500-2.500M6 15q3 3 9 1.500M7 12.200h.3M12 7.500V3.500M12 3.500q-2.500-2-4 .3M12 3.500q2.500-2 4 .3M12 3.500q-1-2 .5-3', flaschen: 'M4.500 18v-6l1.300-2V6h2.400v4l1.300 2v6zM13.500 20v-6l1.300-2V8h2.400v4l1.300 2v6zM2 21q1.500-1.300 3 0t3 0',
    bank: 'M4 8h16M4 11h16M4 14.500h16M6.500 14.500V19M17.500 14.500V19M6.500 8v6.500M17.500 8v6.500M2 21q5-1.700 10-1.700T22 21', klavier: 'M4 6h16v9H4zM4 11h16M7.500 11v4M11 11v4M14.500 11v4M18 11v4M3 18.500q2.200-2 4.500 0t4.500 0 4.500 0 4.500 0',
    geist: 'M4 15h16l-3 4.500H7zM12 15V3M12 4q5 1 5.500 7H12M11 6q-4 1-4.500 5.500H11', leucht: 'M9 19l1-11h4l1 11M9 8h6M10 8V4.500h4V8M10 4.500L12 2.500l2 2M6.500 5L3 3.500M6.500 7L3 8.500M17.500 5L21 3.500M17.500 7L21 8.500M9.700 13h4.700M4 21q2-1.700 4 0t4 0 4 0 4 0',
    loch: 'M3 13a9 4 0 1 0 18 0 9 4 0 1 0-18 0M6.500 13a5.500 2.300 0 1 0 11 0 5.500 2.300 0 1 0-11 0M10 13a2 .800 0 1 0 4 0 2 .800 0 1 0-4 0', einsam: 'M4 19q8-6 16 0M13 16q1-5-.5-9M12.500 7q-3-3-6-.300M12.500 7q3.500-2.500 5.500.8M12.500 7q-1.500-3.500-4.500-3.800M12.500 7q1.500-3 4-3',
    ende: 'M3 9h9l2 2.500V20M12 9v2M17 7l3.500 3.500M17 11.500l3.500 3.500M17 16l3.500 3.500M3 12.500h6M3 16h4', still: 'M4 8.500h16M6.500 12.500h11M9.500 16.500h5' }, dinge = {};
  const BLAU = { d: 'M2.500 15h19l-3.500 5H6zM11.500 15V2.500q8 3 8.500 9.500h-8.500M10 5.500Q5 8 4.500 12H10' };

  // ---------- Malen ----------
  const X = x => (x - K.x) * K.s + K.W / 2, Y = y => (y - K.y) * K.s + K.H / 2;
  function schrift(t, x, y, px, o = {}) { g.font = `${o.i ? 'italic ' : ''}${o.b || 500} ${px}px ${o.g ? ZEIGE : TEXT}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.halo !== 0) { g.strokeStyle = INK(.85, SEE); g.lineWidth = o.halo || 4.5; g.setLineDash([]); g.strokeText(t, x, y); } g.fillStyle = o.c || TINTE; g.fillText(t, x, y); }
  let zettel = []; const breite = new Map(), mass = (t, px, o) => { const k = t + px + (o.g ? 'g' : '') + (o.b || ''); if (!breite.has(k)) { if (breite.size > 900) breite.clear(); g.font = `${o.i ? 'italic ' : ''}${o.b || 500} ${px}px ${o.g ? ZEIGE : TEXT}`; breite.set(k, g.measureText(t).width); } return breite.get(k); };
  const frei = (x, y, w, h) => !zettel.some(z => z.da && Math.abs(z.x - x) < (z.w + w) / 2 && Math.abs(z.y - y) < (z.h + h) / 2), merk = (rang, t, x, y, px, o = {}) => { const z = { rang, t, x, y, px, o, w: mass(t, px, o) + 5, h: px * .95 }; zettel.push(z); return z; };
  const setzen = () => { zettel.sort((a, b) => a.rang - b.rang); for (const z of zettel) { if (z.da) continue; const u = z.o.unter; if (u && (!u.da || u.oben)) continue; if (z.o.fest || frei(z.x, z.y, z.w, z.h)) z.da = 1; else if (z.o.hoch && frei(z.x, z.o.hoch, z.w, z.h)) { z.y = z.o.hoch; z.da = z.oben = 1; } } };
  const bogen = r => { const a = zelle(r.a), b = zelle(r.b), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, q = (hash(a.cx * 7 + b.cx, a.cy * 7 + b.cy, 3) > .5 ? 1 : -1) * .13; return { a, b, l, cx: (a.x + b.x) / 2 - dy * q, cy: (a.y + b.y) / 2 + dx * q }; };
  const auf = (B, t) => { const u = 1 - t; return [u * u * B.a.x + 2 * u * t * B.cx + t * t * B.b.x, u * u * B.a.y + 2 * u * t * B.cy + t * t * B.b.y]; };
  const ART = { Krieg: [ROT, [3, 5], 2.4], Funkstille: ['#86a5a8', [1, 9], 2], Bündnis: [GOLD, [], 2.2], 'Gute Nachbarn': ['#93e6c6', [12, 5], 1.8], Handel: [TINTE, [6, 7], 1.5], Gespannt: ['#ffb27d', [2, 6], 2] };
  const TIEFE = ['tief', 'tiefer', 'nass', 'sehr tief', 'geht so', 'zu tief', 'kalt', 'Fisch', 'frag nicht', 'noch tiefer'];

  function male() {
    const { m, ort, w, heim, f } = stand(), W = K.W = C.clientWidth, H = K.H = C.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W || !H) return; if (C.width !== Math.round(W * d) || C.height !== Math.round(H * d)) { C.width = Math.round(W * d); C.height = Math.round(H * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.lineCap = 'round'; g.fillStyle = SEE; g.fillRect(0, 0, W, H); const s = K.s, ids = Object.keys(m.k), da = zelle(ort), t = m.t + f, eng = W < 560, gr = eng ? 18 : 24, kl = eng ? 13 : 14.5;
    const sicht = (x, y, r) => X(x) > -r && X(x) < W + r && Y(y) > -r && Y(y) < H + r, wege = new Map(), schiffe = [];
    // Erst die Namen verteilen: Was wichtig ist, bekommt Platz, was dann nicht mehr passt, bleibt weg
    zettel = [{ rang: -1, da: 1, x: eng ? 42 : 80, y: H - (eng ? 45 : 82), w: eng ? 88 : 150, h: eng ? 88 : 150, t: '' }, { rang: -1, da: 1, x: eng ? 150 : 200, y: 34, w: eng ? 300 : 400, h: eng ? 62 : 90, t: '' }, { rang: -1, da: 1, x: W - 85, y: H - 34, w: 180, h: 54, t: '' }];
    for (const id of ids) { const k = m.k[id], z = zelle(id), [zx, zy] = mitteVon(id), x = X(zx), y = Y(zy); if (!sicht(zx, zy, 80)) continue; const vorn = id === K.sel ? 0 : id === ort ? 1 : id === HEIM ? 2 : k.s && !k.leer ? 3 : k.s ? 5 : 6, fest = id === K.sel;
      if (k.leer) { if (s > .8) merk(vorn, z.n, x, y + 13 * Math.max(1.1, Math.min(1.9, s * .8)) + 11, kl, { i: 1, c: INK(.92), fest }); }
      else if (!k.s) { if (s > .5) { const n = merk(vorn, k.n, x, y + 19 * s + 13, eng ? 16.5 : 20, { g: 1, c: INK(.9), fest, hoch: y - 19 * s - 8 }); if (s > 1.3) merk(9, 'soll hier sein', x, y + 19 * s + (eng ? 29 : 32), 13, { i: 1, c: INK(.7), unter: n }); } }
      else if (s > .45) { const n = merk(vorn, k.n, x, y + 21 * s + 13, gr, { g: 1, b: 700, fest, hoch: y - 25 * s - 8 }); if (s > 1.1) merk(vorn + .5, id === HEIM ? 'Zu Hause' : V[z.a].volk, x, y + 21 * s + (eng ? 30 : 35), kl, { c: INK(.85), unter: n }); } }
    for (const key in m.w) { const r = m.w[key]; if ((m.k[r.a] || {}).s && (m.k[r.b] || {}).s) wege.set(key, bogen(r)); }
    for (const q of m.s) { if (!q.n || q.t0 > t || q.t1 < t) continue; const B = wege.get(q.a < q.b ? q.a + '|' + q.b : q.b + '|' + q.a); if (!B) continue; const hin = B.a.id === q.a, e = 22 / B.l, p = e + (1 - 2 * e) * Math.max(0, Math.min(1, (t - q.t0) / Math.max(.5, q.t1 - q.t0))), [x, y] = auf(B, hin ? p : 1 - p), [x2] = auf(B, hin ? Math.min(1, p + .02) : Math.max(0, 1 - p - .02)); schiffe.push([q, X(x), Y(y), x2 < x ? -1 : 1]); if (s > 1.05) merk(4, q.n, X(x), Y(y) + 19, 13, { i: 1, c: INK(.95) }); }
    const hy = Y(da.y) - 25 * s - 8; if (s > (eng ? 1.5 : 1)) merk(1.2, 'Du bist hier', X(da.x), hy - 17, 14.5, { b: 700, c: GOLD }); for (const a of [1.57, -1.57]) { const y = da.y + Math.sin(a) * WEIT; if (sicht(da.x, y, -30)) merk(8, 'So weit reicht der Proviant', X(da.x), Y(y), 14, { i: 1, c: INK(.75) }); } setzen();
    // Wo jemand war, ist das Meer heller
    for (const id of ids) { if (!m.k[id].s) continue; const z = zelle(id), r = 112 * s, x = X(z.x), y = Y(z.y); if (!sicht(z.x, z.y, r)) continue; const q = g.createRadialGradient(x, y, r * .1, x, y, r); q.addColorStop(0, '#2f9aa066'); q.addColorStop(.55, '#2a8a9338'); q.addColorStop(1, '#2a8a9300'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // Windstrahlen, wie auf alten Karten. Sie gehen von zu Hause aus, denn dort ist die Mitte der Welt
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, l = 6000; g.strokeStyle = INK(i % 4 ? .07 : i % 8 ? .11 : .17); g.lineWidth = 1; g.beginPath(); g.moveTo(X(Math.cos(a) * 46), Y(Math.sin(a) * 46)); g.lineTo(X(Math.cos(a) * l), Y(Math.sin(a) * l)); g.stroke(); }
    // Lottiefen, Wellen, Seeschlangen
    if (s > .8) { const x0 = Math.floor((K.x - W / 2 / s) / Z), x1 = Math.ceil((K.x + W / 2 / s) / Z), y0 = Math.floor((K.y - H / 2 / s) / Z), y1 = Math.ceil((K.y + H / 2 / s) / Z), war = (x, y) => (m.k[x + ',' + y] || {}).s;
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
        const hell = war(i, j) ? 1 : war(i - 1, j) || war(i + 1, j) || war(i, j - 1) || war(i, j + 1) ? .5 : 0, c = Meer.zelle(m.seed, i, j), kn = m.k[c.id], [mx, my] = kn ? mitteVon(c.id) : [0, 0], um = kn ? (kn.leer ? 12 : 25) + 16 / s : 0;
        for (let q = 0; q < 7; q++) { const u = hash(i * 31 + q, j * 17, m.seed), v = hash(i * 13, j * 29 + q, m.seed + 1), x = (i - .5 + u) * Z, y = (j - .5 + v) * Z, e = hash(q + i, q + j * 3, m.seed + 2); if (um && Math.hypot(x - mx, y - my) < um || !frei(X(x), Y(y), 34, 16)) continue;
          if (hell && q < 5) schrift(e < .24 ? TIEFE[Math.floor(e / .24 * TIEFE.length)] : String(Math.round(3 + e * e * 80)), X(x), Y(y), 13, { i: 1, c: INK(.3 + .2 * hell), halo: 0, b: 400 }); else if (!hell && q < 3) { g.strokeStyle = INK(.16); g.lineWidth = 1.2; g.beginPath(); const a = X(x), b = Y(y); g.moveTo(a - 9, b); g.quadraticCurveTo(a - 4.5, b - 5, a, b); g.quadraticCurveTo(a + 4.5, b - 5, a + 9, b); g.stroke(); } }
        if (!hell && !kn && hash(i, j, m.seed + 9) < .13 && frei(X(i * Z), Y(j * Z), 60, 40)) { const a = X(i * Z), b = Y(j * Z), r = Math.min(13, 7 * s), k = calm ? 0 : Math.sin(K.t * .8 + i) * 1.5; g.strokeStyle = INK(.34); g.lineWidth = 1.7; g.beginPath(); for (let q = 0; q < 3; q++) g.arc(a + q * r * 2, b, r * (1 - q * .2), Math.PI, 0); g.moveTo(a - r, b); g.quadraticCurveTo(a - r * 1.4, b - r * 2.6 + k, a - r * 2.5, b - r * 2 + k); g.lineTo(a - r * 3, b - r * 1.6 + k); g.moveTo(a - r * 2.3, b - r * 2.1 + k); g.lineTo(a - r * 2.2, b - r * 2.1 + k); g.stroke(); }
      } }
    // So weit reicht der Proviant
    g.strokeStyle = INK(.32); g.lineWidth = 1.3; g.setLineDash([2, 7]); g.beginPath(); g.arc(X(da.x), Y(da.y), WEIT * s, 0, 7); g.stroke(); g.setLineDash([]);
    for (const [key, B] of wege) { const l = Meer.lage(m.w[key]), [c, dash, dick] = l ? ART[l.t] : [INK(.35), [1, 9], 1.5], e = 27 / B.l, n = 26; g.strokeStyle = c; g.lineWidth = dick; g.setLineDash(dash); g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = auf(B, e + (1 - 2 * e) * i / n); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.stroke(); g.setLineDash([]);
      if (l && l.t === 'Krieg') { const [x, y] = auf(B, .5), a = X(x), b = Y(y); g.strokeStyle = SEE; g.lineWidth = 8; const kr = () => { g.beginPath(); g.moveTo(a - 7, b - 7); g.lineTo(a + 7, b + 7); g.moveTo(a + 7, b - 7); g.lineTo(a - 7, b + 7); g.stroke(); }; kr(); g.strokeStyle = ROT; g.lineWidth = 2.6; kr(); } }
    // Inseln, Gerüchte, Funde
    for (const id of ids) { const k = m.k[id], z = zelle(id), [zx, zy] = mitteVon(id), x = X(zx), y = Y(zy), q = s * MASS; if (!sicht(zx, zy, 60 * s + 20)) continue;
      if (k.leer) { const p = dinge[z.art] || (dinge[z.art] = new Path2D(DING[z.art])), q = Math.max(1.1, Math.min(1.9, s * .8)); g.save(); g.translate(x, y); g.scale(q, q); g.translate(-12, -12); g.strokeStyle = INK(.95); g.lineWidth = 1.65 / q; g.lineJoin = 'round'; g.stroke(p); g.restore(); continue; }
      if (!k.s) { g.save(); g.translate(x, y); g.scale(q, q); g.strokeStyle = INK(.8); g.fillStyle = INK(.06); g.lineWidth = 1.6 / q; g.setLineDash([5 / q, 6 / q]); g.fill(fleckP(id)); g.stroke(fleckP(id)); g.restore(); g.setLineDash([]); schrift('?', x, y, Math.min(44, 17 * s + 6), { g: 1, b: 700, halo: 0, c: INK(.8) }); continue; }
      const b = bild(id), [c, tk] = LAND[z.a] || LAND[0]; g.save(); g.translate(x, y); g.scale(q, q); g.lineJoin = 'round'; if (s > .7) b.tief.forEach((p, i) => { g.strokeStyle = INK(i ? .24 : .42); g.lineWidth = 1 / q; g.stroke(p); }); g.fillStyle = c; g.fill(b.l); if (s > .9) for (const p of b.hoch) { g.strokeStyle = INK(.42, tk); g.lineWidth = 1 / q; g.stroke(p); } g.strokeStyle = tk; g.lineWidth = 1.8 / q; g.stroke(b.l);
      const welt = id === ort ? w : id === HEIM ? heim : null, vs = welt ? welt.v.map(v => [v.n, v.x, v.z]) : k.v || []; if (s > .9) for (const [, vx, vz] of vs) { g.fillStyle = '#fff'; g.strokeStyle = tk; g.lineWidth = 1.6 / q; g.beginPath(); g.arc(vx, vz, Math.max(1.5, 2.7 / q), 0, 7); g.fill(); g.stroke(); } g.restore();
      if (s > 3.1) for (const [n, vx, vz] of vs) schrift(n, x + vx * q, y + vz * q - 13, 14.5, { c: '#fff', halo: 4 });
    }
    for (const [q, x, y, r] of schiffe) boot(x, y + (calm ? 0 : Math.sin(K.t * 2 + q.i) * 1.2), r, q.c.k === 'schlacht' ? ROT : '#fff', eng ? .85 : 1);
    // Auswahl und Standort
    const k = m.k[K.sel], z = zelle(K.sel), [sx, sy] = k ? mitteVon(K.sel) : [z.cx * Z, z.cy * Z]; g.strokeStyle = GOLD; g.lineWidth = 2.4; g.setLineDash([9, 7]); g.lineDashOffset = calm ? 0 : -K.t * 9; g.beginPath(); g.arc(X(sx), Y(sy), Math.max(24, (k && !k.leer ? 31 : 21) * s), 0, 7); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
    boot(X(da.x), hy, 1, GOLD, eng && s < 1.5 ? .85 : 1.15); for (const z of zettel) if (z.da && z.t) schrift(z.t, z.x, z.y, z.px, z.o); rose(eng);
  }
  function boot(x, y, r, c, q) { g.save(); g.translate(x, y); g.scale(r * q, q); g.lineJoin = 'round'; for (const [st, b] of [[SEE, 5], [TINTE, 1.4]]) { g.strokeStyle = st; g.lineWidth = b; g.beginPath(); g.moveTo(-9, 2); g.lineTo(9, 2); g.lineTo(6, 7); g.lineTo(-6.500, 7); g.closePath(); g.moveTo(-1, 1); g.lineTo(-1, -11); g.quadraticCurveTo(8, -7, 7, 0); g.lineTo(-1, 0); g.stroke(); } g.fillStyle = c; g.beginPath(); g.moveTo(-1, -11); g.quadraticCurveTo(8, -7, 7, 0); g.lineTo(-1, 0); g.fill(); g.fillStyle = '#6b3b24'; g.beginPath(); g.moveTo(-9, 2); g.lineTo(9, 2); g.lineTo(6, 7); g.lineTo(-6.500, 7); g.fill(); g.restore(); }
  function rose(eng) { // Der Kompass zeigt ungefähr nach Norden
    const r = eng ? 25 : 46, x = r + (eng ? 24 : 34), y = K.H - r - (eng ? 24 : 34), a = calm ? .06 : Math.sin(K.t * .7) * .07 + Math.sin(K.t * 1.9) * .03; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = INK(.55); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, r * .74, 0, 7); g.stroke();
    for (const [n, l, b] of [[8, .62, .13], [4, 1, .17]]) for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * Math.PI * 2 + (n === 8 ? Math.PI / 8 * 0 : 0)); const c = n === 4 && !i ? ROT : TINTE; g.fillStyle = INK(.95, c); g.beginPath(); g.moveTo(0, -r * l); g.lineTo(r * b, -r * b); g.lineTo(0, 0); g.fill(); g.fillStyle = INK(.3, c); g.beginPath(); g.moveTo(0, -r * l); g.lineTo(-r * b, -r * b); g.lineTo(0, 0); g.fill(); g.restore(); }
    g.restore(); const o = r + 11; [['N', 0, -o], ['O', o, 0], ['S', 0, o], ['W', -o, 0]].forEach(([t, u, v]) => schrift(t, x + u, y + v + 1, eng ? 13 : 16, { g: 1, b: 700 }));
    const l = K.s * 100 > 190 ? 50 : 100, x0 = x + r + 30, x1 = x0 + l * K.s, y1 = y + r - 4; if (x1 < K.W - 210) { g.strokeStyle = TINTE; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y1 - 5); g.lineTo(x0, y1); g.lineTo(x1, y1); g.lineTo(x1, y1 - 5); g.moveTo((x0 + x1) / 2, y1 - 3); g.lineTo((x0 + x1) / 2, y1); g.stroke(); schrift(`${l} Meilen, gefühlt`, x0, y1 - 15, 13.5, { al: 'left', i: 1 }); }
  }

  // ---------- Bedienung ----------
  const S0 = .42, S1 = 6, grenz = () => { K.s = Math.max(S0, Math.min(S1, K.s)); };
  function zoom(f, x = K.W / 2, y = K.H / 2) { K.flug = null; const a = K.x + (x - K.W / 2) / K.s, b = K.y + (y - K.H / 2) / K.s; K.s *= f; grenz(); K.x = a - (x - K.W / 2) / K.s; K.y = b - (y - K.H / 2) / K.s; }
  const mitteVon = id => { const z = zelle(id), k = kennt(id); return k && !k.s ? [z.cx * Z, z.cy * Z] : [z.x, z.y]; };
  function fliege(x, y, s = K.s) { if (calm) { K.x = x; K.y = y; K.s = s; grenz(); } else K.flug = { x, y, s }; }
  function alles() { // zeigt, was man kennt
    const m = stand().m, P = Object.keys(m.k).map(mitteVon), a = P.map(p => p[0]), b = P.map(p => p[1]), W = C.clientWidth || 600, H = C.clientHeight || 500, x0 = Math.min(...a) - 62, x1 = Math.max(...a) + 62, y0 = Math.min(...b) - 62, y1 = Math.max(...b) + 62, eng = W < 560, ob = eng ? 44 : 60, un = eng ? 40 : 30, re = eng ? 50 : 40, s = Math.max(eng ? .8 : .7, Math.min(3, (W - re) / (x1 - x0), (H - ob - un) / (y1 - y0))); const [hx, hy] = mitteVon(stand().ort), passt = s * (x1 - x0) <= W - re + 2 && s * (y1 - y0) <= H - ob - un + 2, mx = passt ? (x0 + x1) / 2 : hx, my = passt ? (y0 + y1) / 2 : hy; fliege(mx + re / 2 / s, my + (un - ob) / 2 / s, s);
  }
  function waehle(id, hin = false) { K.sel = id; if (hin) { const [x, y] = mitteVon(id), rx = (K.W / 2 - 70) / K.s, ry = (K.H / 2 - 80) / K.s; if (hin === 2 || Math.abs(x - K.x) > rx || Math.abs(y - K.y) > ry) fliege(x, y, Math.max(K.s, 1.2)); } ansehen(); }
  function treffer(px, py) { const x = K.x + (px - K.W / 2) / K.s, y = K.y + (py - K.H / 2) / K.s; let best = null, bd = Math.max(30, 26 / K.s); for (const id of Object.keys(stand().m.k)) { const [a, b] = mitteVon(id), d = Math.hypot(x - a, y - b); if (d < bd) { bd = d; best = id; } } return best || Math.round(x / Z) + ',' + Math.round(y / Z); }
  const F = new Map(); let weg = 0, abst = 0; const lage = e => { const r = C.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  C.addEventListener('pointerdown', e => { C.setPointerCapture(e.pointerId); F.set(e.pointerId, lage(e)); if (F.size === 1) weg = 0; if (F.size === 2) { const [a, b] = [...F.values()]; abst = Math.hypot(a[0] - b[0], a[1] - b[1]); weg = 99; } K.flug = null; });
  C.addEventListener('pointermove', e => { const p = F.get(e.pointerId); if (!p) return; const q = lage(e); if (F.size === 1) { weg += Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); if (weg > 6) { K.x -= (q[0] - p[0]) / K.s; K.y -= (q[1] - p[1]) / K.s; } } F.set(e.pointerId, q); if (F.size === 2) { const [a, b] = [...F.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (abst > 0 && d > 0) zoom(d / abst, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); abst = d; } });
  const los = e => { if (F.has(e.pointerId) && F.size === 1 && weg <= 6 && e.type === 'pointerup') waehle(treffer(...lage(e))); F.delete(e.pointerId); }; C.addEventListener('pointerup', los); C.addEventListener('pointercancel', los);
  C.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006), ...lage(e)); }, { passive: false });
  C.addEventListener('keydown', e => { const P = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (P) { const [x, y] = Meer.ort(K.sel); waehle(x + P[0] + ',' + (y + P[1]), true); } else if (e.key === '+' || e.key === '=') zoom(1.3); else if (e.key === '-') zoom(.77); else if (e.key === 'Enter') { const b = $('body').querySelector('.meerkarte .go'); if (b) b.click(); } else if (e.key === 'Escape') api.zu(); else return; e.preventDefault(); });

  // ---------- Der Reiter „Meer“ ----------
  const FRACHT = { erste: 'mit Neugier', ware: 'mit Waren', lied: 'mit einem Lied', flasche: 'mit einer Melodie aus der Flasche', sage: 'mit einer Geschichte', leute: 'mit Leuten, die bleiben wollen', brauch: 'mit guten Sitten', husten: 'mit einem Husten, den noch niemand bemerkt hat', zoff: 'mit schlechter Laune', kunde: 'mit Neuigkeiten', gerede: 'mit Gerüchten', schlacht: 'mit Rüben, zum Werfen', sorry: 'mit einer Entschuldigung' };
  const svg = (d, a = '') => { const h = el('span', { class: 'ii', 'aria-hidden': 'true' }); h.innerHTML = `<svg viewBox="-50 -50 100 100"><path d="${d}" ${a}/></svg>`; return h; };
  const marke = id => { const k = kennt(id), z = zelle(id); if (k && k.leer) { const h = el('span', { class: 'ii', 'aria-hidden': 'true' }); h.innerHTML = `<svg viewBox="-2 -2 28 28"><path d="${DING[z.art]}" stroke="${TINTE}" stroke-width="1.500"/></svg>`; return h; } return k && k.s ? svg(bild(id).land, `fill="${LAND[z.a][0]}" stroke="${LAND[z.a][1]}" stroke-width="2"`) : svg(fleck(id), `fill="none" stroke="${TINTE}" stroke-width="3" stroke-dasharray="7 8"`); };
  const her = n => n < 1 ? 'dieses Jahr' : n === 1 ? 'vor einem Jahr' : `vor ${n} Jahren`;
  function tafel(B) {
    const { m, ort, w, heim } = stand(), id = K.sel, z = zelle(id), k = m.k[id], hier = id === ort, d = Meer.weit(m, ort, id), dau = Meer.dauer(d), weit = d > WEIT, name = hier || !k ? '' : k.n;
    const box = el('div', { class: 'box meerkarte' }), p = (...x) => el('p', {}, ...x), titel = (t, u) => box.append(el('div', { class: 'head' }, k ? marke(id) : null, el('div', {}, el('h3', {}, t), u ? el('p', { class: 'unter' }, u) : null)));
    const strecke = `${cap(meilen(d))} im ${Meer.wo(m, ort, id)}, ${monate(dau)} auf See.`, fern = weit ? p('Zu weit für ein kleines Boot. Fahr erst zu einer Insel dazwischen, dort gibt es neuen Proviant.') : null;
    if (!k) { titel('Unbekanntes Wasser'); box.append(p('Hier war noch niemand. Oder niemand, der zurückkam und es erzählen konnte. Was dort liegt, weißt du erst, wenn du da warst.'), p(strecke)); }
    else if (k.leer) { titel(z.n); box.append(p(z.t), p(strecke)); }
    else if (!k.s) { titel(k.n, 'Nur ein Gerücht'); box.append(p(el('b', {}, 'Man erzählt sich: '), z.raune), p('Gesehen hat es niemand. ', strecke)); }
    else {
      const a = z.a, n = hier ? S.living(w).length : id === HEIM ? S.living(heim).length : k.p, r = id === HEIM ? null : Meer.route(m, HEIM, id), l = Meer.lage(r), j = Math.floor((m.t - (k.tv ?? m.t)) / 12);
      titel(k.n, id === HEIM ? 'Deine Insel' : V[a].volk); if (id !== HEIM) box.append(p(V[a].kurz));
      box.append(p(`${id === HEIM ? 'Man schreibt' : 'Dort schreibt man'} das Jahr ${S.year(m.t + k.d)}. ${n ? `${n} Leute leben hier${hier || id === HEIM ? '' : ', nach der letzten Zählung'}. ` : ''}${hier ? 'Du bist gerade da.' : id === HEIM ? strecke : `Du warst ${her(j)} zuletzt hier. ${strecke}`}`));
      if (l) box.append(p(el('b', {}, `${l.t} mit ${heim.name}: `), l.x), el('div', { class: 'mood', role: 'img', 'aria-label': `Stimmung: ${Math.round((r.f + 100) / 2)} von 100` }, el('i', { style: `left:${(r.f + 100) / 2}%` }))); else if (r) box.append(p(`In ${heim.name} hat jemand angefangen, ein Boot zu bauen.`));
    }
    if (fern) box.append(fern); if (!hier && !weit) box.append(el('div', { class: 'two' }, el('button', { class: 'go', onclick: () => segeln(id) }, !k ? 'Ins Blaue fahren' : id === HEIM ? 'Nach Hause segeln' : k.leer ? 'Noch einmal hinfahren' : k.s ? 'Hinsegeln' : 'Segel setzen'), k && k.s && !k.leer ? el('button', { class: 'lk', onclick: () => segeln(id, true) }, 'Ohne Überfahrt ankommen') : null));
    if (!K.an) B.append(el('button', { class: 'kartenauf', onclick: () => api.auf() }, el('b', {}, 'Seekarte ausrollen'), el('small', {}, 'Das Ungefähre Meer, nach bestem Wissen gezeichnet')));
    B.append(box);
    const ids = Object.keys(m.k), nahe = a => a.sort((p, q) => Meer.weit(m, ort, p) - Meer.weit(m, ort, q)), zeile = i => { const q = m.k[i], c = zelle(i), l = q.s && i !== HEIM && !q.leer ? Meer.lage(Meer.route(m, HEIM, i)) : null, wo = i === ort ? 'Du bist hier' : `${meilen(Meer.weit(m, ort, i))} im ${Meer.wo(m, ort, i)}`; return el('button', { class: 'p ins', 'aria-pressed': String(i === id), onclick: () => { waehle(i, true); $('body').scrollTop = 0; } }, marke(i), el('span', {}, el('b', {}, q.leer ? c.n : q.n), el('small', {}, [i === HEIM ? 'Zu Hause' : q.leer ? '' : q.s ? V[c.a].volk : 'Gerücht', l ? l.t : '', wo].filter(Boolean).join(', ')))); };
    const war = nahe(ids.filter(i => m.k[i].s && !m.k[i].leer)), ger = nahe(ids.filter(i => !m.k[i].s)), fund = nahe(ids.filter(i => m.k[i].leer));
    if (war.length > 1) B.append(el('h2', {}, 'Wo du warst'), ...war.map(zeile)); if (ger.length) B.append(el('h2', {}, 'Wovon man erzählt'), ...ger.slice(0, 12).map(zeile)); if (fund.length) B.append(el('h2', {}, 'Was sonst noch schwimmt'), ...fund.map(zeile));
    const fahrt = m.s.filter(s => s.n && s.t0 <= m.t && s.t1 >= m.t); if (fahrt.length) B.append(el('h2', {}, 'Gerade auf See'), ...fahrt.map(s => el('p', { class: 'e i2' }, el('b', {}, `„${s.n}“ `), `von ${m.k[s.a].n} nach ${m.k[s.b].n}, ${FRACHT[s.c.k] || 'mit unbekannter Fracht'}. ${s.t1 - m.t < 1 ? 'Land ist in Sicht.' : `Noch ${monate(s.t1 - m.t)}.`}`)));
    B.append(el('h2', {}, 'Logbuch')); if (!m.log.length) B.append(p('Noch leer. Es beginnt, sobald du irgendwo ankommst, wo du noch nie warst.')); let y = 0; m.log.slice(-60).reverse().forEach(e => { const q = S.year(e.t); if (q !== y) B.append(el('p', { class: 'y' }, 'Jahr ' + q)); y = q; B.append(el('p', { class: 'e i' + e.i }, e.x)); });
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);

  let alt = 0; const api = {
    get an() { return K.an; }, get sel() { return K.sel; }, K, WEIT, tafel, waehle, zoom, alles, male, bild, marke, treffer, meilen, monate,
    auf(id) { if (K.an) return; K.an = true; $('karte').hidden = false; document.body.classList.add('karteda'); K.W = C.clientWidth; K.H = C.clientHeight; const { m, ort } = stand(); if (id) K.sel = id; else if (!m.k[K.sel] || K.sel === ort) K.sel = ort; alles(); if (K.flug) { K.x = K.flug.x; K.y = K.flug.y; K.s = K.flug.s * .82; } male(); C.focus({ preventScroll: true }); ansehen(true); },
    zu() { if (!K.an) return; K.an = false; $('karte').hidden = true; document.body.classList.remove('karteda'); ansehen(); },
    neu() { K.sel = stand().ort; bilder.clear(); flecken.clear(); }, hier() { K.sel = stand().ort; },
    frame(dt) { if (!K.an) return; K.t += dt; if (K.flug) { const q = 1 - Math.exp(-dt * 5), F = K.flug; K.x += (F.x - K.x) * q; K.y += (F.y - K.y) * q; K.s *= (F.s / K.s) ** q; if (Math.abs(F.x - K.x) + Math.abs(F.y - K.y) < .3 && Math.abs(F.s / K.s - 1) < .004) K.flug = null; } alt += dt; if (alt < (F.size || K.flug ? 0 : calm ? .25 : .03)) return; alt = 0; male(); }
  }; return api;
};
