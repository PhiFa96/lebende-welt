// Das Orchester der Insel-Sinfonie: spielt die Noten mit aufgenommenen Instrumenten (Ordner klang/, Herkunft in klang/LIZENZ.txt).
// Zeitplan und Vortrag sind reine Rechnung, gespielt wird in jedem AudioContext, auch offline zum Messen.
const Orchester = (() => {
  // Spur → [Klang, Pegel in dB, Platz links–rechts, Tiefe im Saal 0 vorn … 1 hinten, Art]. Aufstellung: Geigen links, Bratschen und Celli rechts, Bläser in der Mitte, Chor hinten
  const PLATZ = {
    vl1: ['vl', 0, -.62, .12, 's'], vl2: ['vl', -1.5, -.3, .2, 's'], va: ['va', -.5, .28, .22, 's'], vc: ['vc', .5, .55, .16, 's'], kb: ['kb', 1.5, .78, .28, 's'], vs: ['vs', 1, -.4, .06, 's'], cs: ['cs', 1.5, .4, .06, 's'],
    pc: ['pc', -6, .02, .42, 'h'], fl1: ['fl', -2, -.14, .4, 'h'], fl2: ['fl', -3.5, -.2, .42, 'h'], ob1: ['ob', -3, .1, .4, 'h'], ob2: ['ob', -4.5, .17, .42, 'h'], eh: ['eh', -2, .24, .42, 'h'], kl1: ['kl', -2, -.1, .48, 'h'], kl2: ['kl', -3.5, -.17, .5, 'h'], fg1: ['fg', -1.5, .12, .48, 'h'], fg2: ['fg', -2.5, .2, .5, 'h'],
    hn1: ['hn', -1, -.36, .66, 'b'], hn2: ['hn', -2, -.42, .68, 'b'], hn3: ['hn', -1, -.48, .66, 'b'], hn4: ['hn', -2, -.54, .68, 'b'], tp1: ['tp', -2, .3, .62, 'b'], tp2: ['tp', -3.5, .36, .62, 'b'], ps1: ['ps', -2, .44, .66, 'b'], ps2: ['ps', -3, .5, .66, 'b'], ps3: ['ps', -1.5, .56, .66, 'b'], tb: ['tb', 0, .62, .64, 'b'],
    pk: ['pk', 1, -.04, .7, 'd'], s1: ['sz', 0, -.24, .7, 'd'], s2: ['sz', 0, .12, .74, 'd'], s3: ['sz', 0, .02, .78, 'd'], gl: ['gl', -12, -.3, .6, 'd'], rg: ['rg', -5, .26, .74, 'd'], ce: ['ce', -7, -.52, .4, 'd'], hr: ['hf', -3, -.66, .3, 'd'], hl: ['hf', -2, -.66, .3, 'd'],
    so: ['ch', 4, -.46, .66, 'c'], al: ['ch', 3, -.14, .68, 'c'], te: ['ch', 3.5, .18, .68, 'c'], ba: ['ch', 4, .48, .66, 'c']
  };
  // Schlagzeug: Nummer → [Platz in der Karte leise, laut, Pegel dB, Tempo der Aufnahme, Ausklang in s]
  const SCHLAG = { 38: [0, 1, -9, 1, .5], 36: [2, 3, 1, .82, 1.6], 57: [4, 4, -7, 1, 3], 81: [6, 6, -15, 1, 1.6], 80: [7, 7, -13, 1, .4], 76: [8, 8, -11, 1, .4], 77: [9, 9, -10, 1, .4], 56: [10, 10, -13, .92, .5], 54: [11, 11, -12, 1, .5], 84: [12, 12, -14, 1, 2.5], 93: [14, 14, -9, 1, 3], 52: [4, 4, -4, .36, 7] };
  const STUFE = 3.2, HUB = .34; // dB je Dynamikstufe; so viel hebt die Regie leise Stellen an, damit man sie auch am Telefon hört
  const TIEF = new Set(['kb', 'tb', 'fg', 'vc', 'cs', 'pk', 'ps', 'hn']), db = x => 10 ** (x / 20), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hz = m => 440 * 2 ** ((m - 69) / 12);
  const VOKAL = { a: [700, 0, 1150, 0, 2700, 0], e: [450, 6, 1950, 11, 1100, -9], i: [300, 7, 2250, 12, 900, -15], o: [430, 7, 820, 5, 2700, -13], u: [330, 9, 1300, -13, 2700, -18] }; // Formanten gegenüber dem gesungenen A: [Hz, dB] dreimal
  const vokal = s => { const m = String(s).toLowerCase().match(/[aeiouäöüy]+/); if (!m) return 'a'; const x = m[0]; return /^(ie|i|y|ü)/.test(x) ? 'i' : /^(e|ä|ö)/.test(x) ? (x.startsWith('ei') || x.startsWith('eu') || x.startsWith('äu') ? (x.startsWith('ei') ? 'a' : 'o') : 'e') : x[0]; };

  // ---------- Zeitplan ----------
  // Aus Tempoangaben, Übergängen und Pausen wird eine Tabelle: Sekunde je Sechzehntel. Eine Pause hängt am Ende ihres Takts: Der letzte Ton darf ein Drittel davon nachklingen, dann ist es still
  function zeitplan(M) {
    if (M.plan) return M.plan; const T = M.tempo.slice().sort((a, b) => a.t - b.t), n = Math.round(M.t / 12), auf = new Float64Array(n + 1), pause = new Map(); let s = 0, q = 90, i = 0, r = null;
    for (const x of T) if (x.halt) { const t = x.t + 48; pause.set(t, (pause.get(t) || 0) + x.halt); }
    for (let k = 0; k <= n; k++) { const t = k * 12; if (pause.has(t) && t < M.t) s += pause.get(t); auf[k] = s; for (; i < T.length && T[i].t <= t; i++) { const x = T[i]; if (x.halt) continue; if (x.t2) r = { a: x.t, z: x.t2, f: x.f, q }; else if (x.q) { q = x.q; r = null; } } const f = r && t < r.z ? r.q * (1 + (r.f - 1) * (t - r.a) / (r.z - r.a)) : q; s += 60 / f * .25; }
    const len = auf[n], roh = t => { const k = clamp(t / 12, 0, n), a = Math.floor(k); return a >= n ? auf[n] : auf[a] + (auf[a + 1] - (pause.get((a + 1) * 12) && (a + 1) * 12 < M.t ? pause.get((a + 1) * 12) : 0) - auf[a]) * (k - a); };
    const ab = roh, bis = t => { const p = pause.get(t); return p ? (t < M.t ? roh(t) - p : roh(t)) + p * .34 : roh(t); };
    const tick = sec => { let a = 0, z = n; while (a < z) { const m = (a + z + 1) >> 1; if (auf[m] <= sec) a = m; else z = m - 1; } if (a >= n) return M.t; const p = (a + 1) * 12 < M.t && pause.get((a + 1) * 12) || 0, d = auf[a + 1] - p - auf[a]; return a * 12 + 12 * clamp((sec - auf[a]) / d, 0, 1); };
    return M.plan = { len: len + (pause.get(M.t) || 0) + 2.6, musik: len, ab, bis, tick };
  }
  // ---------- Vortrag ----------
  // Alle Töne eines Satzes in Sekunden, mit dem, was zwischen den Noten steht: Bindung, Betonung, Atem
  function vortrag(M) {
    if (M.vortrag) return M.vortrag; const P = zeitplan(M), out = [];
    for (const [tr, a0] of Object.entries(M.spuren)) {
      const pl = PLATZ[tr]; if (!pl) continue; const a = a0.slice().sort((x, y) => x.t - y.t); let auf = false;
      a.forEach((e, i) => { const A = e.a || '', vor = a[i - 1], nach = a[i + 1], naht = vor && vor.t + vor.l >= e.t - 1, bind = auf && naht; if (A.includes('(')) auf = true; else if (A.includes(')')) auf = false;
        const t0 = P.ab(e.t), t1 = Math.max(t0 + .05, P.bis(e.t + e.l)), folgt = auf && nach && nach.t <= e.t + e.l + 1, d = t1 - t0, wdh = nach && nach.t <= e.t + e.l + 1 && nach.p.length && e.p.length && nach.p[0][1] === e.p[0][1];
        const l = folgt ? d + .03 : A.includes('.') ? Math.max(.07, d * .55) : A.includes('-') ? d * .97 : wdh ? d * .86 : pl[4] === 's' || pl[4] === 'c' ? d - Math.min(.05, d * .08) : d - Math.min(.07, d * .12);
        out.push({ tr, t: t0, d: Math.max(.05, l), p: e.p, dn: e.d, v: e.v + (e.t % 48 ? 0 : .12), v2: (e.v2 ?? e.v), a: A, k: e.k, bind, ly: e.ly, ziel: A.includes('g') && nach && nach.p.length ? nach.p[0] : null }); }); }
    out.sort((x, y) => x.t - y.t); regie(out, P.len); return M.vortrag = out;
  }

  // Wie die Regie im Tonstudio: Aus allen Tönen wird vorausberechnet, wie laut das Orchester gerade ist. Leise Stellen werden sanft gehoben, laute bleiben, wie sie sind
  function regie(V, len) {
    const h = .25, n = Math.ceil(len / h) + 2, E = new Float64Array(n), pegel = (e, v) => (e.dn ? SCHLAG[e.dn][2] - 6 : PLATZ[e.tr][1]) + (v - 8) * STUFE; for (const e of V) { const a = Math.floor(e.t / h), z = Math.min(n - 1, Math.floor((e.t + Math.min(e.d, e.dn ? .5 : 99)) / h)), m = Math.max(1, e.p.length); for (let i = a; i <= z; i++) E[i] += m * 10 ** (pegel(e, e.v + (e.v2 - e.v) * (i - a) / Math.max(1, z - a)) / 10); }
    const L = Array.from(E, x => 10 * Math.log10(x + 1e-3)), w = 10, G = L.map((_, i) => { let s = 0, g = 0; for (let j = -w; j <= w; j++) { const k = L[clamp(i + j, 0, n - 1)], q = (w + 1 - Math.abs(j)) * 10 ** (k / 30); s += k * q; g += q; } return clamp((13 - s / g) * HUB, 0, 13); }), an = t => G[clamp(Math.round(t / h), 0, n - 1)];
    for (const e of V) { e.g = an(e.t); e.g2 = an(e.t + e.d); }
  }

  // ---------- Aufnahmen ----------
  // Dekodiert die Klangdateien. Am Anfang jeder Datei steht ein Knack bei genau 0,05 s: So lässt sich der Vorlauf ausgleichen, den jeder MP3-Decoder anders einfügt
  async function lade(ctx, hol, melde = () => { }, bank = {}) {
    const zuerst = ['ob', 'vl', 'va', 'vc', 'kb', 'fl', 'kl', 'fg', 'hn', 'sz'], karte = JSON.parse(new TextDecoder().decode(await hol('karte.json'))), namen = Object.keys(karte).sort((a, b) => (zuerst.indexOf(a) + 99) % 99 - (zuerst.indexOf(b) + 99) % 99); let fertig = 0; const OC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
    const deco = async (ab, rate) => { const los = c => new Promise((ja, nein) => { const p = c.decodeAudioData(ab.slice(0), ja, nein); if (p && p.catch) p.catch(nein); }); if (OC) try { return await los(new OC(1, 1, rate)); } catch { /* ältere Browser können nur ihre eigene Abtastrate */ } return los(ctx); };
    const eins = async n => { const b = await deco(await hol(n + '.mp3'), TIEF.has(n) ? 24000 : 32000), d = b.getChannelData(0), m = Math.floor(.13 * b.sampleRate); let bi = 0; for (let i = 1; i < m; i++) if (Math.abs(d[i]) > Math.abs(d[bi])) bi = i; const v = bi / b.sampleRate - .05; bank[n] = { b, z: karte[n].map(x => x.length > 3 ? { m: x[0], pos: x[1] + v, att: x[2], a: x[3], e: x[4], c: x[5] || 0 } : { m: x[0], pos: x[1] + v, d: x[2], c: 0 }) }; melde(++fertig / namen.length, n); };
    const rest = namen.slice(), arbeiter = async () => { while (rest.length) await eins(rest.shift()); }; await Promise.all([arbeiter(), arbeiter(), arbeiter()]); return bank;
  }

  // ---------- Saal ----------
  function saal(ctx, bank, ziel) {
    const sr = ctx.sampleRate, gain = (g, to) => { const n = ctx.createGain(); n.gain.value = g; if (to) n.connect(to); return n; }, filt = (type, f, q, g, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; if (to) n.connect(to); return n; };
    const aus = gain(1, ziel), lim = ctx.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .004; lim.release.value = .25; lim.connect(aus); const summe = gain(.5, lim);
    // Nachhall eines mittelgroßen Saals: erste Rückwürfe, dann dichtes Rauschen, dessen Höhen schneller verschwinden
    const hall = ctx.createConvolver(), n = Math.floor(2.6 * sr), ir = ctx.createBuffer(2, n, sr); let keim = 7; const zuf = () => { keim = (keim * 16807) % 2147483647; return keim / 1073741824 - 1; };
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0, z = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = .62 * Math.exp(-1.5 * t) + .05; y += k * (zuf() - y); z += .012 * (y - z); d[i] = (y - z) * Math.exp(-2.55 * t) * Math.min(1, Math.max(0, (t - .016) * 45)); } for (const [t, g] of [[.013, .5], [.021, .42], [.034, .36], [.047, .3], [.063, .24]]) { const p = Math.floor((t + (c ? .0041 : 0)) * sr); for (let i = 0; i < 90; i++) d[p + i] += zuf() * g * (1 - i / 90) * .8; } }
    hall.buffer = ir; const nass = gain(.95, summe); hall.connect(nass); const spuren = {}, laufend = new Set(); let chorBus = null, letzteSilbe = -1;
    function spur(tr) {
      if (spuren[tr]) return spuren[tr]; const [, , pan, tief, art] = PLATZ[tr]; let ein, erst; const hoer = gain(db(-3.2 * tief)), send = gain(.1 + .3 * tief, hall); let p = hoer; if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(hoer); } hoer.connect(summe); hoer.connect(send);
      if (art === 'c') { if (!chorBus) { const h = gain(1, summe), s = gain(.34, hall), f3 = filt('peaking', 2700, 1.1, 0), f2 = filt('peaking', 1150, 2.2, 0, f3), f1 = filt('peaking', 700, 2, 0, f2); f3.connect(h); f3.connect(s); chorBus = { f1, f2, f3, ein: f1 }; } hoer.disconnect(); hoer.connect(chorBus.ein); }
      const lp = filt('lowpass', 6000, .3, 0, p); ein = lp; if (art === 'b') { erst = filt('lowshelf', 900, .7, 0, lp); ein = erst; } return spuren[tr] = { ein, lp, shelf: erst, art };
    }
    const wahl = (K, m) => { let b = K.z[0]; for (const z of K.z) if (Math.abs(z.m - m) < Math.abs(b.m - m)) b = z; return b; }, heller = v => 520 * 2 ** (v * .62);
    // Ein Ton aus der Bank. o: { von: Sekunden, die schon vergangen sind }
    function klang(K, z, to, t, d, rate, g, o = {}) {
      const s = ctx.createBufferSource(), e = gain(0, to), { atk = .006, rel = .12, g2 = g, skip = 0, acc = 0, frei } = o; s.buffer = K.b; s.playbackRate.value = rate; if (z.e) { s.loop = true; s.loopStart = z.pos + z.a; s.loopEnd = z.pos + z.e; }
      const x = e.gain; x.setValueAtTime(0, t); x.linearRampToValueAtTime(g * (1 + acc), t + atk); if (acc) x.linearRampToValueAtTime(g, t + atk + Math.min(.22, d * .5)); if (Math.abs(g2 - g) > g * .06 && d > .35) x.linearRampToValueAtTime(g2, t + Math.max(atk + .24, d)); else x.setValueAtTime(g, t + Math.max(atk + (acc ? Math.min(.22, d * .5) : 0), d)); x.setTargetAtTime(0, t + Math.max(atk, d), rel / 3);
      const ende = z.e ? t + d + rel * 2.4 : t + Math.min(d + rel * 2.4, (z.d - skip) / rate); s.connect(e); s.start(t, z.pos + skip); s.stop(Math.max(t + .02, ende)); if (!frei) { laufend.add(s); s.onended = () => { laufend.delete(s); s.disconnect(); e.disconnect(); }; } return s;
    }
    const rnd = () => Math.random() - .5;
    function spiel(e, t, von = 0) { // von: der Ton hat schon vor so vielen Sekunden begonnen (Einstieg mitten im Stück)
      const pl = PLATZ[e.tr], S = spur(e.tr), art = pl[4], A = e.a; let d = e.d - von, v = e.v, v2 = e.v2; if (von) v = v + (v2 - v) * von / e.d; if (d < .05) return; const G = (x, h = e.g || 0) => db(pl[1] + (x - 8) * STUFE + h);
      if (von && art === 'd') return; // Angeschlagenes lässt sich nicht mitten im Klang beginnen
      if (e.ly && chorBus && e.t !== letzteSilbe) { letzteSilbe = e.t; const y = VOKAL[vokal((Array.isArray(e.ly) ? e.ly[0] : e.ly).s)] || VOKAL.a, { f1, f2, f3 } = chorBus; [f1, f2, f3].forEach((f, i) => { f.frequency.setTargetAtTime(y[i * 2], t, .035); f.gain.setTargetAtTime(y[i * 2 + 1], t, .035); }); }
      if (pl[0] === 'sz') { const [a, b, lv, rate, aus] = SCHLAG[e.dn] || SCHLAG[38], K = bank.sz, z = K.z[v < 5 ? a : b]; S.lp.frequency.setTargetAtTime(Math.min(17000, heller(v + 2.4)), t, .01); const g = db(lv + (v - 8) * STUFE + (e.g || 0));
        if (e.dn === 93) { for (let x = 0; x < d; x += 1.1) klang(K, z, S.ein, t + x, Math.min(1.5, d - x + .1), 1, g * db((v2 - v) * STUFE * x / d) * (.35 + .65 * (x + .8) / (d + .8)), { atk: x ? .35 : .12, rel: x + 1.1 >= d ? 1.4 : .5 }); return; }
        if (A.includes('z')) { let x = 0, i = 0; while (x < d) { klang(K, K.z[a], S.ein, t + x, .06, rate * (1 + rnd() * .02), g * .5 * (1 + rnd() * .3) * db((v2 - v) * STUFE * x / d) * (i % 2 ? .85 : 1), { rel: .12 }); x += .062 + rnd() * .006; i++; } return; }
        const kurz = A.includes('^') || A.includes('.') && e.dn === 57; klang(K, z, S.ein, t, kurz ? .3 : Math.max(aus, d), rate * (1 + rnd() * .006), g * (A.includes('>') ? 1.25 : 1), { atk: e.dn === 52 ? .05 : .001, rel: kurz ? .2 : .8 }); return; }
      let name = pl[0]; if (art === 's') { if (e.k === 'pz') name = 'pz'; else if (A.includes('z') || e.k === 'tr') name = 'tr'; } const K = bank[name], dick = name === 'pz' ? 2 : name === 'tr' ? -1 : 0, sord = e.k === 'so', leise = e.p.length > 1 ? -1.2 * (e.p.length - 1) : 0;
      const tief = e.p.length ? hz(Math.max(...e.p.map(p => p[1]))) : 440; S.lp.frequency.setTargetAtTime(clamp(heller(v) * (sord && art === 's' ? .42 : 1), tief * 2.6, 17000), t, .025); if (S.shelf) S.shelf.gain.setTargetAtTime(sord ? -13 : 0, t, .02);
      e.p.slice().sort((a, b) => a[1] - b[1]).forEach((p, j) => {
        const m = p[1] + (p[2] || 0) / 100, z = wahl(K, m), rate = 2 ** ((m - z.m - z.c / 100) / 12), g = G(v) * db(dick + leise + (sord ? -2.5 : 0)), g2 = G(v2, e.g2 || 0) * db(dick + leise + (sord ? -2.5 : 0)), x0 = t + (A.includes('r') ? j * .038 : 0) + (von ? 0 : Math.abs(rnd()) * .012);
        if (!z.e) { // angeschlagen oder gezupft
          if (A.includes('z')) { let x = 0, i = 0; while (x < d) { klang(K, z, S.ein, x0 + x, .12, rate, g * .55 * (1 + rnd() * .18) * db((v2 - v) * STUFE * x / d) * (i % 2 ? .88 : 1), { rel: .28, atk: .003 }); x += .073 + rnd() * .008; i++; } return; }
          const lang = art === 'd' ? (pl[0] === 'hf' ? Math.max(d, 1.3) : pl[0] === 'pk' ? d + .7 : pl[0] === 'rg' || pl[0] === 'gl' || pl[0] === 'ce' ? 9 : d) : 1.2; klang(K, z, S.ein, x0, A.includes('^') && pl[0] === 'pk' ? .5 : lang, rate, g, { atk: .001, rel: .3 }); return; }
        const kurz = clamp(1 - d / .95, 0, .88), skip = e.bind || von ? z.att * .8 : z.att * kurz, frueh = e.bind || von ? 0 : (z.att - skip) * .3 / rate, rel = art === 's' ? .15 : art === 'c' ? .2 : art === 'b' ? .13 : .09, acc = A.includes('^') ? .45 : A.includes('>') ? .28 : 0;
        const s = klang(K, z, S.ein, Math.max(ctx.currentTime || 0, x0 - frueh), d + frueh, rate, g, { atk: e.bind ? .055 : von ? .06 : skip > .02 ? .022 : .006, rel, g2, skip, acc });
        if (name !== 'tr' && A.includes('z')) { const w = s; let x = 0, i = 0; const lf = ctx.createOscillator(), lg = gain(180); lf.frequency.value = 11; lf.type = 'triangle'; lf.connect(lg); lg.connect(w.detune); lf.start(t); lf.stop(t + d + .1); } // Meckern: ein viel zu großes Vibrato
        if (e.ziel) { const r2 = 2 ** ((e.ziel[1] + (e.ziel[2] || 0) / 100 - z.m - z.c / 100) / 12), h = t + d * (d > .6 ? .45 : .2); s.playbackRate.setValueAtTime(rate, h); s.playbackRate.exponentialRampToValueAtTime(r2, t + d); }
      });
    }
    function still(fade = .06) { const t = ctx.currentTime; summe.gain.cancelScheduledValues(t); summe.gain.setTargetAtTime(0, t, fade / 3); for (const s of laufend) { try { s.stop(t + fade + .02); } catch { /* schon vorbei */ } } letzteSilbe = -1; }
    const auf = (t = ctx.currentTime) => { summe.gain.cancelScheduledValues(t); summe.gain.setTargetAtTime(.5, t, .01); };
    const roh = (b, g) => { const s = ctx.createBufferSource(), e = gain(g, summe); e.connect(gain(.5, hall)); s.buffer = b; s.connect(e); laufend.add(s); s.onended = () => { laufend.delete(s); s.disconnect(); e.disconnect(); }; s.start(); };
    return { spiel, still, auf, roh, laut: x => aus.gain.setTargetAtTime(x, ctx.currentTime, .05), aus, get stimmen() { return laufend.size; } };
  }

  // ---------- Dirigent ----------
  // Plant ein Stück im Voraus ein, merkt sich die Stelle und sagt jederzeit, wo die Musik gerade ist
  function buehne(ctx, bank) {
    const H = saal(ctx, bank, ctx.destination); let M = null, V = [], i = 0, t0 = 0, an = false, stelle = 0, uhr = 0, fertig = null; const P = () => zeitplan(M), jetzt = () => an ? Math.max(0, ctx.currentTime - t0 - Math.min(.3, ctx.outputLatency || ctx.baseLatency || 0)) : stelle;
    function pumpe() { if (!an) return; const w = typeof document !== 'undefined' && document.hidden ? 3.2 : 1.1, bis = ctx.currentTime - t0 + w; while (i < V.length && V[i].t < bis) { const e = V[i++]; if (e.t + t0 >= ctx.currentTime - .04) H.spiel(e, Math.max(ctx.currentTime + .001, e.t + t0)); } if (ctx.currentTime - t0 > P().len) { const f = fertig; stop(); if (f) f(); } }
    function stop() { if (an) H.still(.12); an = false; clearInterval(uhr); }
    // Vor dem Konzert: Die Oboe gibt das A, alle suchen es. Wer noch nicht geladen ist, kommt eben zu spät
    function einstimmen(stelle = []) {
      const t = ctx.currentTime + .15, L = (m, c = 0) => [0, m, c], N = (tr, x, d, p, v, o = {}) => { if (bank[PLATZ[tr][0]]) H.spiel({ tr, t: x, d, p: p.map(q => Array.isArray(q) ? q : L(q)), v, v2: v - .6, a: '', g: 6, g2: 6, ...o }, t + x); }; H.auf(t - .1);
      N('ob1', 0, 4.4, [69], 4.6); N('vl1', 1.7, .8, [L(69, -22)], 3); N('vl1', 2.5, 2.4, [69], 4, { bind: true }); N('vl2', 2.1, .9, [L(69, 16)], 3); N('vl2', 3, 2, [69], 3.6, { bind: true }); N('va', 2.2, 2.6, [57], 3.6); N('vc', 2.4, .7, [L(57, -18)], 3.4); N('vc', 3.1, 1.8, [57], 4, { bind: true }); N('kb', 2.9, 2, [45], 3.6);
      N('vl1', 5, 1.5, [69, 76], 4); N('vl2', 5.3, 1.4, [62, 69], 3.8); N('va', 5.1, 1.3, [62, 69], 3.8); N('vc', 5.4, 1.3, [50, 57], 4); N('vl2', 6.8, 1.3, [55, 62], 3.4); N('va', 6.5, 1.4, [55, 62], 3.4); N('vc', 6.8, 1.2, [43, 50], 3.6); N('va', 8, .9, [48, 55], 3); N('vc', 8.1, 1.1, [36, 43], 3.4); N('kb', 5.8, 1.2, [50], 3.4); N('kb', 7.1, 1.4, [38], 3.2); N('kl1', 4.4, 1.6, [69], 3.4); N('fg1', 4.8, 1.5, [57], 3.2); N('hn1', 5.6, 1.4, [57], 3); N('hn3', 6.2, 1.6, [64], 2.8); N('fl1', 4.7, 1.1, [69], 3.4);
      let x = 6.4; for (const [m, d] of stelle) { if (m) N('fl1', x, d, [m], 3.2, { a: '.' }); x += d; } // Eine Flöte übt noch schnell ihre Stelle
      if (bank.sz) H.spiel({ tr: 's1', t: 0, d: .4, p: [], dn: 56, v: 3, v2: 3, a: '', g: 4 }, t + 10.1); // und jemand stößt an die Kuhglocke
      return 10.8;
    }
    // Beifall: viele einzelne Hände, jede mit eigenem Klang und eigenem Tempo. Für eine einzige Person klingt es so einsam, wie es ist
    function klatschen(leute = 60, sec = 7) {
      const sr = ctx.sampleRate, b = ctx.createBuffer(2, Math.ceil((sec + .3) * sr), sr), n = Math.min(120, leute), R = Math.random;
      for (let q = 0; q < n; q++) { const f = 900 + R() * 1100, w = 2 * Math.PI * f / sr, r = Math.exp(-Math.PI * (500 + R() * 500) / sr), c = 2 * r * Math.cos(w), pan = R(), g = n === 1 ? 1 : (.35 + R() * .65), T = n === 1 ? .52 : .2 + R() * .12; let t = n === 1 ? .1 : R() * .9, ende = n === 1 ? sec : sec * (.62 + R() * .38);
        for (let k = 0; t < ende; k++, t += T * (n === 1 ? 1 + k * .22 : .9 + R() * .2)) { const a = Math.floor(t * sr), len = Math.floor(.05 * sr), v = g * (.7 + R() * .3) * (n === 1 ? 1 - k * .16 : Math.min(1, (sec - t) / 2.2)); if (v <= 0) break; let y1 = 0, y2 = 0; for (let i = 0; i < len; i++) { const x = (R() * 2 - 1) * Math.exp(-i / (sr * .0045)), y = x + c * y1 - r * r * y2; y2 = y1; y1 = y; const s = y * v; b.getChannelData(0)[a + i] += s * (1 - pan * .7); b.getChannelData(1)[a + i] += s * (.3 + pan * .7); } } }
      let mx = 0; for (let c = 0; c < 2; c++) for (const x of b.getChannelData(c)) mx = Math.max(mx, Math.abs(x)); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] /= mx; } H.auf(); H.roh(b, n === 1 ? .16 : .3 + .25 * n / 120);
    }
    return {
      einstimmen, klatschen,
      spiel(m, ab = 0, ende) { stop(); M = m; V = vortrag(M); fertig = ende; const los = ctx.currentTime + .16; t0 = los - ab; an = true; H.auf(los - .03); i = V.findIndex(e => e.t >= ab - .002); if (i < 0) i = V.length; for (let j = 0; j < i; j++) { const e = V[j], weg = ab - e.t; if (e.d - weg > .25) H.spiel(e, los, weg); } pumpe(); uhr = setInterval(pumpe, 120); },
      pause() { stelle = jetzt(); stop(); return stelle; }, stop, jetzt, laut: H.laut, get an() { return an; }, get satz() { return M; }, get stimmen() { return H.stimmen; }, geh(s) { stelle = s; }
    };
  }
  return { PLATZ, SCHLAG, zeitplan, vortrag, lade, saal, buehne, vokal };
})();
if (typeof module !== 'undefined') module.exports = Orchester;
