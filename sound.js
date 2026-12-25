// Klang der Insel. Jeder Ton wird im Browser erzeugt, es gibt keine Aufnahmen.
// orchestra(ctx) funktioniert auch mit einem OfflineAudioContext, createSound() ist der Dirigent dazu.
const orchestra = ctx => {
  const sr = ctx.sampleRate, hz = m => 440 * 2 ** ((m - 69) / 12), rand = (a, b) => a + Math.random() * (b - a);
  const gain = (g, to) => { const n = ctx.createGain(); n.gain.value = g; if (to) n.connect(to); return n; };
  const filt = (type, f, q, to, g = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; if (to) n.connect(to); return n; };
  const buffer = (sec, ch, fill) => { const n = Math.max(1, Math.floor(sec * sr)), b = ctx.createBuffer(ch, n, sr); for (let c = 0; c < ch; c++) fill(b.getChannelData(c), n, c); return b; };

  // ---------- Räume ----------
  const master = gain(.9), comp = ctx.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 18; comp.ratio.value = 3.5; comp.attack.value = .006; comp.release.value = .22; master.connect(comp); const soft = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.6, a = Math.abs(x); curve[i] = a < .7 ? x : Math.sign(x) * (.7 + .28 * Math.tanh((a - .7) / .28)); } soft.curve = curve; const trim = gain(.625, soft); comp.connect(trim); soft.connect(ctx.destination); // ab 0,7 weich begrenzt, nie über 0,98
  const room = (sec, fall, dark, taps) => { // Nachhall: Rauschen, das leiser und dunkler wird, dazu einzelne Echos
    const c = ctx.createConvolver(); c.buffer = buffer(sec, 2, (d, n, ch) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = Math.exp(-dark * t) * .85 + .04; y += k * (Math.random() * 2 - 1 - y); d[i] = y * Math.exp(-fall * t) * Math.min(1, t * 90); } for (const [t, g] of taps) { const p = Math.floor((t + ch * .011) * sr); for (let i = 0; i < 260 && p + i < n; i++) d[p + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / 60); } }); c.connect(master); return c;
  };
  const hall = room(1.5, 4.2, 2.2, [[.021, .5], [.037, .4], [.058, .3]]), cave = room(4.6, 1.35, 1.1, [[.09, .5], [.23, .42], [.41, .3], [.66, .2]]);
  const noise = buffer(2.5, 2, (d, n) => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; });
  const surf = buffer(7, 2, (d, n) => { let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = .997 * a + .03 * w; b = .963 * b + .08 * w; c = .57 * c + .3 * w; d[i] = (a + b + c) * .55; } for (let i = 0; i < 9000; i++) { const u = i / 9000; d[i] = d[i] * u + d[n - 9000 + i] * (1 - u); } });

  // ---------- Bausteine ----------
  const waves = new Map(), wave = (key, amp) => { if (!waves.has(key)) { const im = new Float32Array(amp.length + 1); amp.forEach((a, i) => { im[i + 1] = a; }); waves.set(key, ctx.createPeriodicWave(new Float32Array(im.length), im, { disableNormalization: true })); } return waves.get(key); };
  const env = (t, a, d, r, v, to, sus = 1) => { const g = gain(0, to), e = Math.max(t + a, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (sus !== 1) g.gain.linearRampToValueAtTime(v * sus, e); else g.gain.setValueAtTime(v, e); g.gain.exponentialRampToValueAtTime(v * .001, e + r); g.gain.linearRampToValueAtTime(0, e + r + .01); return g; };
  const osc = (t, end, f, w, to, cents = 0) => { const o = ctx.createOscillator(); if (typeof w === 'string') o.type = w; else o.setPeriodicWave(w); o.frequency.setValueAtTime(f, t); o.detune.value = cents; o.connect(to); o.start(t); o.stop(end); return o; };
  const vib = (o, t, end, rate, cents, wait) => { const l = ctx.createOscillator(), g = gain(0); l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + wait); g.gain.linearRampToValueAtTime(cents, t + wait + .25); l.connect(g); g.connect(o.detune); l.start(t); l.stop(end); };
  const hiss = (t, d, type, f, q, v, to, a = .002) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const g = gain(0, to), b = filt(type, f, q, g); s.connect(b); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(v * .001, t + d); s.start(t, Math.random() * 2); s.stop(t + d + .02); return b; };
  const last = new Map(), slide = (key, o, t, f, sec) => { const p = last.get(key); if (p && t - p.e < .16 && t >= p.t) { o.frequency.setValueAtTime(p.f, t); o.frequency.exponentialRampToValueAtTime(f, t + sec); } }, keep = (key, t, e, f) => last.set(key, { t, e, f });

  const REED = [1, .72, .6, .5, .38, .3, .25, .2, .16, .13, .1, .08, .06, .05, .04, .03], WHEEL = [.8, .7, 1, .72, .85, .55, .6, .42, .44, .3, .3, .22, .2, .15, .12, .1, .08, .06], ORGAN = [1, .5, .34, .42, .18, .2, .1, .09, .05, .04], BRASS = [.9, 1, .75, .52, .34, .2, .12, .07, .04, .02];
  // Stimmen: Obertöne nach den Formanten eines Vokals gewichtet, die Vokale stammen aus der gesungenen Strophe
  const VOWEL = { a: [[760, 1], [1250, .6], [2700, .22]], e: [[430, 1], [1950, .35], [2600, .22]], i: [[290, 1], [2200, .24], [2900, .2]], o: [[450, 1], [830, .55], [2600, .12]], u: [[330, 1], [720, .32], [2400, .06]], m: [[240, 1], [900, .1], [2200, .03]] };
  const sung = (f, y) => { const n = Math.min(40, Math.floor(5200 / f)), a = []; let s = 0; for (let h = 1; h <= n; h++) { let g = .035; for (const [c, w] of VOWEL[y]) g += w / (1 + ((h * f - c) / (60 + c * .075)) ** 2); g /= h ** .55; a.push(g); s += g * g; } return a.map(x => x / Math.sqrt(s)); };
  const strings = new Map();
  function string(m) { // gezupfte Saite nach Karplus und Strong
    const key = Math.round(m * 50); if (strings.has(key)) return strings.get(key); const f = hz(m), D = sr / f - .5, I = Math.floor(D), C = (1 - (D - I)) / (1 + (D - I)), T = 2.6 * (220 / f) ** .45, rho = .001 ** (1 / (f * T));
    const b = buffer(Math.min(2.4, T * .9), 1, (d, n) => { const line = new Float32Array(I); let lp = 0; for (let i = 0; i < I; i++) { lp += .42 * (Math.random() * 2 - 1 - lp); line[i] = lp; } const pick = Math.floor(I * .19), ex = line.slice(); for (let i = 0; i < I; i++) line[i] = ex[i] - ex[(i + pick) % I] * .8; let j = 0, x1 = 0, y1 = 0, z = 0, mx = 0; for (let i = 0; i < n; i++) { const x = line[j], av = (x + z) * .5 * rho; z = x; const y = C * av + x1 - C * y1; x1 = av; y1 = y; line[j] = y; j = (j + 1) % I; d[i] = x; mx = Math.max(mx, Math.abs(x)); } for (let i = 0; i < n; i++) d[i] *= .9 / mx * Math.min(1, (n - i) / 900); });
    strings.set(key, b); return b;
  }

  // ---------- Instrumente: (Beginn, Dauer, Tonhöhe in MIDI, Stärke, Ausgang, Angaben) ----------
  const I = {
    zieh(t, d, m, v, to) { const f = hz(m), e = env(t, .035, d, .07, v * .125, filt('lowpass', Math.min(4200, f * 9), .4, to), .9), w = wave('zieh', REED); osc(t, t + d + .1, f, w, e, -6); osc(t, t + d + .1, f, w, e, 6); },
    floete(t, d, m, v, to) { const f = hz(m), e = env(t, .05, d, .08, v * .4, to, .92), o = osc(t, t + d + .1, f, wave('floete', [1, .24, .1, .03, .015]), e); o.detune.setValueAtTime(-22, t); o.detune.linearRampToValueAtTime(0, t + .06); if (d > .3) vib(o, t, t + d + .1, 4.9, 11, .16); hiss(t, d + .05, 'bandpass', f * 1.5, 1.4, v * .035, to, .03); },
    leier(t, d, m, v, to) { const f = hz(m), e = env(t, .022, d, .045, v * .075, filt('peaking', 1700, .8, filt('lowpass', 4600, .3, to), 5)), w = wave('leier', WHEEL); osc(t, t + d + .07, f, w, e, -4); osc(t, t + d + .07, f, w, e, 5); },
    schnarr(t, d, m, v, to) { const g = gain(0, filt('highpass', 1300, .5, to)); for (let i = 0; i < 4; i++) { g.gain.setValueAtTime(v * .24, t + i * .027); g.gain.exponentialRampToValueAtTime(v * .004, t + i * .027 + .024); } g.gain.linearRampToValueAtTime(0, t + .13); osc(t, t + .14, hz(m), 'sawtooth', g); },
    laute(t, d, m, v, to) { const s = ctx.createBufferSource(); s.buffer = string(m); const n = Math.max(.35, d * 1.5), g = env(t, .001, n, .3, v * 1.25, filt('peaking', 230, .8, filt('lowpass', 3000 + v * 3000, .3, to), 3)); s.connect(g); s.start(t); s.stop(t + n + .35); },
    saege(t, d, m, v, to) { const f = hz(m), e = env(t, .11, d, .4, v * .34, to, .85), o = osc(t, t + d + .45, f, wave('saege', [1, .015, .03, .008]), e); slide('saege', o, t, f, .11); keep('saege', t, t + d, f); vib(o, t, t + d + .45, 5.4, 19, .1); hiss(t, d, 'bandpass', f * 2, 6, v * .012, to, .08); },
    stimmen(t, d, m, v, to, o = {}) { const f = hz(m), y = VOWEL[o.y] ? o.y : 'a', key = 's' + y + Math.round(m * 4); if (!waves.has(key)) wave(key, sung(f, y)); const w = waves.get(key), n = o.n || 3; for (let i = 0; i < n; i++) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); if (p.pan) p.pan.value = n > 1 ? (i / (n - 1) - .5) * 1.2 : 0; p.connect(to); const s = t + rand(0, .025), e = env(s, rand(.06, .1), d, rand(.12, .2), v * .3 / Math.sqrt(n), p, .9), q = osc(s, s + d + .25, f, w, e, rand(-11, 11)); vib(q, s, s + d + .25, rand(4.6, 5.8), rand(9, 18), rand(.08, .25)); } },
    horn(t, d, m, v, to) { const f = hz(m), l = filt('lowpass', f * 1.6, .7, to); l.frequency.setValueAtTime(f * 1.4, t); l.frequency.linearRampToValueAtTime(f * (3 + v * 3.5), t + .11); l.frequency.linearRampToValueAtTime(f * 2.6, t + d + .1); const e = env(t, .055, d, .14, v * .15, l, .85), w = wave('horn', BRASS), o = osc(t, t + d + .2, f, w, e, -3); o.detune.setValueAtTime(-35, t); o.detune.linearRampToValueAtTime(-3, t + .05); osc(t, t + d + .2, f, w, e, 4); },
    harmonium(t, d, m, v, to) { const f = hz(m), e = env(t, .11, d, .2, v * .16, filt('lowpass', 2300, .4, to)), w = wave('harmonium', ORGAN); osc(t, t + d + .25, f, w, e, -2.5); osc(t, t + d + .25, f, w, e, 3); },
    glocke(t, d, m, v, to) { [[.5, .5, 5], [1, .7, 3.6], [1.2, .5, 2.8], [1.5, .25, 2.2], [2, .55, 2], [2.7, .18, 1.2], [3.1, .14, .8], [4.2, .1, .5]].forEach(([r, a, s]) => osc(t, t + s + .1, hz(m) * r, 'sine', env(t, .003, .003, s, v * .26 * a, to))); hiss(t, .03, 'bandpass', 2400, 1, v * .12, to); },
    stein(t, d, m, v, to) { const f = hz(m), k = (520 / f) ** .35; [[1, 1, 1.5], [2.76, .3, .42], [5.4, .13, .16]].forEach(([r, a, s]) => f * r < 11000 && osc(t, t + s * k + .1, f * r, 'sine', env(t, .002, .002, s * k, v * .4 * a, to))); hiss(t, .018, 'bandpass', 2600, .8, v * .16, to); },
    glas(t, d, m, v, to) { const f = hz(m), g = gain(1, to), e = env(t, .15, d, .85, v * .27, g, .9), l = ctx.createOscillator(), a = gain(.16); l.frequency.value = rand(3.6, 4.8); l.connect(a); a.connect(g.gain); l.start(t); l.stop(t + d + 1); osc(t, t + d + 1, f, wave('glas', [1, .1, .05, .02]), e, rand(-3, 3)); },
    berg(t, d, m, v, to) { // Obertongesang: ein tiefer Brummton, aus dem ein schmales Filter genau einen Teilton herausholt
      const f = hz(m), n = Math.max(2, Math.round(f / (I.ground || 49))), s = f / n, e = env(t, .1, d, .25, v * .8, to), w = wave('grund', Array.from({ length: 48 }, (_, i) => 1 / (i + 1) ** .55)), o = osc(t, t + d + .3, s, w, gain(.012, e)), b = filt('bandpass', f, 34, gain(1.35, e)), o2 = osc(t, t + d + .3, s, w, b); const p = last.get('berg'); if (p && t - p.e < .16) { b.frequency.setValueAtTime(p.f, t); b.frequency.exponentialRampToValueAtTime(f, t + .07); } keep('berg', t, t + d, f); vib(o2, t, t + d + .3, 5, 5, .2); },
    klatsch(t, d, m, v, to) { for (const [x, g] of [[0, .6], [.012, .8], [.026, 1]]) hiss(t + x + rand(0, .004), x > .02 ? .13 : .02, 'bandpass', rand(1000, 1350), .9, v * 1.5 * g, to); },
    klopf(t, d, m, v, to) { I.stein(t, .1, 52, v * .7, to); I.stein(t + .16, .1, 50, v * .5, to); },
    trommel(t, d, m, v, to) { const f = hz(m), o = osc(t, t + .4, f, 'sine', env(t, .002, .002, .32, v * .75, to)); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); hiss(t, .09, 'lowpass', 900, .5, v * .3, to); },
    maeh(t, d, m, v, to) { while (hz(m) > 520) m -= 12; const n = Math.max(.5, d), f = hz(m), g = gain(.55), a = gain(.45), l = ctx.createOscillator(); l.type = 'triangle'; l.frequency.setValueAtTime(7.5, t); l.frequency.linearRampToValueAtTime(10, t + n); l.connect(a); a.connect(g.gain); l.start(t); l.stop(t + n + .2); const e = env(t, .04, n * .8, n * .3, v * .19, g, .7); g.connect(filt('peaking', 1150, 1.6, filt('peaking', 2300, 1.8, filt('lowpass', 3600, .5, to), 9), 9)); const o = osc(t, t + n * 1.2, f, wave('maeh', [1, .8, .7, .6, .5, .4, .32, .25, .2, .14, .1, .08]), e); o.detune.setValueAtTime(160, t); o.detune.linearRampToValueAtTime(-90, t + n * 1.1); vib(o, t, t + n * 1.2, 8.7, 34, 0); },
    uhu(t, d, m, v, to) { while (hz(m) > 480) m -= 12; const f = hz(m), w = wave('uhu', [1, .09, .03]); for (const [x, n, b] of [[0, .16, .97], [.34, .1, 1], [.5, .1, 1], [.66, .42, .97]]) { const o = osc(t + x, t + x + n + .2, f, w, env(t + x, .05, n, .12, v * .42, to)); o.detune.setValueAtTime(-60, t + x); o.detune.linearRampToValueAtTime((b - 1) * 900, t + x + n); hiss(t + x, n + .05, 'bandpass', f * 1.4, 2, v * .03, to, .04); } },
    tropf(t, d, m, v, to) { const f = hz(m), o = osc(t, t + .2, f, 'sine', env(t, .002, .004, .11, v * .5, to)); o.frequency.setValueAtTime(f * .8, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .05); },
    klavier(t, d, m, v, to) { // stand zu lange im Salzwasser: drei Saiten je Taste, und jede erinnert sich an eine andere Stimmung
      const f = hz(m), n = Math.min(4.2, 2.6 * (300 / f) ** .5), l = filt('lowpass', Math.min(7000, f * (3.5 + v * 7)), .3, to), w = wave('klavier', [1, .52, .4, .26, .2, .12, .09, .06, .045, .03, .02]); l.frequency.setTargetAtTime(f * 2.2, t + .02, n * .3); const e = env(t, .003, .02, n, v * .15, l); [-9, 1, 13].forEach((c, i) => osc(t, t + n + .1, f, w, e, c + Math.sin(m * 3.7 + i * 2) * 5)); hiss(t, .03, 'bandpass', 1700, .8, v * .16, to); osc(t, t + .2, 92, 'sine', env(t, .002, .003, .1, v * .16, to)); },
    // Eine Silbe Gemurmel. o: y Vokal, h gehaucht 0–1, z Zischlaut davor, a und e Tonhöhe am Anfang und Ende in Cent
    silbe(t, d, m, v, to, o = {}) {
      const f = hz(m), y = VOWEL[o.y] ? o.y : 'a', h = o.h || 0, key = 'r' + y + Math.round(m * 2); if (h < .95) { if (!waves.has(key)) wave(key, sung(f, y)); const q = osc(t, t + d + .1, f, waves.get(key), env(t, .012, d * .72, .05, v * .34 * (1 - h), to, .75)); q.detune.setValueAtTime(o.a ?? 50, t); q.detune.linearRampToValueAtTime(o.e ?? -50, t + d); }
      if (h > .05) for (const [c, w] of VOWEL[y]) hiss(t, d + .03, 'bandpass', c * 1.06, 5, v * .55 * w * h, to, .02); if (o.z) hiss(t, .05, 'bandpass', o.z === 's' ? 5200 : 2300, 1.1, v * .07, to, .006); },
    bordun(t, d, m, v, to) { const f = hz(m); I.ground = f; [[1, .26], [2, .4], [3, .24], [4, .15], [5, .05], [6, .06], [8, .03]].forEach(([h, a], i) => { const g = gain(0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a * .3, t + 2 + i * .7); g.gain.setValueAtTime(v * a * .3, Math.max(t + 2 + i * .7, t + d - 2.5)); g.gain.linearRampToValueAtTime(0, t + d); const s = gain(1, g), l = ctx.createOscillator(), q = gain(.3); l.frequency.value = .06 + i * .031; l.connect(q); q.connect(s.gain); l.start(t); l.stop(t + d); osc(t, t + d + .05, f * h, 'sine', s); osc(t, t + d + .05, f * h + .27, 'sine', s); }); }
  };
  if (typeof FernKlang !== 'undefined') Object.assign(I, FernKlang({ ctx, gain, filt, wave, env, osc, vib, hiss, slide, keep, hz, rand, string, I }));
  // Räume der fernen Völker, erst gebaut, wenn dort jemand spielt: Höfe voll Metall, Eis, Nebel, Dünen, ein Saal
  const RAUM = { 2: [1.02, .62, () => room(2.4, 2.5, 1.3, [[.018, .4], [.043, .35], [.07, .25]])], 3: [.83, .74, () => room(3.3, 1.9, .55, [[.027, .35], [.061, .3]])], 4: [.52, .85, () => room(3.8, 1.6, 3.4, [])], 5: [.94, .4, () => hall], 6: [.78, .13, () => hall], 7: [1.2, .8, () => room(2, 2.9, 1.1, [[.03, .3], [.06, .3]])] }, raeume = {};
  // Bühne: ein eigener Regler je Aufführung, mit dem Raum des jeweiligen Volks
  function stage(k, ort) { // ort: Die Aufführung steht irgendwo im Gelände, also mit Richtung und Luft dazwischen
    const f = RAUM[k]; if (f && !raeume[k]) raeume[k] = f[2](); const s = gain(1), dry = gain(f ? f[0] : k ? .62 : .82, master), wet = gain(f ? f[1] : k ? .85 : .34, f ? raeume[k] : k ? cave : hall); if (!ort) { s.connect(dry); s.connect(wet); return s; }
    s.lp = filt('lowpass', 1200, .3); s.seite = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1); s.connect(s.lp); s.lp.connect(s.seite); s.seite.connect(dry); s.seite.connect(wet); return s; }
  const PAN = { mel: 0, chor: 0, zwei: .32, bass: -.18, akk: -.3, horn: .4, echo: -.45, x: .22, bordun: 0 };
  function play(e, t, to) { if (!e.i || !(e.v > 0) || !I[e.i]) return; let dst = to; const p = e.lr ?? (PAN[e.p] || 0); if (p && ctx.createStereoPanner) { dst = ctx.createStereoPanner(); dst.pan.value = p; dst.connect(to); } I[e.i](Math.max(ctx.currentTime, t), Math.max(.05, e.d), e.m, Math.min(1, e.v), dst, e); }
  return { ctx, master, hall, cave, I, hz, gain, filt, hiss, osc, env, noise, surf, stage, play, rand };
};

