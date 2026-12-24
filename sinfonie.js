// Orchestersatz: Abschnitte, Linien, Flächen, Bässe und Schlagzeug, aus denen die Sätze der Insel-Sinfonie gebaut sind.
// Ergebnis: { titel, saetze: [{ no, titel, takte, spuren: { fl1: [Note …] …}, tempo, texte, …}] }. Reine Rechnung, kein Klang, kein Bild.
// Note = { t, l, p: [Tonhöhen], v: Stärke 1 ppp … 8 fff, a: Artikulation, k: Spielweise, tx: Text darüber, ly: Silbe }
//   a: '.' kurz, '-' breit, '>' Akzent, '^' stark, '(' Bogen auf, ')' Bogen zu, 'z' Tremolo oder Wirbel, 'g' Glissando zur nächsten Note, 'f' Fermate, 'r' Arpeggio
//   k: ar gestrichen, pz gezupft, tr Tremolo, so mit Dämpfer, na Naturton
if (typeof module !== 'undefined') { globalThis.Song ??= require('./song.js'); globalThis.Satz ??= require('./satz.js'); }
const Sinfonie = (() => {
  const { Q, Z, mod, pc, nat, clamp, ton, okt, akk, dom, inA, alle, nahe, schritt, tonIn } = Satz, { MET, rng } = Song;
  const LV = ['', 'ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];
  // Spur → tiefster und höchster Ton, angenehme Mitte (klingend)
  const LAGE = { pc: [74, 105, 88], fl1: [60, 96, 79], fl2: [60, 93, 74], ob1: [58, 88, 74], ob2: [58, 86, 70], eh: [52, 81, 66], kl1: [50, 91, 71], kl2: [50, 87, 65], fg1: [34, 71, 55], fg2: [34, 67, 48],
    hn1: [41, 77, 61], hn2: [41, 74, 56], hn3: [41, 77, 60], hn4: [36, 72, 53], tp1: [54, 82, 70], tp2: [54, 80, 66], ps1: [40, 70, 58], ps2: [40, 67, 54], ps3: [34, 62, 48], tb: [28, 58, 41], pk: [38, 57, 45],
    gl: [79, 108, 90], ce: [60, 105, 84], rg: [60, 77, 67], hr: [48, 100, 72], hl: [24, 72, 45], vs: [55, 98, 78], vl1: [55, 98, 76], vl2: [55, 93, 68], va: [48, 84, 60], cs: [36, 76, 58], vc: [36, 74, 52], kb: [28, 55, 40], so: [60, 81, 71], al: [55, 74, 65], te: [48, 69, 60], ba: [41, 62, 51] };
  const GUT = { pc: [79, 100], fl1: [65, 93], fl2: [62, 89], ob1: [60, 83], ob2: [60, 80], eh: [54, 75], kl1: [53, 86], kl2: [52, 80], fg1: [36, 66], fg2: [35, 62], hn1: [47, 72], hn2: [43, 69], hn3: [47, 72], hn4: [41, 67], tp1: [58, 79], tp2: [57, 76], ps1: [44, 67], ps2: [42, 64], ps3: [36, 58], tb: [30, 52], vs: [57, 93], vl1: [57, 95], vl2: [55, 88], va: [48, 79], cs: [40, 72], vc: [38, 70], kb: [28, 50], gl: [79, 105], ce: [65, 100] }; // hier klingt es ohne Mühe
  const STREICH = new Set(['vl1', 'vl2', 'va', 'vc', 'kb', 'vs', 'cs']);

  // ---------- Satz und Abschnitt ----------
  function satz(no, titel, o = {}) { return { no, titel, takte: [], spuren: {}, tempo: [], texte: [], marken: [], cues: [], stufen: {}, t: 0, ...o }; }
  // Abschnitt aus n Takten. o: L Stärke [[Takt, Stufe], …], q Viertel je Minute, tx Tempoangabe, cue { j, x, v, nacht }, z Studierzeichen, auf ein eigener kurzer Auftakt davor
  function teil(M, met, n, R, o = {}) {
    const B = MET[met].bar * Z, ta = M.t, k = o.k !== undefined ? o.k : R ? Satz.quinten(R) : 0; if (o.auf) { M.takte.push({ t: ta, l: o.auf, v: B - o.auf, met, k }); M.t += o.auf; } const t0 = M.t, L = (o.L || [[0, 5]]).map(([b, v]) => [t0 + b * B, v]);
    for (let i = 0; i < n; i++) M.takte.push({ t: t0 + i * B, l: B, met, k }); M.t += n * B;
    if (o.q || o.tx) M.tempo.push({ t: ta, q: o.q, tx: o.tx }); if (o.rit) M.tempo.push({ t: t0 + (n - o.rit[0]) * B, t2: t0 + n * B, f: o.rit[1], tx: o.rit[2] || 'rit.' }); if (o.cue) M.cues.push({ t: ta, ...o.cue }); if (o.z !== 0) M.marken.push(ta);
    const lev = t => { t += t0; if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (t - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[L.length - 1][1]; };
    const C = { M, t0, met, B, n, R, len: n * B, lev, grp: MET[met].grp.map(g => g * Z), L };
    C.put = (tr, t, l, p, e = {}) => { if (l <= 0) return; const { off = 0, ...r } = e; (M.spuren[tr] ||= []).push({ t: t0 + t, l, p: p ? (Array.isArray(p[0]) ? p : [p]) : [], v: clamp(lev(t) + off, .6, 8.4), a: '', off, s: t0, ...(l >= 72 && Math.abs(lev(t + l) - lev(t)) > .3 ? { v2: clamp(lev(t + l) + off, .6, 8.4) } : {}), ...r }); };
    C.text = (t, x, tr) => M.texte.push({ t: t0 + t, x, tr }); C.cue = (b, c) => M.cues.push({ t: t0 + b * B, ...c });
    (M.teile ||= []).push(C); return C;
  }
  const halt = (M, l = 1.6) => { const b = M.takte[M.takte.length - 1]; M.tempo.push({ t: b.t + b.l - Z * 4, halt: l }); };

  // ---------- Linien ----------
  // Oktavlage finden, in der die Linie im Instrument gut liegt
  function lage(ns, tr, o = 0) { const [lo, hi, mid] = LAGE[tr], m = ns.filter(x => x.p).map(x => x.p[1]); if (!m.length) return 0; let best = 0, bc = 1e9; const a = Math.min(...m), z = Math.max(...m), av = m.reduce((s, x) => s + x, 0) / m.length; for (let k = -4; k <= 4; k++) { const [u, v] = GUT[tr] || [lo, hi], c = Math.max(0, lo - a - 12 * k) * 4 + Math.max(0, z + 12 * k - hi) * 4 + Math.max(0, u - a - 12 * k) * .9 + Math.max(0, z + 12 * k - v) * .9 + Math.abs(av + 12 * k - mid) * .22 + Math.abs(k - o) * 3; if (c < bc) { bc = c; best = k; } } return best; }
  // ns = [{ t, l, p, f }]. leg: 'b' Bogen je Takt, 'g' je Schlag, 'p' je zwei Takte, '' einzeln, '.' kurz, '-' breit, '>' betont
  function linie(C, tr, ns, o = {}) {
    const { leg = 'b', off = 0, okt: ok = 0, von = -1e9, bis = 1e9, dt = 0, k, fest, tx } = o, g = fest ? ok : lage(ns.filter(x => x.t >= von && x.t < bis), tr, ok), a = ns.filter(x => x.t >= von && x.t < bis && x.t + dt < C.len), out = []; let first = true;
    const [lo, hi] = LAGE[tr], span = leg === 'p' ? C.B * 2 : leg === 'g' ? 0 : C.B, grp = t => { if (span) return Math.floor(t / span); let r = mod(t, C.B), i = 0; while (r >= C.grp[i]) r -= C.grp[i++]; return Math.floor(t / C.B) * 10 + i; };
    a.forEach((x, i) => {
      if (!x.p) return; let p = okt(x.p, g); while (p[1] > hi) p = okt(p, -1); while (p[1] < lo) p = okt(p, 1); const t = x.t + dt, l = Math.min(x.l, C.len - t); let s = '';
      if (leg === '.') s = l <= 24 ? '.' : l <= 48 ? '-' : ''; else if (leg === '>') s = l >= 24 ? '>' : '.'; else if (leg === '-') s = '-';
      if (x.f === '~') s += 'z'; out.push({ t, l, p, a: s, f: x.f }); if (tx && first) { out[out.length - 1].tx = tx; first = false; }
    });
    if ('bgp'.includes(leg) && leg) for (let i = 0; i < out.length;) { let j = i; while (j + 1 < out.length && grp(out[j + 1].t) === grp(out[i].t) && out[j + 1].t === out[j].t + out[j].l && out[j + 1].p[1] !== out[j].p[1]) j++; if (j > i) { out[i].a += '('; out[j].a += ')'; } i = j + 1; }
    out.forEach(x => { const e = { off, a: x.a }; if (k) e.k = k; if (x.tx) e.tx = x.tx; if (x.f === '~') e.tx = 'meckernd'; C.put(tr, x.t, x.l, x.p, e); }); return g;
  }
  const inTerzen = (S, o = {}) => S.mel.map(x => { if (!x.p) return { ...x }; const s = S.at(Math.max(0, x.t)); let q = schritt(s.ch.l, x.p, -2); if (x.l >= 24 || x.t % 48 === 0) for (let k = -2; k > -6 && !inA(s.ch, q[1]); k--) q = schritt(s.ch.l, x.p, k); return { ...x, p: q, f: '' }; }); // zweite Stimme in Terzen und Sexten
  // Vorhalte: Wo eine Mittelstimme einen Schritt fällt, hält sie den alten Ton in den neuen Akkord hinein. Höchstens einer je Harmoniewechsel
  function vorhalte(C, S, V, n, lang) {
    const o = new Map(); let letzte = -9;
    S.slots.forEach((s, i) => { if (!i || s.l < 72 || s.zwischen || i - letzte < 2) return; const vor = S.slots[i - 1]; if (vor.t + vor.l !== s.t || S.stille.some(([a, z]) => a < s.t + s.l && z > vor.t)) return; const m = Satz.melAt(S, s.t); let best = null, bc = 1.5;
      for (let j = 0; j < n; j++) { const a = V[i - 1][j][1], b = V[i][j][1], d = a - b; if (d < 1 || d > 2 || inA(s.ch, a)) continue; let c = d === 1 ? 0 : .3; if (m && pc(m.p[1]) === pc(b)) c += 2; if (m && pc(m.p[1] - a) === 1 || m && pc(a - m.p[1]) === 1) c += 2; V[i].forEach((p, q) => { if (q !== j && q < n && pc(p[1]) === pc(b)) c += 1.2; if (q !== j && q < n && Math.abs(p[1] - a) === 1) c += 1; }); if (s.b && pc(s.b[1]) === pc(b)) c += .4; if (c < bc) { bc = c; best = j; } }
      if (best !== null) { o.set(i + ':' + best, C.grp[0] === 72 ? (s.l >= 144 && lang >= 48 ? 48 : 24) : Math.min(lang, s.l / 2)); letzte = i; } }); return o;
  }
  const GERADE = new Set(['6/8', '3/4', '4/4']); // die Taktarten, die auf der Insel wachsen. Alle anderen kommen mit der Flasche, dort endet jeder Nachschlag am Taktstrich
  // Flächen: jede Spur bekommt eine Stimme aus V. art: lang, puls, nach, hopp, trem, syn, schlag
  function flaeche(C, S, trs, V, o = {}) {
    const { art = 'lang', off = 0, k, dt = 0, von = 0, bis = S.len, vorhalt = 0 } = o, VH = vorhalt ? vorhalte(C, S, V, trs.length, vorhalt) : null;
    trs.forEach((tr, j) => {
      if (!tr) return; const e = { off, ...(k ? { k } : {}) }; let run = null; const flush = () => { if (run) C.put(tr, run.t + dt, run.l, run.p, { ...e, a: (art === 'trem' ? 'z' : '') + (run.a || ''), ...(art === 'trem' ? { k: 'tr' } : {}) }); run = null; };
      S.slots.forEach((s, i) => {
        if (s.t < von || s.t >= bis) return; let p = V[i][j]; const [lo, hi] = LAGE[tr]; while (p[1] > hi) p = okt(p, -1); while (p[1] < lo) p = okt(p, 1);
        const gap = S.stille.find(([a, z]) => a < s.t + s.l && z > s.t);
        if (art === 'lang' || art === 'trem') { if (gap) { flush(); if (gap[0] > s.t) C.put(tr, s.t + dt, gap[0] - s.t, p, e); if (gap[1] < s.t + s.l) run = { t: gap[1], l: s.t + s.l - gap[1], p }; return; } if (run && run.p[1] === p[1] && run.t + run.l === s.t && run.l < C.B * 2 && !(s.t % (C.B * 4) === 0)) run.l += s.l; else { const vh = VH && run && VH.has(i + ':' + j) ? VH.get(i + ':' + j) : 0; if (vh) { run.l += vh; run.a = (run.a || '') + '('; } flush(); run = { t: s.t + vh, l: s.l - vh, p, a: vh ? ')' : '' }; } return; }
        const free = t => !S.stille.some(([a, z]) => t >= a && t < z), hit = (t, l, a, d = 0) => { if (!GERADE.has(C.met)) { if (t >= s.l) return; l = Math.min(l, s.l - t); } if (free(s.t + t)) C.put(tr, s.t + dt + t, l, p, { ...e, off: off + d, a }); }, comp = C.grp[0] === 72;
        if (art === 'puls') for (let t = 0; t < s.l; t += 24) hit(t, 24, '.', t % (comp ? 72 : 48) ? -.3 : 0);
        else if (art === 'nach') { if (comp) for (let t = 0; t < s.l; t += 72) { hit(t + 24, 24, '.'); hit(t + 48, 24, '.', -.2); } else if (C.met === '3/4') for (let t = 48; t < s.l; t += 48) hit(t, 24, '.'); else for (let t = 0; t < s.l; t += 48) hit(t + 24, 24, '.'); }
        else if (art === 'hopp') { const b = Math.round(s.t / C.B); hit(48, 24, '.'); if (b % 2 || s.l > 144) hit(96, 24, '.', -.2); }
        else if (art === 'syn') { if (comp) for (let t = 0; t < s.l; t += 72) { hit(t + 24, 48, '-'); } else { C.put(tr, s.t + dt, 24, p, e); for (let t = 24; t < s.l - 24; t += 48) hit(t, 48, '-'); hit(s.l - 24, 24, ''); } }
        else if (art === 'schlag') { let a = 0; for (const g of C.grp) { if (a >= mod(s.t, C.B) && a < mod(s.t, C.B) + s.l) hit(a - mod(s.t, C.B), Math.min(48, g), '>'); a += g; } }
      }); flush();
    });
  }
  // Bass. art: lang, puls, schritt (geht zum nächsten Ton), tupf (kurz auf dem Schlag), wippe (Grundton und Quinte)
  function bass(C, S, trs, o = {}) {
    const { art = 'lang', off = 0, k, von = 0, bis = S.len, okt: ok = {} } = o, N = S.slots.length;
    trs.forEach(tr => { const e = { off, ...(k ? { k } : {}) }, [lo, hi] = LAGE[tr]; let run = null; const flush = () => { if (run) C.put(tr, run.t, run.l, run.p, e); run = null; }, fit = p => { p = okt(p, ok[tr] ?? (tr === 'kb' ? -1 : 0)); while (p[1] > hi) p = okt(p, -1); while (p[1] < lo) p = okt(p, 1); return p; };
      S.slots.forEach((s, i) => { if (s.t < von || s.t >= bis) return; const p = fit(s.b), nx = S.slots[i + 1], free = t => !S.stille.some(([a, z]) => t >= a && t < z);
        if (art === 'lang') { if (!free(s.t)) return flush(); if (run && run.p[1] === p[1] && run.l < C.B * 2) run.l += s.l; else { flush(); run = { t: s.t, l: s.l, p }; } }
        else if (art === 'puls') { for (let t = 0; t < s.l; t += 24) if (free(s.t + t)) C.put(tr, s.t + t, 24, p, { ...e, a: '.' }); }
        else if (art === 'tupf') { if (free(s.t)) C.put(tr, s.t, Math.min(s.l, C.grp[0] === 72 ? 48 : 48), p, { ...e, a: k === 'pz' ? '' : '.' }); if (C.met === '4/4' && s.l > 96 && free(s.t + 96)) C.put(tr, s.t + 96, 48, p, { ...e, a: '.' }); }
        else if (art === 'wippe') { const f = fit(nahe(s.ch, s.b[1] - 5, 36, s.b[1] - 1) || s.b); C.put(tr, s.t, 48, p, { ...e, a: '.' }); if (s.l > 96) C.put(tr, s.t + 96, 48, f, { ...e, a: '.' }); }
        else if (art === 'schritt') { const u = !GERADE.has(C.met) && s.l % 96 && s.l % 72 ? MET[C.met].grp.flatMap(g => g === 6 ? [48, 24] : [g * Z]) : s.l < (C.grp[0] === 72 ? 72 : 96) ? [s.l] : C.grp[0] === 72 ? [48, 24] : s.l > 144 ? [96, 48, 48] : s.l === 144 ? [48, 48, 48] : [48, 48], q = nx ? nx.b : s.b; let t = 0, cur = s.b; const rep = s.l / u.reduce((a, b) => a + b, 0); for (let r = 0; r < rep; r++) u.forEach(l => { let x = cur; if (t) { const d = q[1] - cur[1], last = t + l >= s.l; if (last && Math.abs(d) > 2) { const y = schritt(s.ch.l, q, d > 0 ? -1 : 1); x = Math.abs(y[1] - cur[1]) <= 9 ? y : nahe(s.ch, (cur[1] + q[1]) / 2, 36, 60); } else if (last && d === 0) x = nahe(s.ch, cur[1] + (cur[1] > 48 ? -4 : 4), 36, 60); else if (!last) x = nahe(s.ch, cur[1] + clamp(d, -4, 4), 36, 60); } if (free(s.t + t)) C.put(tr, s.t + t, l, fit(x), e); cur = x; t += l; }); }
      }); flush(); });
  }
  // Wellen: gebrochene Akkorde auf und ab in Sechzehnteln, Lage lo bis hi
  function wellen(C, S, tr, lo, hi, o = {}) {
    const { off = 0, w = 12, von = 0, bis = S.len, flach, hin = 1 } = o; let i = hin > 0 ? 0 : 99, dir = hin;
    S.slots.forEach(s => { if (s.t < von || s.t >= bis) return; const T = flach ? s.ch.t.slice(0, 3) : s.ch.t, P = alle({ t: T }, lo, hi).map(x => x.p); i = clamp(i, 0, P.length - 1); const n = Math.floor(Math.min(s.l, bis - s.t) / w), g = C.grp[0] === 72 ? 72 / w : 48 / w * 2;
      for (let j = 0; j < n; j++) { C.put(tr, s.t + j * w, w, P[i], { off: off + (dir > 0 ? .3 : -.2), a: j % g === 0 ? '(' : j % g === g - 1 || j === n - 1 ? ')' : '' }); if (P.length > 1) { if (i + dir < 0 || i + dir >= P.length) dir = -dir; i += dir; } } });
  }
  function harfe(C, S, o = {}) { // art: arp gebrochen in Achteln, akk Akkorde je Harmonie, tupf Bass und Nachschlag
    const { art = 'arp', off = 0, von = 0, bis = S.len, hoch = 0 } = o; let old = null;
    S.slots.forEach((s, i) => { if (s.t < von || s.t >= bis || S.stille.some(([a, z]) => a < s.t + s.l && z > s.t)) return; const b = nahe(s.ch.t.length ? { t: [s.ch.t[s.inv > 0 ? s.inv : 0]] } : s.ch, 38, 26, 50), P = alle({ t: s.ch.t.slice(0, 3) }, 55 + hoch, 84 + hoch).map(x => x.p);
      if (art === 'arp') { C.put('hl', s.t, s.l, [b, okt(b, 1)], { off }); const n = s.l / 24, neu = !old || old.r !== s.ch.r || s.t % C.B === 0, k0 = neu ? Math.max(0, P.findIndex(p => p[1] >= 58 + hoch)) : old.i, W = i => { const m = P.length - 1; i = mod(i, 2 * m); return P[i > m ? 2 * m - i : i]; }; for (let j = 1; j < n; j++) C.put('hr', s.t + j * 24, 24, W(k0 + j - 1), { off: off - .2, a: '' }); if (!neu) C.put('hr', s.t, 24, W(k0 - 1), { off: off - .2 }); old = { r: s.ch.r, i: k0 + n - 1 + (neu ? 1 : 1) }; }
      else if (art === 'akk') { if (old && old.r === s.ch.r && s.t % C.B) return; C.put('hl', s.t, Math.min(s.l, 96), [b, okt(b, 1)], { off, a: 'r' }); C.put('hr', s.t, Math.min(s.l, 96), P.slice(1, 5), { off, a: 'r' }); old = { r: s.ch.r, i: 0 }; }
      else { C.put('hl', s.t, 48, b, { off }); for (let t = C.grp[0] === 72 ? 48 : 48; t < s.l; t += C.grp[0] === 72 ? 72 : 48) C.put('hr', s.t + t, 24, P.slice(1, 4), { off: off - .3 }); } });
  }
  // Pauke: Grundton oder Quinte, wo sie zum Akkord passen
  function pauke(C, S, o = {}) { const { art = 'schlag', off = 0, von = 0, bis = S.len, R = C.R } = o, H = [0, 4, 3].map(d => ton(R, d)).filter(p => pc(p[1] - R.m) !== 6), low = p => { while (p[1] > 52) p = okt(p, -1); while (p[1] < 41) p = okt(p, 1); return p; }; S.slots.forEach((s, i) => { if (s.t < von || s.t >= bis || S.stille.some(([a, z]) => a <= s.t && z > s.t)) return; const p = H.find(q => inA(s.ch, q[1])); if (!p) return; const x = low(p); if (art === 'wirbel') C.put('pk', s.t, s.l, x, { off, a: 'z' }); else if (art === 'eins') { if (s.t % C.B === 0) C.put('pk', s.t, 24, x, { off }); } else { C.put('pk', s.t, 24, x, { off }); if (s.l > 96 || art === 'viel') C.put('pk', s.t + (C.grp[0] === 72 ? 48 : s.l - 24), 24, x, { off: off - .6 }); } }); }
  const TROMMEL = { tri: 81, trm: 80, kt: 38, gt: 36, be: 57, hb: 93, tt: 52, hz: 76, ht: 77, kg: 56, tam: 54, gli: 84 }; // Triangel, kleine und große Trommel, Becken, hängendes Becken, Tamtam, Holzblöcke, Kuhglocke, Tamburin, Glöckchenbaum
  const schlag = (C, was, t, l = 24, o = {}) => C.put(['kt', 'tri', 'trm', 'hz', 'ht', 'kg', 'tam', 'gli'].includes(was) ? 's1' : was === 'gt' ? 's3' : 's2', t, l, null, { d: TROMMEL[was], ...o });
  function marschtrommel(C, von = 0, bis = C.len, off = -1) { for (let b = Math.floor(von / C.B); b * C.B < bis; b++) { let a = b * C.B; C.grp.forEach((g, i) => { if (a < von || a >= bis) { a += g; return; } const last = i === C.grp.length - 1; if (g === 72) (last ? [[0, 24], [24, 12], [36, 12], [48, 24]] : [[0, 24], [48, 24]]).forEach(([t, l]) => schlag(C, 'kt', a + t, l, { off: off - (t ? .6 : 0) })); else (last || i % 2 ? [[0, 12], [12, 12], [24, 24]] : [[0, 24], [24, 12], [36, 12]]).forEach(([t, l]) => schlag(C, 'kt', a + t, l, { off: off - (t ? .6 : 0) })); a += g; }); } }
  // Wo auf der Insel geklatscht wird, klatscht hier das Tamburin (oder der Holzblock)
  const klatsch = (C, S, was = 'tam', off = 0) => S.mel.forEach(x => { if (x.f === 'x') schlag(C, was, x.t, 24, { off, a: '' }); });
  // Aufräumen: Auftakte schneiden dem Abschnitt davor das Ende ab, halbe Bögen verschwinden
  function putzen(M) {
    for (const [tr, a] of Object.entries(M.spuren)) { if (/^s\d/.test(tr)) { a.sort((x, y) => x.t - y.t); continue; } a.sort((x, y) => x.t - y.t || x.s - y.s); const o = [];
      for (const e of a) { while (o.length) { const p = o[o.length - 1]; if (p.t + p.l <= e.t) break; if (p.s < e.s || p.t < e.t) { p.l = e.t - p.t; if (p.l < Z) { o.pop(); continue; } } else { break; } break; } const p = o[o.length - 1]; if (p && p.t + p.l > e.t) { if (p.t === e.t && p.s === e.s) continue; } o.push(e); }
      let auf = null; for (const e of o) { if (e.a.includes(')')) { if (auf) auf = null; else e.a = e.a.replace(')', ''); } if (e.a.includes('(')) { if (auf) auf.a = auf.a.replace('(', ''); auf = e; } else if (auf && e !== auf && auf.ende) { /* */ } } if (auf) auf.a = auf.a.replace('(', ''); M.spuren[tr] = o; }
    for (const [tr, a] of Object.entries(M.spuren)) if (!a.length) delete M.spuren[tr]; return M;
  }
  // Echo: Wo die Melodie ruht, wiederholt ein anderes Instrument ihre letzten Töne
  function echo(C, S, trs, o = {}) { const { off = -1, leg = 'b' } = o; let n = 0; const m = S.mel.filter(x => x.p); m.forEach((x, i) => { if (x.l < 96 || i < 2 || x.t + 48 >= C.len) return; const src = m.slice(Math.max(0, i - 2), i + 1), free = x.l - 48, w = free >= 96 ? 24 : 16, s = S.at(x.t + 48), tr = trs[n++ % trs.length]; if (S.stille.some(([a, z]) => a < x.t + x.l && z > x.t)) return; const ns = src.map((y, j) => ({ t: x.t + 48 + j * 24, l: 24, p: y.p })).filter(y => y.t < x.t + x.l); if (ns.length && !inA(s.ch, ns[ns.length - 1].p[1])) ns[ns.length - 1].p = nahe(s.ch, ns[ns.length - 1].p[1]); linie(C, tr, ns, { off, leg, okt: 0 }); }); }


  return { LV, LAGE, GUT, STREICH, TROMMEL, satz, teil, halt, lage, linie, inTerzen, flaeche, bass, wellen, harfe, pauke, schlag, marschtrommel, klatsch, putzen, echo };
})();
if (typeof module !== 'undefined') module.exports = Sinfonie;
