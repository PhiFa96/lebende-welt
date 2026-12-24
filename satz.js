// Tonsatz: aus einer Melodie werden Harmonien, Bass, Mittelstimmen und Gegenstimmen. Reine Rechnung, kein Klang.
// Zeit in Ticks: Viertel = 48, Sechzehntel = 12. Tonhöhe = [n, m, c, a]: n Notenlinie (c' = 28), m MIDI-Zahl, c Abweichung in Cent, a Pfeil im Notenbild.
// Gebiet R = { n, m, s, q }: Grundton (Linie, MIDI), Leiter in Halbtönen, Nummer der Kirchentonart.
// Akkord = { t: [[Linie mod 7, Halbton mod 12], …], l: Leiter als sieben Halbtöne nach Linie }.
if (typeof module !== 'undefined') globalThis.Song ??= require('./song.js');
const Satz = (() => {
  const { mod, MODE, ROOT, MET, rng } = Song, Q = 48, Z = 12, NAT = [0, 2, 4, 5, 7, 9, 11], LOF = [0, 2, 4, -1, 1, 3, 5];
  const nat = n => 12 * (Math.floor(n / 7) + 1) + NAT[mod(n, 7)], pc = m => mod(m, 12), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lof = (n, m) => LOF[mod(n, 7)] + 7 * (m - nat(n));

  // ---------- Gebiete ----------
  const norm = R => { const f = lof(R.n, R.m) + MODE[R.q].q; return f > 6 ? { ...R, n: R.n + 1 } : f < -6 ? { ...R, n: R.n - 1 } : R; }; // lieber sechs Vorzeichen als sieben
  const gebiet = (r, q) => norm({ n: 28 + ROOT[r].l, m: 60 + ROOT[r].p, s: MODE[q].s, q });
  const rueck = (R, dn, dm, q = R.q) => { let n = R.n + dn, m = R.m + dm; while (m > 71) { m -= 12; n -= 7; } while (m < 59) { m += 12; n += 7; } return norm({ n, m, s: MODE[q].s, q }); };
  const quinten = R => lof(R.n, R.m) + MODE[R.q].q;
  const ton = (R, d, x = 0) => [R.n + d, R.m + 12 * Math.floor(d / 7) + R.s[mod(d, 7)] + x];
  const okt = (p, o) => o ? [p[0] + 7 * o, p[1] + 12 * o, ...p.slice(2)] : p;
  const leiter = R => { const o = []; for (let d = 0; d < 7; d++) { const p = ton(R, d); o[mod(p[0], 7)] = pc(p[1]); } return o; };

  // ---------- Akkorde ----------
  // r Stufe, sev mit Septime, x Alterationen { Stufe: Halbtöne }
  function akk(R, r, o = {}) { const t = [0, 2, 4].concat(o.sev ? [6] : [], o.non ? [8] : []).map(i => { const d = mod(r + i, 7), p = ton(R, d, (o.x || {})[d] || 0); return [mod(p[0], 7), pc(p[1])]; }), l = leiter(R); t.forEach(([a, b]) => l[a] = b); return { t, l, r }; }
  const dom = (R, sev = 1) => akk(R, 4, { sev, x: { 6: 11 - R.s[6], 1: 2 - R.s[1], 4: 7 - R.s[4] } }); // echte Dominante mit Leitton, auch wo die Tonart keine hat
  const inA = (ch, m) => ch.t.some(x => x[1] === pc(m));
  const tonIn = (ch, i, lo, hi) => { const o = [], [c, p] = ch.t[i]; for (let k = 0; k < 9; k++) { let n = c + 7 * k, m = nat(n), a = mod(p - pc(m) + 6, 12) - 6; m += a; if (m >= lo && m <= hi) o.push([n, m]); } return o; };
  const alle = (ch, lo, hi) => ch.t.flatMap((_, i) => tonIn(ch, i, lo, hi).map(p => ({ p, i }))).sort((a, b) => a.p[1] - b.p[1]);
  const nahe = (ch, m, lo = 0, hi = 127) => alle(ch, lo, hi).map(x => x.p).sort((a, b) => Math.abs(a[1] - m) - Math.abs(b[1] - m))[0];
  // leitereigener Schritt von p aus, in der Leiter des Akkords
  const schritt = (l, p, k) => { const n = p[0] + k, a = l[mod(n, 7)], m = nat(n); return [n, m + mod(a - pc(m) + 6, 12) - 6]; };
  const par = (a0, a1, b0, b1) => a0 !== a1 && b0 !== b1 && pc(a1 - b1) === pc(a0 - b0) && (pc(a1 - b1) === 0 || pc(a1 - b1) === 7 || pc(a1 - b1) === 5 && a1 < b1);

  // ---------- Themen ----------
  // Aus einer Liedfassung wird ein Thema: Melodie in Ticks, Harmonien je Halbtakt
  function thema(mu, v = Song.cur(mu)) {
    const M = MET[v.b], B = M.bar * Z, mel = []; let u = (v.u || []).reduce((s, x) => s + x[1], 0), p = -u * Z;
    let vor = null; const add = (x, b, j) => { const t = Math.round(p), l = Math.round(p + x[1] * Z) - t, m = mel[mel.length - 1]; p += x[1] * Z; if (Song.haelt(vor, x) && m) { m.l += l; vor = x; return; } vor = x; mel.push({ t, l, d: x[2] === 'x' ? null : x[0], x: x[2] === '+' ? 1 : x[2] === '-' ? -1 : 0, f: x[2] || '', b, j, ...(x[3] ? { ly: x[3] } : {}) }); };
    (v.u || []).forEach((x, j) => add(x, -1, j)); v.n.forEach((b, i) => { p = i * B; b.forEach((x, j) => add(x, i, j)); });
    const slots = mu.k ? [] : Song.harmonize(v).map((r, i) => ({ t: i * M.seg * Z, l: M.seg * Z, r })); if (mu.fl && !mu.k) umdeuten(slots, mel, MODE[v.m].s);
    return { mu, v, k: mu.k, met: v.b, B, bars: v.n.length, len: v.n.length * B, mel, slots, u: u * Z, R: mu.k ? null : gebiet(mu.r, v.m), ms: v.s };
  }
  // Melodien aus der Flasche haben Vorzeichen. Wo eines den Grundton des Akkords trifft, wird der Ton lieber Terz oder Quinte: aus der siebten Stufe mit Leitton wird die Dominante
  function umdeuten(slots, mel, s) {
    slots.forEach((q, i) => { const an = {}, da = {}; mel.forEach(x => { if (x.d === null || x.t >= q.t + q.l || x.t + x.l <= q.t) return; const d = mod(x.d, 7), l = Math.min(x.t + x.l, q.t + q.l) - Math.max(x.t, q.t); da[d] = (da[d] || 0) + l; if (x.x) an[d] = x.x; }); if (an[q.r] === undefined) return;
      const wert = r => { const h = j => { const d = mod(r + j, 7); return s[d] + (an[d] || 0); }, a = mod(h(2) - h(0), 12), b = mod(h(4) - h(2), 12); return (a === 4 && b === 3 || a === 3 && b === 4 ? 0 : a === 3 && b === 3 ? 60 : a === 4 && b === 4 ? 90 : 400) - [0, 2, 4].reduce((z, j) => z + (da[mod(r + j, 7)] || 0), 0) + (r === 0 && i === slots.length - 1 ? -200 : 0); };
      q.r = [q.r, mod(q.r - 2, 7), mod(q.r - 4, 7)].sort((a, b) => wert(a) - wert(b))[0]; });
  }
  const singt = th => th.mel.filter(x => x.d !== null);
  // Der Berg: Teiltöne über (oder unter) einem Ton. Notiert wird der nächste Ton mit Pfeil
  const OBEN = [[0, 0, 0, 0], [1, 2, 4, 0], [2, 4, -14, 0], [3, 6, -49, -1], [4, 7, 2, 0], [5, 9, -59, -1], [6, 10, -31, -1]], UNTEN = [[0, 0, 0, 0], [1, 2, 31, 1], [2, 4, -41, -1], [3, 5, -2, 0], [4, 7, -51, -1], [5, 8, 14, 0], [6, 10, -4, 0]];
  const berg = r => ({ n: [32, 33, 31][mod(r, 3)], m: [67, 69, 65][mod(r, 3)] }); // klingender achter Teilton: g', a' oder f'
  const bergton = (P, d, un) => { const [a, b, c, e] = (un ? UNTEN : OBEN)[mod(d, 7)], o = Math.floor(d / 7); return [P.n + a + 7 * o, P.m + b + 12 * o, c, e]; };
  const TEIL = { 1: [-21, -36, 0, 0], 2: [-14, -24, 0, 0], 3: [-10, -17, 2, 0], 4: [-7, -12, 0, 0], 5: [-5, -8, -14, 0], 6: [-3, -5, 2, 0], 7: [-1, -2, -31, -1], 8: [0, 0, 0, 0], 9: [1, 2, 4, 0], 10: [2, 4, -14, 0], 11: [3, 6, -49, -1], 12: [4, 7, 2, 0], 13: [5, 9, -59, -1], 14: [6, 10, -31, -1], 15: [6, 11, -12, 0], 16: [7, 12, 0, 0], 18: [8, 14, 4, 0], 20: [9, 16, -14, 0], 24: [11, 19, 2, 0], 32: [14, 24, 0, 0] };
  const teil = (P, k) => { const [a, b, c, e] = TEIL[k]; return [P.n + a, P.m + b, c, e]; };

  // ---------- Vierstimmiges Gerüst ----------
  // Melodie und Stufen → Akkorde mit Bass. o.farbe 0 schlicht, 1 warm (Septimen); o.leit Leitton in Kadenzen; o.R anderes Gebiet
  function setz(th, o = {}) {
    const R = o.R || th.R, farbe = o.farbe || 0, N = th.slots.length, mel = th.mel.map(x => ({ ...x, p: x.d === null ? null : ton(R, x.d, x.x) }));
    const slots = th.slots.map((s, i) => {
      const nx = th.slots[i + 1], here = mel.filter(x => x.p && x.t < s.t + s.l && x.t + x.l > s.t), x = {}, half = i === N / 2 - 1, minor = R.s[2] === 3;
      if (o.leit && s.r === 4 && R.s[4] === 7 && R.s[6] === 10 && ((nx && nx.r === 0) || half) && !here.some(q => mod(q.d, 7) === 6 && !q.x)) x[6] = 1; // Leitton, wo ihn die Melodie erlaubt
      const major = pc(R.s[mod(s.r + 2, 7)] + (x[mod(s.r + 2, 7)] || 0) - R.s[s.r]) === 4, dominant = major && (s.r === 4 || (nx && mod(nx.r - s.r, 7) === 3)) && pc(R.s[mod(s.r + 6, 7)] - R.s[s.r]) === 10;
      const sept = i < N - 1 && (farbe ? (dominant && nx && nx.r === 0) || (!major && i % 2 === 1 && !half && nx && nx.r !== s.r) : (o.leit && dominant && nx && nx.r === 0 && i > N - 4));
      here.filter(q => q.x).forEach(q => { const d = mod(q.d, 7); if ([0, 2, 4].some(k => mod(s.r + k, 7) === d) && (d !== s.r || th.mu && th.mu.fl)) x[d] = q.x; });
      return { t: s.t, l: s.l, r: s.r, ch: akk(R, s.r, { sev: sept, x }), stumm: here.length === 0 };
    });
    const S = { th, R, mel, slots, len: th.len, B: th.B, met: th.met, u: th.u }; S.at = t => { let r = S.slots[0]; for (const s of S.slots) if (s.t <= t) r = s; else break; return r; };
    S.stille = th.mel.filter(x => x.f === 't').map(x => { const G = MET[th.met].grp.map(g => g * Z), e = x.t + x.l; let z = Math.floor(e / th.B) * th.B; for (let i = 0; z < e; i++) z += G[i % G.length]; return [Math.floor(x.t / 24) * 24, z]; }); // wo jemand fehlt, schweigen alle bis zum nächsten Schlag
    basslinie(S, o); return S;
  }
  const melAt = (S, t) => S.mel.find(x => x.p && x.t <= t && x.t + x.l > t), melVor = (S, t) => { let r = null; for (const x of S.mel) if (x.p && x.t < t) r = x; return r; };
  // Bass: Grundtöne, Umkehrungen und ruhige Schritte, gegen die Melodie geführt
  function basslinie(S, o = {}) {
    const lo = o.blo || 40, hi = o.bhi || 57, N = S.slots.length; let beam = [{ c: 0, a: [] }];
    S.slots.forEach((s, i) => {
      const nx = S.slots[i + 1], m1 = melAt(S, s.t), m0 = melVor(S, s.t), next = [], cand = [0, 1, 2].flatMap(j => tonIn(s.ch, j, lo, hi).map(p => ({ j, p })));
      for (const b of beam) for (const { j, p } of cand) {
        const q = b.a[i - 1], zd = s.zwischen, same = q && S.slots[i - 1].ch.r === s.ch.r && S.slots[i - 1].ch.t.length === s.ch.t.length; let c = b.c + [0, .5, 2.6][j] + Math.abs(p[1] - 48) * .03;
        if (j && (i === 0 || i === N - 1)) c += 4; if (j === 1 && i === N - 2) c += .5; if (j === 1 && s.ch.r === 4 && !o.weich) c += .2;
        if (j === 2) { if (nx && nx.r === 4 && s.r === 0) c -= 2; if (same) c -= 1.6; } if (zd && j === 1) c -= .7; if (q && S.slots[i - 1].zwischen && S.slots[i - 1].inv === undefined && b.a[i - 1].j === 1 && p[1] - q.p[1] !== 1) c += 3; // Leitton im Bass löst sich auf
        
        if (q) { const d = Math.abs(p[1] - q.p[1]); c += d === 0 ? (same ? .35 : .5) : d < 3 ? 0 : d < 5 ? .3 : d === 5 ? .12 : d === 7 ? .25 : d === 6 ? 1.3 : d === 12 ? .7 : d < 10 ? .9 : 2.2; if (m0 && m1 && par(q.p[1], p[1], m0.p[1], m1.p[1])) c += 4; if (m0 && m1 && (p[1] - q.p[1]) * (m1.p[1] - m0.p[1]) < 0) c -= .2; }
        next.push({ c, a: [...b.a, { j, p }] });
      }
      next.sort((a, b) => a.c - b.c); beam = next.slice(0, 30);
    });
    beam[0].a.forEach((x, i) => { S.slots[i].b = x.p; S.slots[i].inv = x.j; });
  }
  // Zwischendominanten: Der nächste Akkord bekommt seine eigene Dominante vorweg, aber nur, wo die Melodie sie trägt
  const grenze = (S, s) => { let a = 0; for (const g of MET[S.met].grp) { a += g * Z; if (a * 2 >= s.l) break; } return a < s.l ? a : s.l / 2; }; // in krummen Takten die Schlaggrenze hinter der Mitte
  function zwischen(S, o = {}) {
    const N = S.slots.length, K = [], skala = new Set(S.R.s.map(x => pc(S.R.m + x)));
    S.slots.forEach((s, i) => {
      const nx = S.slots[i + 1]; if (!nx || nx.ch.r === s.ch.r || s.l < 72) return; const [z, dr, qu] = nx.ch.t, q3 = pc(dr[1] - z[1]), q5 = pc(qu[1] - z[1]); if (q5 !== 7 || (q3 !== 3 && q3 !== 4)) return;
      const cut = s.l === 72 ? 48 : s.l === 144 ? 96 : s.l % 96 ? grenze(S, s) : s.l / 2, a = s.t + cut, D = [[z[0] + 4, z[1] + 7], [z[0] + 6, z[1] + 11], [z[0] + 1, z[1] + 2], [z[0] + 3, z[1] + 5]].map(([n, m]) => [mod(n, 7), pc(m)]), l = s.ch.l.slice(); D.forEach(([n, m]) => l[n] = m); if (D.some(([n, m]) => Math.abs(mod(m - NAT[n] + 6, 12) - 6) > 1)) return;
      const here = S.mel.filter(x => x.p && x.t < s.t + s.l && x.t + x.l > a), neu = D.filter(([, m]) => !skala.has(m)); let c = neu.length ? 0 : .8; // ganz leitereigen wäre keine Überraschung
      for (const x of here) { const lang = Math.min(x.t + x.l, s.t + s.l) - Math.max(x.t, a); if (!inA({ t: D }, x.p[1])) c += lang > 24 ? 9 : x.t % 48 === 0 ? 5 : 1.4; if (l[mod(x.p[0], 7)] !== pc(x.p[1])) c += 9; }
      const um = S.mel.filter(x => x.p && x.t < nx.t + nx.l && x.t + x.l > s.t); um.forEach(x => { if (neu.some(([n, m]) => mod(x.p[0], 7) === n && pc(x.p[1]) !== m)) c += 2.5; });
      c += nx.ch.r === 0 ? .6 : 0; c -= [0, .5, .2, .9][i % 4]; if (i === N - 2) c += 1; K.push({ i, c, cut, D: { t: D, l, r: 90 + nx.ch.r } });
    });
    const max = o.n ?? 3, nimm = []; for (const k of K.sort((a, b) => a.c - b.c)) if (k.c < 2.2 && nimm.length < max && !nimm.some(x => Math.abs(x.i - k.i) < 2)) nimm.push(k);
    if (nimm.length) { S.slots = S.slots.flatMap((s, i) => { const k = nimm.find(x => x.i === i); return k ? [{ ...s, l: k.cut }, { t: s.t + k.cut, l: s.l - k.cut, r: k.D.r, ch: k.D, zwischen: 1 }] : [s]; }); basslinie(S, o); } return S;
  }
  // Mittelstimmen: n Stimmen zwischen lo und hi, höchstens unter der Melodie; Strahlsuche mit den Regeln des strengen Satzes
  function stimmen(S, n, lo, hi, o = {}) {
    let beam = [{ c: 0, a: [] }]; const uni = o.frei;
    S.slots.forEach((s, i) => {
      const here = S.mel.filter(x => x.p && x.t < s.t + s.l && x.t + x.l > s.t).map(x => x.p[1] + 12 * (o.mo || 0)), top = uni || !here.length ? hi : Math.min(hi, Math.min(...here) - (o.eng ? 0 : 1)), P = [[lo, Math.max(top, lo + 9)], [lo, hi], [lo - 5, hi + 5]].map(([a, b]) => alle(s.ch, a, b)).find(q => q.length >= n + 1) || alle(s.ch, lo - 12, hi + 12), cand = [], T = s.ch.t.length, lead = pc(S.R.m + 11);
      const go = (k, a) => {
        if (k === n) { if (o.ber && a.some((x, j) => x.p[1] < o.ber[j][0] || x.p[1] > o.ber[j][1])) return; const has = new Set(a.map(x => x.i)); if (s.b) has.add(s.inv); here.forEach(m => s.ch.t.forEach((q, j) => { if (q[1] === pc(m)) has.add(j); })); const cnt = {}; a.forEach(x => cnt[x.i] = (cnt[x.i] || 0) + 1);
          let c = (has.has(0) ? 0 : 1.6) + (has.has(1) ? 0 : 3) + (has.has(2) ? 0 : .3) + (T > 3 && !has.has(3) ? 1 : 0) + (cnt[1] > 1 ? .8 : 0) + (T > 3 && cnt[3] > 1 ? 2.5 : 0); if (a.filter(x => pc(x.p[1]) === lead && s.ch.r === 4).length > 1) c += 3;
          for (let j = 0; j + 1 < n; j++) { const d = a[j].p[1] - a[j + 1].p[1]; c += d > 12 ? 2 : d < 3 ? .6 : 0; if (d < 5 && a[j + 1].p[1] < 48) c += 1.2; } if (o.nah && here.length) { const d = Math.min(...here) - a[0].p[1]; c += d > o.nah ? 1 + (d - o.nah) * .5 : d > o.nah - 3 ? .3 : 0; } if (o.nah && s.b) { let b = s.b[1]; while (b > 62) b -= 12; while (b < 41) b += 12; const d = a[n - 1].p[1] - b; c += d < 0 ? 4 : d === 0 ? .4 : d > 19 ? .8 : 0; } cand.push({ c, v: a.map(x => x.p) }); return; }
        for (const x of P) if (!a.length || x.p[1] < a[k - 1].p[1] && a[k - 1].p[1] - x.p[1] <= 14) go(k + 1, [...a, x]);
      };
      go(0, []); cand.sort((a, b) => a.c - b.c); const next = [], m0 = melVor(S, s.t), m1 = melAt(S, s.t), b0 = i ? S.slots[i - 1].b : null, b1 = s.b, mid = (lo + hi) / 2;
      for (const b of beam) for (const x of cand.slice(0, 44)) {
        const q = b.a[i - 1]; let c = b.c + x.c + Math.abs(x.v.reduce((z, p) => z + p[1], 0) / n - mid) * .06;
        if (q) for (let j = 0; j < n; j++) { const d = Math.abs(x.v[j][1] - q[j][1]); c += d * .13 + (d > 7 ? 1.5 : 0) + (d === 6 ? .5 : 0); if (b0 && b1 && par(q[j][1], x.v[j][1], b0[1], b1[1])) c += 3; if (m0 && m1 && !uni && par(q[j][1], x.v[j][1], m0.p[1], m1.p[1])) c += 3; for (let k = j + 1; k < n; k++) if (par(q[j][1], x.v[j][1], q[k][1], x.v[k][1])) c += 3; }
        next.push({ c, a: [...b.a, x.v] });
      }
      next.sort((a, b) => a.c - b.c); beam = next.slice(0, 16);
    });
    return beam[0].a;
  }

  // ---------- Gegenstimme ----------
  // Bewegt sich, wo die Melodie ruht, und ruht, wo sie sich bewegt. art: 'ruhig' | 'bewegt'
  function gegen(S, lo, hi, seed, art = 'ruhig', mo = 0) {
    const R = rng(seed), G = MET[S.met].grp.map(g => g * Z), P = [], mid = (lo + hi) / 2;
    for (let t = 0; t < S.len;) for (const g of G) {
      const on = S.mel.filter(x => x.p && x.t >= t && x.t < t + g).length, stumm = S.stille.some(([a, e]) => t < e && t + g > a), u = R();
      const cut = g === 72 ? (on > 1 ? (art === 'bewegt' && u < .35 ? [48, 24] : [72]) : u < .5 ? [24, 24, 24] : [48, 24]) : g === 48 ? (on > 1 ? [48] : on === 1 ? (art === 'bewegt' && u < .6 ? [24, 24] : [48]) : art === 'bewegt' && u < .5 ? [24, 24] : [36, 12]) : [g];
      let p = t; for (const l of cut) { P.push({ t: p, l, stumm }); p += l; } t += g;
    }
    // zwei ruhige Schläge dürfen verschmelzen
    if (art === 'ruhig') for (let i = 0; i + 1 < P.length; i++) if (P[i].l === 48 && P[i + 1].l === 48 && P[i].t % 96 === 0 && R() < .45) { P[i].l = 96; P.splice(i + 1, 1); }
    const K = P.map(x => { const s = S.at(x.t), o = []; for (let n = 14; n < 60; n++) { const a = s.ch.l[mod(n, 7)], m = nat(n), q = [n, m + mod(a - pc(m) + 6, 12) - 6]; if (q[1] >= lo && q[1] <= hi) o.push({ p: q, in: inA(s.ch, q[1]), j: R() * .7 }); } return o; });
    const un = (i, k) => { const x = P[i], p = k.p[1], st = x.t % S.B === 0 ? 2 : G.reduce((a, g) => [a[0] + g, a[1] || a[0] === x.t % S.B], [0, 0])[1] ? 1 : 0, m = melAt(S, x.t); let c = k.j + (k.in ? 0 : st ? 2.8 : .6) + Math.abs(p - mid) * .05; if (m) { const d = pc(m.p[1] + 12 * mo - p); c += [.9, 4, 1.2, 0, 0, .4, .9, .4, 0, 0, 1, 4][d]; } if (i === P.length - 1 && !k.in) c += 9; return c; };
    let f = K[0].map(k => un(0, k)); const back = [];
    for (let i = 1; i < P.length; i++) { const m0 = melVor(S, P[i].t), m1 = melAt(S, P[i].t), g = [], b = [];
      K[i].forEach((k, a) => { let best = 1e9, w = 0; K[i - 1].forEach((q, e) => { const s = Math.abs(k.p[0] - q.p[0]), d = Math.abs(k.p[1] - q.p[1]); let c = f[e] + ([1.1, 0, .35, .6, .8, 1.1, 4, 1.2][s] ?? 5) + (d === 6 ? 1.5 : 0) + (!q.in && s > 1 ? 3 : 0) + (!k.in && s > 1 ? 2 : 0); if (m0 && m1) { if (par(q.p[1], k.p[1], m0.p[1], m1.p[1])) c += 4; if ((k.p[1] - q.p[1]) * (m1.p[1] - m0.p[1]) > 0) c += .25; } if (c < best) { best = c; w = e; } }); g[a] = best + un(i, k); b[a] = w; }); back.push(b); f = g; }
    let j = f.indexOf(Math.min(...f)); const o = [K[P.length - 1][j].p]; for (let i = P.length - 2; i >= 0; i--) { j = back[i][j]; o.unshift(K[i][j].p); }
    return P.map((x, i) => ({ t: x.t, l: x.l, p: x.stumm ? null : o[i] }));
  }

  // ---------- Motive ----------
  // Kopf eines Themas: die ersten Takte (mit Auftakt), Tonstufen bezogen auf den ersten betonten Ton
  function kopf(th, bars = 2, o = {}) {
    const a = th.mel.filter(x => x.b < bars && (o.auftakt || x.b >= 0)), b0 = th.mel.find(x => x.b === 0 && x.d !== null); const n = a.map(x => ({ t: x.t, l: x.l, d: x.d === null ? null : x.d - b0.d, f: x.f })); return { n, len: bars * th.B, B: th.B, met: th.met, d0: b0.d };
  }
  const umkehr = k => ({ ...k, n: k.n.map(x => ({ ...x, d: x.d === null ? null : -x.d })) }), dehne = (k, f) => ({ ...k, len: k.len * f, n: k.n.map(x => ({ ...x, t: x.t * f, l: x.l * f })) });
  // Motiv in einen Akkord setzen: Lage nahe m, auf betonten Zeiten möglichst Akkordtöne. at(t) liefert den Akkord zur Zeit t
  function setze(k, at, m, o = {}) {
    const st = x => x.l * (x.t % k.B === 0 ? 2 : 1), base = at(0), best = [1e9]; for (let n = 14; n < 60; n++) { const p = schritt(base.l, [n, 0], 0); if (Math.abs(p[1] - m) > (o.weit || 8)) continue; let c = Math.abs(p[1] - m) * .5; const v = k.n.map(x => { if (x.d === null) return null; const ch = at(x.t), q = schritt(ch.l, [n + x.d, 0], 0); if (!inA(ch, q[1])) c += st(x) * .06; return q; }); if (c < best[0]) { best[0] = c; best[1] = v; } }
    return k.n.map((x, i) => ({ t: x.t, l: x.l, p: best[1][i], f: x.f }));
  }

  // ---------- Themen umformen ----------
  // Schneller Dreier: Aus jedem halben Takt wird ein ganzer Dreivierteltakt
  function dreier(th) {
    if (th.met === '3/4') return th; const sechs = th.met === '6/8', h = sechs ? 72 : 96, on = new Set(th.mel.flatMap(x => [x.t, x.t + x.l]));
    const T = t => { const k = Math.floor(t / h), r = t - k * h, a = k * h; return k * 144 + (sechs ? r * 2 : r <= 48 ? r * 2 : r === 72 && !on.has(a + 48) && !on.has(a + 60) ? 96 : r + 48); };
    const mel = th.mel.map(x => { const a = T(x.t), z = T(x.t + x.l); return { ...x, t: a, l: z - a, b: Math.floor(a / 144) }; }), slots = th.slots.map(s => ({ t: T(s.t), l: 144, r: s.r })), bars = th.len / h;
    return { ...th, met: '3/4', B: 144, bars, len: bars * 144, mel, slots, u: Math.max(0, -mel[0].t) };
  }
  // Marschschritt: Dreier werden auf vier gestreckt, Sechsachtel bleiben, denn auch damit kann man marschieren
  function marsch(th) {
    if (th.met !== '3/4') return th; const T = t => { const k = Math.floor(t / 144), r = t - k * 144; return k * 192 + (r <= 48 ? r * 2 : r + 48); };
    const mel = th.mel.map(x => { const a = T(x.t), z = T(x.t + x.l); return { ...x, t: a, l: z - a }; }), slots = th.slots.flatMap(s => [{ t: T(s.t), l: 96, r: s.r }, { t: T(s.t) + 96, l: 96, r: s.r }]); return { ...th, met: '4/4', B: 192, len: th.bars * 192, mel, slots, u: Math.max(0, -mel[0].t) };
  }
  // Nur ein Stück eines Gerüsts, Takte a bis b, auf null geschoben
  function stueck(S, a, b) { const x = a * S.B, z = b * S.B, k = (q, t) => ({ ...q, t }), o = { ...S, len: z - x, mel: S.mel.filter(q => q.t >= x - (a ? 0 : 1e6) && q.t < z).map(q => k(q, q.t - x)), slots: S.slots.filter(q => q.t >= x && q.t < z).map(q => k(q, q.t - x)), stille: S.stille.filter(([p]) => p >= x && p < z).map(([p, q]) => [p - x, q - x]) }; o.at = t => { let r = o.slots[0]; for (const s of o.slots) if (s.t <= t) r = s; else break; return r; }; return o; }

  // ---------- Choral ----------
  // Jede Zeile bekommt einen Auftakt, wenn das Lied keinen hat: Die Verse sind Jamben. Der letzte Ton der Zeile davor gibt etwas ab
  function auftakte(S, zeilen = 4) {
    if (S.u) return S; const h = S.len / zeilen, mel = S.mel.map(x => ({ ...x })), neu = [], Zl = []; let ok = 0;
    for (let i = 0; i < zeilen; i++) { const t = i * h; Zl.push(t); const erst = mel.find(x => x.p && x.t >= t), vor = mel.filter(x => x.t < t).pop(); if (!erst || erst.t !== t) continue; let l = S.met === '6/8' ? 24 : 48; if (vor && !vor.p && vor.t + vor.l >= t && vor.l >= 24) { l = Math.min(l, vor.l); } else if (vor && vor.p && vor.l < 48 && i) { Zl[i] = vor.t; ok = Math.max(ok, vor.l); continue; } else if (vor) { if (vor.l < 96) l = 24; if (l) vor.l -= l; } if (!l) continue;
      const g = S.R.m, wurzel = pc(erst.p[1] - g) === 0; let p; if (i === 0) p = wurzel ? nahe({ t: [[mod(S.R.n + 4, 7), pc(g + 7)]] }, erst.p[1] - 5) : erst.p.slice(0, 2); else { const ch = S.at(t - l).ch; p = inA(ch, erst.p[1]) && !wurzel ? erst.p.slice(0, 2) : nahe(ch, erst.p[1] - 3, erst.p[1] - 7, erst.p[1] + 2) || erst.p.slice(0, 2); } neu.push({ t: t - l, l, d: 0, x: 0, f: '', b: Math.floor((t - l) / S.B), p }); Zl[i] = t - l; ok = Math.max(ok, l); }
    const T = { ...S, zeilen: Zl, mel: mel.concat(neu).sort((a, b) => a.t - b.t), u: ok }; T.at = t => { let r = T.slots[0]; for (const s of T.slots) if (s.t <= t) r = s; else break; return r; }; return T;
  }
  // Ein neuer Akkord auf jeden Schlag, Kadenzen an den Zeilenenden, Zwischendominanten nur mit Auflösung. Für Dur, Lydisch und Mixolydisch
  function choral(th, R, o = {}) {
    const S = setz(th, { R, leit: 1 }), U = th.met === '6/8' ? 72 : 48, N = S.len / U, je = th.B / U, zl = N / (o.zeilen || 4), K = [];
    [0, 1, 2, 3, 4, 5, 6].forEach(r => { const ch = akk(R, r), q = pc(ch.t[2][1] - ch.t[0][1]); K.push({ ch, r, c: q === 6 ? 2.6 : [0, .15, .75, 0, .5, .1, .7][r], art: '' }); }); const V = dom(R, 0), V7 = dom(R, 1); K.push({ ch: V, r: 4, c: 0, art: 'V' }, { ch: V7, r: 4, c: .15, art: 'V' });
    [1, 2, 3, 4, 5].forEach(z => { const zi = z === 4 ? V : akk(R, z); if (pc(zi.t[2][1] - zi.t[0][1]) !== 7) return; const [w] = zi.t, D = [[w[0] + 4, w[1] + 7], [w[0] + 6, w[1] + 11], [w[0] + 1, w[1] + 2], [w[0] + 3, w[1] + 5]].map(([n, m]) => [mod(n, 7), pc(m)]); if (D.some(([n, m]) => Math.abs(mod(m - NAT[n] + 6, 12) - 6) > 1)) return; const l = leiter(R).slice(); D.forEach(([n, m]) => l[n] = m); if (z === 3 && R.q !== 2 || z !== 3) K.push({ ch: { t: D, l, r: 90 + z }, r: mod(z + 4, 7), c: [0, .8, 1.3, .7, .55, .6][z], art: 'Z', ziel: z }); });
    const passt = (k, i) => { const a = i * U, z = a + U; let c = 0; S.mel.forEach((x, j) => { if (!x.p || x.t >= z || x.t + x.l <= a) return; const drin = inA(k.ch, x.p[1]), an = x.t <= a, falsch = k.ch.l[mod(x.p[0], 7)] !== pc(x.p[1]); if (falsch) c += 6; if (drin) { if (an && pc(x.p[1]) === k.ch.t[0][1]) c -= .1; if (k.art && pc(x.p[1]) === k.ch.t[1][1]) c += .2; return; } const nx = S.mel[j + 1], kurz = x.l <= 24, schr = nx && nx.p && Math.abs(nx.p[0] - x.p[0]) === 1; c += an ? (kurz && schr ? 1.3 : schr && x.t === a && x.l <= 48 ? 2.6 : 5) : kurz ? (schr ? .15 : .9) : 2.2; }); return c; };
    const geh = (a, b, i) => { const takt = i % je === 0; if (a === b || a.r === b.r && !a.art && !b.art) return takt ? 1.5 : .75; if (a.art === 'Z') return b.r === a.ziel && b.art !== 'Z' && (a.ziel !== 4 || b.art === 'V' || b.r === 4) ? -.35 : 9; if (a.art === 'V') return b.art === 'V' ? (a.ch.t.length < b.ch.t.length ? .35 : 1.5) : b.r === 0 ? (takt ? -.35 : 0) : b.r === 5 ? .35 : b.r === 3 && b.art !== 'Z' ? 2.4 : 4; const d = mod(b.r - a.r, 7); let c = [1, .3, .85, .05, .3, .28, .9][d]; if (b.art === 'Z') c += .15; if (a.r === 4 && b.r === 3) c += .8; if (a.r === 1 && b.r === 0) c += .9; if (b.art === 'V' && (a.r === 1 || a.r === 3)) c -= .25; return c; };
    const ende = (k, i) => { const z = Math.floor(i / zl), q = zl - 1 - i % zl; if (q === 0) { const g = [k.r === 0 ? 0 : k.r === 4 && k.art !== 'Z' ? .1 : k.r === 5 ? .3 : 2, k.r === 4 && k.ch.t.length === 3 && k.art !== 'Z' ? -.4 : k.r === 0 ? .5 : 2.4, k.r === 3 && !k.art || k.r === 5 ? 0 : k.r === 1 && !k.art ? .4 : k.r === 0 ? 1 : 1.4, k.r === 0 && !k.art ? -2 : 12][z] ?? 0; return g + (k.art === 'Z' ? 5 : 0); } if (z === (o.zeilen || 4) - 1 && q <= 2 && k.r === 0) return .4; if (z === (o.zeilen || 4) - 1 && q === 1) return k.r === 4 && k.art !== 'Z' ? -1.1 : k.r === 3 && !k.art ? 0 : .8; return 0; };
    let f = K.map(k => k.c + passt(k, 0) + (k.r === 0 && !k.art ? 0 : 1.6)); const bk = []; for (let i = 1; i < N; i++) { const g = [], b = []; K.forEach((k, a) => { let m = 1e9, w = 0; K.forEach((q, e) => { let c = f[e] + geh(q, k, i); const held = S.mel.find(x => x.p && x.t < i * U && x.t + x.l > i * U); if (held && (q === k || q.r === k.r && !q.art && !k.art)) c -= i % je ? .45 : .3; if (c < m) { m = c; w = e; } }); g[a] = m + k.c + passt(k, i) + ende(k, i); b[a] = w; }); bk.push(b); f = g; }
    let j = f.indexOf(Math.min(...f)); const w = [j]; for (let i = N - 2; i >= 0; i--) { j = bk[i][j]; w.unshift(j); } const slots = []; w.forEach((q, i) => { const k = K[q], l = slots[slots.length - 1]; if (l && l.k === k && i % je) l.l += U; else slots.push({ t: i * U, l: U, r: k.ch.r, ch: k.ch, k, stumm: false, ...(k.art === 'Z' ? { zwischen: 1 } : {}) }); }); S.slots = slots; basslinie(S, o); return S;
  }

  // ---------- Der Berg als Gerüst ----------
  // Ein Lied der Schummerlinge über seinem Grundton: Alle Töne sind Teiltöne, deshalb passt jeder Einsatz zu jedem
  function bergsatz(th, P, o = {}) {
    const un = th.v.m, t8 = [0, 4, 7].map((h, i) => [mod(P.n + 2 * i, 7), pc(P.m + h)]), l = []; OBEN.forEach(([n, m]) => l[mod(P.n + n, 7)] = pc(P.m + m)); const ch = { t: t8, l, r: 0 };
    const S = { th, P, R: { n: P.n, m: P.m, s: [0, 2, 4, 6, 7, 9, 10], q: 2 }, mel: th.mel.map(x => ({ ...x, p: x.d === null ? null : bergton(P, x.d + (o.d || 0), un) })), slots: Array.from({ length: th.bars }, (_, i) => ({ t: i * th.B, l: th.B, r: 0, ch, b: teil(P, 2), inv: 0 })), len: th.len, B: th.B, met: th.met, u: th.u, stille: th.mel.filter(x => x.f === 't').map(x => [x.t, x.t + x.l]) }; S.at = t => S.slots[clamp(Math.floor(t / th.B), 0, th.bars - 1)]; return S;
  }
  const rein = (P, p) => { const h = mod(p[1] - P.m, 12), c = { 0: [0, 0], 2: [4, 0], 4: [-14, 0], 6: [-49, -1], 7: [2, 0], 9: [-59, -1], 10: [-31, -1], 11: [-12, 0] }[h]; return c ? [p[0], p[1], c[0], c[1]] : p; }; // temperierter Ton → nächster Teilton

  // ---------- Wege zwischen Tonarten ----------
  // Dreiklänge als { g: [Linie, Halbton], M: Dur? }; der Weg mit den kleinsten Bewegungen
  const drei = (n, m, M) => { const t = [[n, m], [n + 2, m + (M ? 4 : 3)], [n + 4, m + 7]].map(([a, b]) => [mod(a, 7), pc(b)]); return t; };
  function weg(von, R, len) { // von: Akkord, Ziel: Dominante von R; len Akkorde dazwischen
    const z = dom(R, 0).t.map(x => x[1]), K = []; for (let i = 0; i < 12; i++) for (const M of [0, 1]) { let bl = null; for (let n = 0; n < 7; n++) { const a = mod(i - NAT[n] + 6, 12) - 6; if (Math.abs(a) > 1) continue; const f = LOF[n] + 7 * a + (M ? 0 : -3), d = Math.abs(f - quinten(R)); if (!bl || d < bl.d) bl = { d, n }; } K.push({ t: drei(bl.n, i, M), i, M }); }
    const dist = (a, b) => { let best = 99; for (let r = 0; r < 3; r++) { let s = 0; for (let j = 0; j < 3; j++) { const d = Math.abs(a[j] - b[(j + r) % 3]) % 12; s += Math.min(d, 12 - d); } best = Math.min(best, s); } return best; }, v0 = von.t.slice(0, 3).map(x => x[1]);
    let f = K.map(k => dist(v0, k.t.map(x => x[1])) + (k.t.every((x, j) => x[1] === v0[j]) ? 9 : 0)); const bk = [];
    for (let i = 1; i < len; i++) { const g = [], b = []; K.forEach((k, a) => { let m = 1e9, w = 0; K.forEach((q, e) => { const d = dist(q.t.map(x => x[1]), k.t.map(x => x[1])), up = mod(k.i - q.i, 12); const c = f[e] + (d === 0 ? 9 : Math.abs(d - 2) * .7) + (up === 5 ? -.6 : up === 6 ? 1 : 0); if (c < m) { m = c; w = e; } }); g[a] = m; b[a] = w; }); bk.push(b); f = g; }
    let j = 0, m = 1e9; K.forEach((k, a) => { const d = dist(k.t.map(x => x[1]), z), up = mod(z[0] - k.i, 12), c = f[a] + (d === 0 ? 9 : d * .5) + (up === 2 || up === 7 ? -1.2 : 0); if (c < m) { m = c; j = a; } }); const o = [K[j]]; for (let i = len - 2; i >= 0; i--) { j = bk[i][j]; o.unshift(K[j]); }
    const l = leiter(R); return o.map(k => { const s = l.slice(); k.t.forEach(([a, b]) => s[a] = b); return { t: k.t, l: s, r: -1 }; });
  }
  // Ein Gerüst aus freien Akkorden: [{ ch, l }], ohne Melodie
  function geruest(R, met, folge, o = {}) { let t = 0; const slots = folge.map(x => { const s = { t, l: x.l, r: x.ch.r, ch: x.ch, stumm: false }; t += x.l; return s; }), S = { R, met, B: MET[met].bar * Z, mel: [], slots, len: t, u: 0, stille: [], th: null }; S.at = q => { let r = S.slots[0]; for (const s of S.slots) if (s.t <= q) r = s; return r; }; if (o.bass) slots.forEach((s, i) => { s.b = o.bass(s, i); s.inv = s.ch.t.findIndex(x => x[1] === pc(s.b[1])); }); else basslinie(S, o); return S; }

  return { Q, Z, NAT, mod, pc, nat, lof, clamp, norm, gebiet, rueck, quinten, ton, okt, leiter, akk, dom, inA, tonIn, alle, nahe, schritt, par, thema, singt, berg, bergton, teil, setz, stimmen, gegen, basslinie, kopf, umkehr, dehne, dreier, marsch, stueck, zwischen, auftakte, choral, bergsatz, rein, setze, weg, geruest, melAt, melVor, drei };
})();
if (typeof module !== 'undefined') module.exports = Satz;