const createSound = () => {
  let ctx = null, O = null, amb = null, on = false, still = false, cur = null, rest = 0, lastId = 0, focus = null, focusT = 0, duck = null, heard = [];
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);

  // ---------- Umgebung: Meer, Wind, Möwen, Grillen, Eule, Regen ----------
  function ambience() {
    const { gain, filt, surf, noise, rand } = O, loop = (b, to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * 2); return s; }, lfo = (f, d, p) => { const o = ctx.createOscillator(), g = gain(d); o.frequency.value = f; o.connect(g); g.connect(p); o.start(); };
    const out = gain(1, O.master), ufer = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), sea = gain(0, ufer), swell = gain(.6, sea), spray = gain(.1, sea), wind = gain(0, out), rain = gain(0, out), night = gain(0, out);
    ufer.connect(out); loop(surf, filt('lowpass', 620, .3, swell), .8); lfo(.083, .34, swell.gain); loop(surf, filt('highpass', 1500, .4, filt('lowpass', 5200, .3, spray)), 1.1); lfo(.083, .07, spray.gain);
    const wf = filt('bandpass', 420, 1.1, wind); loop(noise, wf); lfo(.11, 170, wf.frequency); lfo(.047, .3, wind.gain);
    loop(noise, filt('highpass', 2400, .3, rain), .9);
    for (const [f, r] of [[4150, 17], [4620, 13.5]]) { const g = gain(0, night), h = gain(.5, g), o = ctx.createOscillator(), l = ctx.createOscillator(), a = gain(.5), c = ctx.createOscillator(), b = gain(.011); o.frequency.value = f; l.type = 'square'; l.frequency.value = r; l.connect(a); a.connect(h.gain); o.connect(h); c.type = 'square'; c.frequency.value = r / 31; c.connect(b); b.connect(g.gain); g.gain.value = .011; [o, l, c].forEach(x => x.start()); }
    return { sea, ufer, wind, rain, night, out, next: 4 };
  }
  const gull = t => { const { osc, env, filt, gain, rand } = O, to = gain(.05, O.hall); for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) { const x = t + i * rand(.26, .34), f = rand(1150, 1400), o = osc(x, x + .3, f, 'sawtooth', env(x, .02, .12, .1, .5, filt('bandpass', f * 1.6, 1.4, to))); o.frequency.setValueAtTime(f * .8, x); o.frequency.linearRampToValueAtTime(f * 1.25, x + .07); o.frequency.exponentialRampToValueAtTime(f * .7, x + .26); } };
  const thunder = (t, v = 1) => { const { hiss, filt, gain, osc, env } = O, to = gain(v * 1.5, O.master), far = gain(v * .5, O.hall); hiss(t, .3, 'bandpass', 1300, .5, .6, to, .004); hiss(t + .03, 1.3, 'bandpass', 430, .5, 1.1, to, .012); hiss(t + .5, 2.2, 'bandpass', 270, .6, .8, to, .12); hiss(t, .5, 'bandpass', 700, .5, .5, far, .01); // die Mitten hört man auch auf kleinen Lautsprechern
    for (let i = 0; i < 5; i++) hiss(t + i * .16 + Math.random() * .2, 1.6 + Math.random() * 1.5, 'lowpass', 90 + Math.random() * 180, .6, .8 / (1 + i * .5), to, .02 + i * .03); };

  // ---------- Dirigent ----------
  function start(job) {
    stop(cur ? 1.6 : 0); const P = Song.perform(job.mu, job.ver, { soft: job.soft, seed: job.seed || 0, pop: job.pop, temper: 0, nur: job.nur, passes: job.passes, hz: job.hz }), s = O.stage(job.mu.k, job.ort); if (job.ort && job.seite !== undefined && s.seite.pan) s.seite.pan.value = job.seite; s.gain.value = 0; s.gain.linearRampToValueAtTime(job.level, ctx.currentTime + .1);
    cur = { job, P, s, t0: ctx.currentTime + (job.manual ? .18 : .5), i: 0, lead: P.ev.filter(e => e.a), li: -1 }; lastId = job.id; heard = [job.id, ...heard.filter(x => x !== job.id)].slice(0, 6); return cur;
  }
  function stop(fade = .8) { if (!cur) return; const { s } = cur, t = ctx.currentTime; s.gain.cancelScheduledValues(t); s.gain.setValueAtTime(s.gain.value, t); s.gain.linearRampToValueAtTime(0, t + Math.max(.03, fade)); setTimeout(() => { try { s.disconnect(); } catch { } }, fade * 1000 + 2500); cur = null; }
  function pump() { // etwas im Voraus einplanen, damit nichts stolpert
    if (!on || !cur || ctx.state !== 'running') return; const now = ctx.currentTime, { P, s, t0 } = cur;
    while (cur.i < P.ev.length && P.ev[cur.i].t + t0 < now + .9) { let e = P.ev[cur.i++]; if (e.t + t0 > now - .1) { if (cur.job.je && e.v > 0) e = cur.job.je(e, e.t + t0 - now); O.play(e, e.t + t0, s); } }
    if (now > t0 + P.len + (cur.job.mu.k ? 3.2 : 1.4)) { const m = cur.job.manual; rest = now + (m ? 14 : O.rand(6, 13)); const s0 = cur.s; setTimeout(() => { try { s0.disconnect(); } catch { } }, 4000); cur = null; }
  }
  // Was gerade klingt: für Notenbild, Strophe und Karte
  function now() {
    if (!cur) return null; const p = ctx.currentTime - cur.t0 - (ctx.outputLatency || ctx.baseLatency || 0); while (cur.li + 1 < cur.lead.length && cur.lead[cur.li + 1].t <= p) cur.li++;
    const e = cur.lead[cur.li]; return { id: cur.job.id, ver: cur.job.ver, manual: !!cur.job.manual, soft: !!cur.job.soft, b: e ? e.b : -1, j: e ? e.j : -1, sung: e ? e.v > 0 : false, line: e ? (cur.P.at[e.b + ':' + e.j] || { l: 0 }).l : 0, part: Math.max(0, Math.min(1, p / cur.P.len)) };
  }
  // Hört dorthin, wo man hinschaut. list: Dörfer mit id, mu, ver, near (0–1), awake (0–1)
  function listen(list, dt) {
    if (!on || still || ctx.state !== 'running') return; pump(); const t = ctx.currentTime, best = list.slice().sort((a, b) => b.near - a.near)[0];
    if (cur) {
      const me = list.find(v => v.id === cur.job.id); if (!cur.job.manual) {
        if (!me) return stop(1.5); const lv = .5 + .5 * me.near; if (!duck) cur.s.gain.setTargetAtTime(lv * (cur.job.soft ? .8 : 1), t, .5);
        if (best && best.id !== me.id && best.near > .55 && best.near > me.near + .25) { if (focus !== best.id) { focus = best.id; focusT = t; } else if (t - focusT > 3.5) { stop(2); rest = t + .4; } } else focus = null;
      } return;
    }
    if (t < rest || !list.length) return;
    const score = v => v.near * 2.2 + v.awake * 1.5 - (heard.indexOf(v.id) < 0 ? 0 : (1 - heard.indexOf(v.id) / 6) * (best.near > .6 && v === best ? .5 : 1.1)) + Math.random() * .25, v = list.map(v => [score(v), v]).sort((a, b) => b[0] - a[0])[0][1];
    start({ id: v.id, mu: v.mu, ver: v.ver, pop: v.pop, soft: v.awake < .35, level: .5 + .5 * v.near, seed: Math.floor(Math.random() * 1e6) });
  }
  function air(s) { // s: Nacht 0–1, Nähe zum Boden 0–1, Sturm 0–1
    if (!on || !amb) return; const t = ctx.currentTime, set = (g, v, k = 1.2) => g.gain.setTargetAtTime(v, t, k);
    set(amb.sea, .2 - s.close * .11 + s.storm * .2); set(amb.wind, .03 + s.storm * .4 + s.close * .01); set(amb.rain, s.storm * .06, .8); set(amb.night, s.night * (.5 + s.close * .5) * (1 - s.storm));
    if (t > amb.next && ctx.state === 'running') { amb.next = t + O.rand(9, 26); if (s.storm > .2) return; if (s.night < .3) gull(t + .1); else if (Math.random() < .5) { const g = O.gain(.22, O.cave); O.I.uhu(t + .1, .4, 57 + Math.random() * 3, .5, g); } }
  }

  // ---------- Schicksal klingt auch ----------
  const ACC = {
    sturm(t) { thunder(t + .1, .8); thunder(t + 3.2, .5); thunder(t + 6.4, .35); },
    strandgut(t, h) { [79, 83, 86, 91, 88, 95].forEach((m, i) => O.I.stein(t + i * .17 + (i > 3 ? .12 : 0), .2, m, .6, h)); },
    fremder(t, h) { [[69, .3], [70, .3], [73, .45], [74, .25], [73, .25], [70, .3], [69, 1.1]].reduce((x, [m, d]) => { O.I.floete(x, d * .95, m, .75, h); return x + d; }, t); },
    traum(t, h) { [62, 66, 68, 72, 74, 78, 80, 84].forEach((m, i) => O.I.glas(t + i * .19, .9, m, .4, h)); },
    ernte(t, h) { [[50, 57, 62, 66, 69], [55, 59, 62, 67, 71], [50, 57, 62, 66, 74]].forEach((c, n) => c.forEach((m, i) => O.I.laute(t + n * .5 + i * .035, 1, m, .5, h))); },
    finsternis(t) { const g = O.gain(.8, O.cave), d = O.gain(.5, O.master); O.I.glocke(t, 3, 40, .9, g); O.I.glocke(t, 3, 40, .5, d); O.I.bordun(t, 9, 34, .9, d); },
    tor(t, h, o) { // die Obertonreihe steigt aus dem Berg, Teilton für Teilton
      const f = 41 + [2, 4, 0][(o.r || 0) % 3] - 12, c = O.gain(.75, O.cave), d = O.gain(.5, O.master), n = O.hiss(t, 5.5, 'lowpass', 85, .8, .55, d, 1.4); n.frequency.linearRampToValueAtTime(150, t + 4);
      O.I.bordun(t, 13, f + 12, .9, d); for (let i = 1; i <= 16; i++) { const m = f + 12 + 12 * Math.log2(i), x = t + 1 + i * .42; if (m > 44) { O.I[i % 2 ? 'glas' : 'horn'](x, 2.2, m, .3 - i * .008, c); O.I.stein(x, .3, m, .22, c); } } },
    flasche(t, h, o) { // Korken, Plumps, und innen spielt schon leise das Lied
      const pl = (x, a, b, d, v) => { const g = O.gain(0, h), s = ctx.createOscillator(); s.frequency.setValueAtTime(a, x); s.frequency.exponentialRampToValueAtTime(b, x + d); g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(v, x + .006); g.gain.exponentialRampToValueAtTime(.0008, x + d * 2.2); s.connect(g); s.start(x); s.stop(x + d * 2.3); };
      pl(t, 210, 760, .05, .5); O.hiss(t + .75, .9, 'lowpass', 900, .5, .22, h, .02); pl(t + .8, 420, 95, .16, .55); [.35, .62, .8, 1.02].forEach((q, i) => pl(t + .9 + q, 260 + i * 60, 420 + i * 90, .05, .16)); (o.m || []).slice(0, 7).forEach((m, i) => O.I.glas(t + 1.7 + i * .3, .5, m, .4, h)); },
    klick(t) { O.I.stein(t, .1, 76, .25, O.gain(.6, O.hall)); }
  };
  function accent(k, o = {}) { if (!on || !ACC[k] || ctx.state !== 'running') return; const t = ctx.currentTime + .05, h = O.gain(.6, O.master); h.connect(O.gain(.5, O.hall)); ACC[k](t, h, o); if (cur && k !== 'klick') { const s = cur.s, l = cur.job.level; s.gain.setTargetAtTime(l * .25, t, .15); clearTimeout(duck); duck = setTimeout(() => { duck = null; if (cur && cur.s === s) s.gain.setTargetAtTime(l, ctx.currentTime, .8); }, k === 'tor' ? 9000 : 3200); } }

  // Ein einzelner Ton zum Ausprobieren, für die Klaviatur der Flaschenpost
  let probe = null; function ton(m, d = .5) { if (!on || ctx.state !== 'running') return; if (cur) stop(.1); rest = Math.max(rest, ctx.currentTime + 6); if (!probe) { probe = O.gain(.8, O.master); probe.connect(O.gain(.3, O.hall)); } O.I.laute(ctx.currentTime + .01, d, m, .7, probe); }

  // ---------- Zu Fuß ----------
  // list: Dörfer mit id, mu, ver, pop, lv (Lautstärke nach Entfernung, 0–1), seite (−1 links bis 1 rechts), hinten (0–1), wach (0–1)
  function umher(list) {
    if (!on || still || ctx.state !== 'running') return; pump(); const t = ctx.currentTime, best = list.slice().sort((a, b) => b.lv - a.lv)[0]; if (!best) return;
    if (cur) {
      if (cur.job.manual) return; const me = list.find(v => v.id === cur.job.id), s = cur.s; if (!me || !s.lp) return stop(1.2);
      s.gain.setTargetAtTime(me.lv * (cur.job.soft ? .7 : 1), t, .2); if (s.seite.pan) s.seite.pan.setTargetAtTime(me.seite, t, .12); s.lp.frequency.setTargetAtTime((420 + 12000 * (me.nah ?? me.lv) ** 1.7) * (1 - .4 * me.hinten), t, .2);
      if (best.id !== me.id && best.lv > me.lv + .1) { if (focus !== best.id) { focus = best.id; focusT = t; } else if (t - focusT > 1.6) { stop(1.8); rest = t + .5; } } else focus = null; return;
    }
    if (t < rest || best.lv < .03) return; start({ id: best.id, mu: best.mu, ver: best.ver, pop: best.pop, soft: best.wach < .35, level: best.lv, seite: best.seite, ort: 1, seed: Math.floor(Math.random() * 1e6) });
  }
  let nahT = null; const nah = () => { if (!nahT) { nahT = O.gain(.8, O.master); nahT.connect(O.gain(.16, O.hall)); } return nahT; }, seitlich = (x, to) => { if (!ctx.createStereoPanner) return to; const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(to); return p; }, bereit = () => on && !still && ctx.state === 'running';
  function schritt(a, v = 1) { // ein Schuh auf Sand, Gras, Fels, Schnee, Holz oder im flachen Wasser
    if (!bereit()) return; const t = ctx.currentTime + .004, h = O.hiss, to = nah(), z = .82 + Math.random() * .36; v *= .7 + Math.random() * .3;
    if (a === 'sand') { h(t, .15, 'bandpass', 1350 * z, .6, .17 * v, to, .025); h(t, .09, 'lowpass', 250, .5, .3 * v, to, .01); }
    else if (a === 'fels') { h(t, .045, 'bandpass', 1900 * z, 1.1, .24 * v, to); O.osc(t, t + .08, 170 * z, 'sine', O.env(t, .002, .002, .05, .34 * v, to)); if (Math.random() < .3) h(t + .05, .07, 'highpass', 3600, .5, .03 * v, to, .01); }
    else if (a === 'schnee') { h(t, .19, 'bandpass', 820 * z, .8, .2 * v, to, .04); h(t + .04, .12, 'bandpass', 3000 * z, 1.8, .045 * v, to, .03); }
    else if (a === 'wasser') { h(t, .26, 'bandpass', 900 * z, .7, .26 * v, to, .025); h(t + .05, .3, 'bandpass', 2400 * z, .8, .07 * v, to, .06); }
    else if (a === 'holz') { O.osc(t, t + .13, 118 * z, 'sine', O.env(t, .002, .004, .1, .5 * v, to)); h(t, .05, 'bandpass', 760 * z, 1.4, .28 * v, to); }
    else { h(t, .12, 'bandpass', 2300 * z, .7, .085 * v, to, .015); h(t, .09, 'lowpass', 210, .6, .42 * v, to, .007); }
  }
  // Die Leute reden in der Melodie ihres Dorfliedes: o.m ist der nächste Ton, mit † im Lied stockt die Stimme
  function silbe(o) { if (!bereit()) return; const t = ctx.currentTime + .012, to = seitlich(o.seite || 0, nah()); O.I.silbe(t, o.d || .1, o.m, o.v ?? .5, to, o); setTimeout(() => { if (to !== nahT) try { to.disconnect(); } catch { } }, 900); }
  function feuer(dt, lv, seite) { if (!bereit() || lv < .03 || Math.random() > dt * 9) return; const t = ctx.currentTime + .01, to = seitlich(seite, nah()); O.hiss(t, .012 + Math.random() * .04, 'bandpass', 900 + Math.random() * 3200, 1.6, lv * (.05 + Math.random() ** 3 * .4), to, .001); if (Math.random() < .25) O.hiss(t, .5, 'lowpass', 340, .5, lv * .1, to, .1); }
  function luft(s) { // s: meer, seite, wind, nacht, regen
    if (!on || !amb) return; const t = ctx.currentTime, set = (g, v, k = .5) => g.gain.setTargetAtTime(v, t, k); set(amb.sea, s.meer); if (amb.ufer.pan) amb.ufer.pan.setTargetAtTime(s.seite || 0, t, .3); set(amb.wind, s.wind); set(amb.rain, s.regen); set(amb.night, s.nacht);
    if (t > amb.next && ctx.state === 'running') { amb.next = t + O.rand(8, 22); if (s.regen > .02) return; if (s.nacht < .2) gull(t + .1); else if (Math.random() < .5) O.I.uhu(t + .1, .4, 57 + Math.random() * 3, .5, O.gain(.22, O.cave)); }
  }
  const himmel = () => { if (amb && amb.ufer.pan) amb.ufer.pan.setTargetAtTime(0, ctx.currentTime, .3); if (cur && cur.s.lp) stop(.8); if (ctx) rest = ctx.currentTime + 1.2; }, laut = (k, m = 60, v = .5, seite = 0, d = .5) => { if (bereit() && O.I[k]) O.I[k](ctx.currentTime + .02, d, m, v, seitlich(seite, nah())); };
  const knarr = () => { if (!bereit()) return; const t = ctx.currentTime + .02, f = O.filt('bandpass', 520, 7, O.gain(.5, nah())), o = O.osc(t, t + .5, 62, 'sawtooth', O.env(t, .08, .3, .12, .3, f)); o.frequency.linearRampToValueAtTime(84, t + .22); o.frequency.linearRampToValueAtTime(58, t + .48); }, ruder = v => { if (!bereit()) return; const t = ctx.currentTime + .02; O.hiss(t, .5, 'bandpass', 620, .7, .2 * v, nah(), .12); O.hiss(t + .16, .6, 'bandpass', 1700, .7, .06 * v, nah(), .15); };

  // ---------- Auf See ----------
  // Der Wind im Tau hält den Grundton, während alles andere unterwegs verhandelt wird. m = 0: Flaute
  let seil = null; function tau(m, lv = 1) {
    if (!ctx) return; const t = ctx.currentTime; if (seil && (!m || Math.abs(seil.m - m) > .001)) { const s = seil; seil = null; s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0, t, .7); setTimeout(() => { for (const x of s.q) try { x.stop(); x.disconnect(); } catch { } try { s.g.disconnect(); } catch { } }, 5000); } if (!m || !on) return;
    if (!seil) { // Jeder Teilton atmet für sich: ein sehr schmaler Streifen Rauschen, dazu ein leiser Sinus
      const f = O.hz(m), g = O.gain(0, O.master), q = [], Q = 70; g.connect(O.gain(.5, O.hall));
      for (const [h, a, r] of [[1, 1, .061], [2, .7, .083], [3, .26, .109], [4, .36, .047], [6, .1, .13]]) { const z = O.gain(a, g), l = ctx.createOscillator(), n = ctx.createBufferSource(), o = ctx.createOscillator(), b = O.filt('bandpass', f * h, Q, O.gain(.034 / (.577 * Math.sqrt(f * h * 1.57 / Q / (ctx.sampleRate / 2))), z)); l.frequency.value = r; l.connect(O.gain(a * .5, z.gain)); n.buffer = O.noise; n.loop = true; n.connect(b); o.frequency.value = f * h; o.connect(O.gain(.016, z)); l.start(); n.start(0, Math.random() * 2); o.start(); q.push(l, n, o); }
      seil = { m, g, q };
    } seil.g.gain.setTargetAtTime(lv, t, 1.1);
  }
  // Was einem unterwegs begegnet, macht Geräusche: art wie in Meer.ZEICHEN, v Stärke nach Entfernung, seite −1 bis 1
  const FUND = {
    turm: (t, v, o) => O.I.glocke(t, 2, 45, v * .8, o), boje: (t, v, o) => O.I.glocke(t, .5, 69, v * .4, o), leucht: (t, v, o) => O.I.nebelhorn(t, 1.7, 41, v, o), loch: (t, v, o) => O.I.grollen(t, 2, 34, v * .7, o), ende: (t, v, o) => O.I.klick(t, .1, 84, v * .5, o), geist: (t, v, o, m, p) => { O.I.stimmen(t, 2.8, p - 12, v * .5, o, { y: 'u', n: 3 }); O.I.stimmen(t + .5, 2.5, p - 4.98, v * .4, o, { y: 'o', n: 2 }); }, // eine reine Quinte unter dem Kiel
    tuer: (t, v, o) => { knarr(); [1.3, 1.52, 1.74].forEach(x => O.I.stein(t + x, .1, 50, v * .5, o)); }, einsam: (t, v, o) => { for (const [x, d, a] of [[0, .16, 1], [.13, .1, .6], [.24, .22, .8]]) O.hiss(t + x, d, 'highpass', 2600, .6, v * .16 * a, o, .02); }, bank: t => gull(t), fass: t => gull(t),
    wal: (t, v, o) => { const e = O.env(t, .5, 2.4, .9, v * .42, o), w = O.osc(t, t + 3.5, 150, 'sine', e), z = O.osc(t, t + 3.5, 301, 'sine', O.gain(.3, e)); for (const [q, f] of [[w, 1], [z, 2.01]]) { q.frequency.linearRampToValueAtTime(96 * f, t + 1.1); q.frequency.linearRampToValueAtTime(176 * f, t + 2.1); q.frequency.linearRampToValueAtTime(118 * f, t + 3.3); } },
    still: (t, v, o) => { O.hiss(t, 1.5, 'bandpass', 190, 2.2, v * .8, o, .9); O.hiss(t, 1.4, 'bandpass', 430, 3, v * .22, o, .95); O.hiss(t + 1.8, 1.2, 'bandpass', 1240, 24, v * .5, o, .35); },
    flaschen: (t, v, o, m) => { for (const [x, a] of [[0, 1], [.31, .7]]) O.I.stein(t + x, .3, (m || 72) + (x ? 7 : 0), v * .3 * a, o); }
  };
  function fund(art, v, seite = 0, m = 0, p = 62) { if (!bereit() || !FUND[art] || v < .02) return; const g = O.gain(1, O.gain(.8, O.master)); g.connect(O.gain(art === 'geist' || art === 'wal' || art === 'turm' ? .9 : .3, art === 'geist' || art === 'wal' || art === 'loch' ? O.cave : O.hall)); FUND[art](ctx.currentTime + .03, v, seitlich(seite, g), m, p); }
  // Die laufende Aufführung klingt aus und macht Platz, ohne die lange Pause, die stop() einlegt
  const weiter = (fade = 1, pause = .3) => { if (!ctx) return; if (cur) stop(fade); rest = ctx.currentTime + pause; };
  // Eine Aufführung im Gelände (ort: 1) aus anderer Entfernung hören
  const raum = (lv, nah = 1, seite = 0) => { if (!cur || !cur.s.lp) return; const t = ctx.currentTime, s = cur.s; s.gain.setTargetAtTime(lv, t, .2); s.lp.frequency.setTargetAtTime(420 + 12000 * nah ** 1.7, t, .2); if (s.seite.pan) s.seite.pan.setTargetAtTime(seite, t, .12); };

  // ---------- An und aus ----------
  async function wake() { // nur nach einer Berührung erlaubt; sagt ehrlich, ob es geklappt hat
    if (!AC) return false;
    try {
      if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } ctx = new AC({ latencyHint: 'playback' }); O = orchestra(ctx); amb = ambience(); rest = ctx.currentTime + 1.2; setInterval(pump, 200); }
      if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 1500))]); on = ctx.state === 'running'; if (on) O.master.gain.setTargetAtTime(still ? 0 : .9, ctx.currentTime, .1); return on;
    } catch { return false; }
  }
  function mute() { on = false; if (!ctx) return; stop(.3); O.master.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => { if (!on) ctx.suspend().catch(() => { }); }, 700); }
  // Während eines Konzerts schweigt die Insel, der Tonausgang bleibt offen
  function hush(x) { still = x; if (!ctx) return; if (x) stop(.5); else rest = ctx.currentTime + 2; O.master.gain.setTargetAtTime(x || !on ? 0 : .9, ctx.currentTime, .3); }
  return { wake, mute, hush, accent, listen, air, now, ton, umher, schritt, silbe, feuer, luft, himmel, laut, knarr, ruder, tau, fund, weiter, raum, donner: (v = .5) => { if (bereit()) thunder(ctx.currentTime + .4 + Math.random(), v); }, start: job => on && start({ level: 1, seed: 1, ...job }), stop: () => { if (cur) { stop(.35); rest = ctx.currentTime + 12; } }, sleep: h => { if (ctx && on) (h ? ctx.suspend() : ctx.resume()).catch(() => { }); }, get on() { return on; }, get able() { return !!AC; }, get ctx() { return ctx; } };
};
if (typeof module !== 'undefined') module.exports = { orchestra, createSound };
