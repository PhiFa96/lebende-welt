// Flaschenpost: liest eine Melodie aus dem Notenprogramm (MusicXML, auch gepackt) und macht daraus zweierlei:
// das Original, das Note für Note erhalten bleibt, und die Fassung, die ein Dorf daraus singen kann.
// Zeit beim Lesen in Ticks (48 je Viertel), danach wie in song.js in Sechzehnteln; Triolen sind Bruchteile davon.
if (typeof module !== 'undefined') globalThis.Song ??= require('./song.js');
const Flasche = (() => {
  const { MET, MODE, ROOT, mod, haelt } = Song, NAT = [0, 2, 4, 5, 7, 9, 11], LEITER = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const MAX = 32, DORF = 16; // so viele Takte passen in die Flasche, und so viele merkt sich ein Dorf
  const fehler = x => Object.assign(new Error(x), { klar: 1 }), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rund12 = x => Math.round(x * 12) / 12, sum = b => b.reduce((s, x) => s + x[1], 0);

  // ---------- Datei öffnen ----------
  function text(b) { // Bytes → Text, auch wenn das Notenprogramm in UTF-16 schreibt
    const u = new Uint8Array(b), art = u[0] === 0xFE && u[1] === 0xFF ? 'utf-16be' : u[0] === 0xFF && u[1] === 0xFE ? 'utf-16le' : u[0] === 0 && u[1] === 0x3C ? 'utf-16be' : u[0] === 0x3C && u[1] === 0 ? 'utf-16le' : /encoding\s*=\s*["'](iso-8859-1|windows-1252)/i.test(String.fromCharCode(...u.slice(0, 120))) ? 'windows-1252' : 'utf-8';
    return new TextDecoder(art).decode(u);
  }
  // Eine .mxl-Datei ist ein ZIP. Gelesen wird das Inhaltsverzeichnis am Ende, dann die eine Datei, auf die es ankommt
  async function auspacken(b) {
    const u = new Uint8Array(b), d = new DataView(u.buffer, u.byteOffset, u.byteLength); let e = u.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw fehler('Das Archiv ist unvollständig. Speichere die Datei im Notenprogramm noch einmal.');
    const L = {}; let p = d.getUint32(e + 16, true); for (let i = d.getUint16(e + 10, true); i-- && p + 46 <= u.length && d.getUint32(p, true) === 0x02014b50;) { const n = d.getUint16(p + 28, true); L[new TextDecoder().decode(u.subarray(p + 46, p + 46 + n))] = { art: d.getUint16(p + 10, true), l: d.getUint32(p + 20, true), voll: d.getUint32(p + 24, true), at: d.getUint32(p + 42, true) }; p += 46 + n + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
    const hol = async n => { const z = L[n]; if (z.voll > 4e7) throw fehler('Die Datei ist zu groß für eine Flasche.'); const a = z.at + 30 + d.getUint16(z.at + 26, true) + d.getUint16(z.at + 28, true), roh = u.slice(a, a + z.l); if (!z.art) return text(roh.buffer);
      if (z.art !== 8 || typeof DecompressionStream === 'undefined') throw fehler('Dieser Browser kann gepackte Noten nicht öffnen. Speichere im Notenprogramm als „MusicXML, unkomprimiert“.');
      return text(await new Response(new Blob([roh]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };
    let ziel = null; if (L['META-INF/container.xml']) { const m = (await hol('META-INF/container.xml')).match(/full-path\s*=\s*["']([^"']+)/); if (m) ziel = baum('<x a="' + m[1] + '"/>').c[0].a.a; } if (!L[ziel]) ziel = Object.keys(L).find(n => /\.(musicxml|xml)$/i.test(n) && !/^(META-INF|__MACOSX)\//.test(n)); if (!ziel) throw fehler('In diesem Archiv liegen keine Noten.'); return hol(ziel);
  }
  async function oeffne(b, name = '') {
    const u = new Uint8Array(b); if (!u.length) throw fehler('Die Datei ist leer.'); if (u.length > 2e7) throw fehler('Die Datei ist zu groß für eine Flasche.');
    if (u[0] === 0x50 && u[1] === 0x4B) return lies(await auspacken(b)); const x = text(b); if (/<score-(partwise|timewise)[\s>]/.test(x)) return lies(x);
    throw fehler(/\.sib$/i.test(name) || /SIBELIUS/.test(x.slice(0, 40)) ? 'Das ist eine Sibelius-Datei. Exportiere sie dort über „Datei > Exportieren > MusicXML“ und nimm die neue Datei.' : /\.(mscz|mscx|dorico|musx)$/i.test(name) ? 'Dieses Format versteht nur das Notenprogramm selbst. Exportiere dort als MusicXML und nimm die neue Datei.' : /\.midi?$/i.test(name) || /^MThd/.test(x) ? 'MIDI kennt keine Tonarten und keinen Text. Exportiere im Notenprogramm als MusicXML.' : 'Darin finde ich keine Noten. Gebraucht wird eine MusicXML-Datei (.musicxml, .xml oder .mxl).');
  }

  // ---------- MusicXML lesen ----------
  const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' }, klar = s => s.includes('&') ? s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|\w{1,8});/gi, (m, e) => { if (e[0] !== '#') return ENT[e] ?? m; const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }) : s;
  function baum(x) { // kleiner XML-Leser: Knoten { n Name, a Eigenschaften, c Kinder, t Text }
    const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<!DOCTYPE[^>[]*(?:\[[^\]]*\]\s*)?>|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g, W = { n: '', a: {}, c: [], t: '' }, st = [W]; let m;
    while ((m = re.exec(x))) { const o = st[st.length - 1]; if (m[1] !== undefined) o.t += m[1]; else if (m[6] !== undefined) { if (o.c.length === 0 || m[6].trim()) o.t += klar(m[6]); } else if (m[3]) { if (m[2]) { if (st.length > 1) st.pop(); } else { const a = {}; for (const q of m[4].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[q[1]] = klar(q[2] ?? q[3]); const k = { n: m[3], a, c: [], t: '' }; o.c.push(k); if (!m[5]) st.push(k); } } }
    return W;
  }
  const kind = (o, n) => o && o.c.find(x => x.n === n), kinder = (o, n) => o ? o.c.filter(x => x.n === n) : [], wort = (o, n) => { const k = n ? kind(o, n) : o; return k ? k.t.replace(/\s+/g, ' ').trim() : ''; }, zahl = (o, n, d = 0) => { const x = parseFloat(wort(o, n)); return Number.isFinite(x) ? x : d; };
  const LEER = /^(ohne titel|untitled( score)?|unbenannt.*|partitur|full score|score|titel|title|komponist(in)?|composer|arranger|music21( fragment)?|\[.*\])$/i, name = (s, n) => { s = s.replace(/[{}|<>]/g, '').replace(/\s+/g, ' ').trim(); return LEER.test(s) ? '' : s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n / 2 ? s.lastIndexOf(' ', n) : n).trim() + ' …' : s; };

  // Ergebnis: { titel, von, q Viertel je Minute, takte: [{ t, l, met, fi, mode, nr, auf }], stimmen: [{ name, noten: [{ t, l, n Linie, m Tonhöhe, ly }], … }], extra }
  function lies(x) {
    let W = baum(x).c.find(k => /^score-(partwise|timewise)$/.test(k.n)); if (!W) throw fehler('Darin finde ich keine Noten.');
    if (W.n === 'score-timewise') { const P = new Map(); kinder(W, 'measure').forEach(M => kinder(M, 'part').forEach(p => { if (!P.has(p.a.id)) P.set(p.a.id, { n: 'part', a: p.a, c: [], t: '' }); P.get(p.a.id).c.push({ ...p, n: 'measure', a: M.a }); })); W = { ...W, c: W.c.filter(k => k.n !== 'measure').concat([...P.values()]) }; }
    const wer = kind(W, 'identification'), titel = name(wort(kind(W, 'work'), 'work-title'), 40) || name(wort(W, 'movement-title'), 40), von = name(wort(kinder(wer, 'creator').find(k => k.a.type === 'composer') || null), 30);
    const NAMEN = {}; kinder(kind(W, 'part-list'), 'score-part').forEach(k => NAMEN[k.a.id] = name(wort(k, 'part-name'), 40) || 'Stimme'); const teile = kinder(W, 'part'), takte = [], stimmen = [], extra = new Set(); let q = 0; if (!teile.length) throw fehler('In dieser Datei steht keine einzige Stimme.');
    const N = Math.max(...teile.map(P => kinder(P, 'measure').length)), laenge = Array(N).fill(0), kopf = Array.from({ length: N }, () => ({})), roh = [];
    teile.forEach((P, pi) => {
      let div = 1, tr = [0, 0], fi = 0, mode = '', met = '4/4'; const V = new Map();
      kinder(P, 'measure').forEach((M, i) => {
        let pos = 0, max = 0, onset = 0;
        for (const k of M.c) {
          if (k.n === 'attributes') {
            div = zahl(k, 'divisions', div) || 1; const T = kind(k, 'time'), K = kind(k, 'key'), X = kinder(k, 'transpose')[0];
            if (X) tr = [zahl(X, 'diatonic') + 7 * zahl(X, 'octave-change'), zahl(X, 'chromatic') + 12 * zahl(X, 'octave-change')];
            if (T && kind(T, 'beats')) { const z = wort(T, 'beats').split('+').reduce((s, a) => s + (parseInt(a) || 0), 0); met = z + '/' + (parseInt(wort(T, 'beat-type')) || 4); }
            if (K && kind(K, 'fifths')) { const f = zahl(K, 'fifths'), d = X || !T ? 0 : 0; fi = f + d; mode = wort(K, 'mode').toLowerCase(); }
          } else if (k.n === 'direction' || k.n === 'sound') {
            const s = k.n === 'sound' ? k : kind(k, 'sound'), t = s && parseFloat(s.a.tempo); if (!q && t > 0) q = t;
            if (!q) for (const D of kinder(k, 'direction-type')) { const m = kind(D, 'metronome'), z = m && zahl(m, 'per-minute'); if (z > 0) { const e = { whole: 4, half: 2, quarter: 1, eighth: .5, '16th': .25 }[wort(m, 'beat-unit')] || 1; q = z * e * (kind(m, 'beat-unit-dot') ? 1.5 : 1); } }
          } else if (k.n === 'backup') pos = Math.max(0, pos - zahl(k, 'duration') / div * 48); else if (k.n === 'forward') pos += zahl(k, 'duration') / div * 48;
          else if (k.n === 'barline') { if (kind(k, 'repeat') || kind(k, 'ending')) extra.add('wdh'); }
          else if (k.n === 'note') {
            if (kind(k, 'grace')) { extra.add('vorschlag'); continue; } const l = Math.round(zahl(k, 'duration') / div * 48), ak = !!kind(k, 'chord'), t = ak ? onset : pos; if (!ak) { onset = pos; pos += zahl(k, 'duration') / div * 48; max = Math.max(max, pos); }
            const pi2 = kind(k, 'pitch'); if (!pi2 || kind(k, 'cue') || l <= 0) continue; const s = wort(k, 'staff') || '1', key = s + '/' + (wort(k, 'voice') || '1'); if (!V.has(key)) V.set(key, []); const alt = zahl(pi2, 'alter'), li = LEITER[wort(pi2, 'step')]; if (li === undefined) continue; if (alt % 1) extra.add('viertel');
            const n = zahl(pi2, 'octave', 4) * 7 + li, m = 12 * (zahl(pi2, 'octave', 4) + 1) + NAT[li] + Math.round(alt), a = V.get(key), ly = kinder(k, 'lyric').sort((u, v) => (parseInt(u.a.number) || 1) - (parseInt(v.a.number) || 1))[0], silbe = ly && wort(ly, 'text');
            const e = { i, t: Math.round(t), l, n: n + tr[0], m: m + tr[1], bis: kinder(k, 'tie').some(z => z.a.type === 'stop'), ly: silbe ? [silbe, { begin: 1, middle: 2, end: 3 }[wort(ly, 'syllabic')] || 0] : null };
            const alt2 = a[a.length - 1]; if (ak && alt2 && alt2.i === i && alt2.t === e.t) { extra.add('akkord'); if (e.m > alt2.m) a[a.length - 1] = { ...e, ly: alt2.ly }; } else a.push(e); if (kind(kind(k, 'notations'), 'glissando') || kind(kind(k, 'notations'), 'slide')) extra.add('gliss');
          }
          max = Math.max(max, pos);
        }
        laenge[i] = Math.max(laenge[i], Math.round(max)); if (!pi) kopf[i] = { met, nr: M.a.number, impl: M.a.implicit === 'yes' }; if (kopf[i].fi === undefined || pi === 0) { const f = fi + 7 * tr[1] - 12 * tr[0]; kopf[i].fi = f; kopf[i].mode = mode; }
      });
      const hand = new Set([...V.keys()].map(k => k.split('/')[0])).size; [...V.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(([key, noten]) => { const [s, v] = key.split('/'), mehr = [...V.keys()].filter(k => k.split('/')[0] === s).length > 1; roh.push({ pi, name: NAMEN[P.a.id] + (hand > 1 ? s === '1' ? ', obere Zeile' : s === '2' ? ', untere Zeile' : ', Zeile ' + s : '') + (mehr ? ', Stimme ' + v : ''), noten }); });
    });
    // Taktgitter: Auftakt erkennen, zerteilte Takte (etwa an Wiederholungszeichen) wieder zusammensetzen
    let t = 0, offen = null; const start = []; for (let i = 0; i < N; i++) {
      const [a, b] = (kopf[i].met || '4/4').split('/').map(Number), voll = a * 192 / b, l = laenge[i] || voll; start[i] = t;
      if (!i && l < voll && N > 1) takte.push({ t, l, voll, auf: 1, ...kopf[i] }); else if (offen && l < voll && offen.l + l <= voll && offen.met === kopf[i].met) { offen.l += l; if (offen.l === voll) offen = null; } else { const T = { t, l, voll, ...kopf[i] }; takte.push(T); offen = l < voll ? T : null; } t += l;
    }
    roh.forEach(S => { const o = []; for (const e of S.noten) { const x = { t: start[e.i] + e.t, l: e.l, n: e.n, m: e.m, ly: e.ly }, v = o[o.length - 1]; if (v && (x.t < v.t + v.l || x.t - v.t - v.l <= 2)) v.l = x.t - v.t; if (v && v.l <= 0) o.pop(); if (e.bis && v && v.t + v.l === x.t && v.m === x.m) v.l += x.l; else o.push(x); } if (o.length > 2) stimmen.push({ name: S.name, pi: S.pi, noten: o, text: o.some(x => x.ly) }); });
    if (!stimmen.length) throw fehler('Darin finde ich keine Melodie. Es müssen wenigstens drei Töne sein.');
    const namen = {}; stimmen.forEach(S => { namen[S.name] = (namen[S.name] || 0) + 1; if (namen[S.name] > 1) S.name += ' (' + namen[S.name] + ')'; }); let beste = 0; stimmen.forEach((S, i) => { if (S.text && !stimmen[beste].text) beste = i; });
    return { titel, von, q: Math.round(q), takte, stimmen, beste, extra: [...extra] };
  }

  // ---------- Ausschnitt ----------
  const SCHREIB = { '9/8': '9/8_3', '4/8': '2/4', '8/8': '4/4', '4/2': null }, takt = m => { const b = m in SCHREIB ? SCHREIB[m] : m; return MET[b] ? b : null; };
  // Welche Takte überhaupt klingen, und wie weit dieselbe Taktart reicht. Takte zählen ab 0, ein Auftakt gehört zum ersten vollen Takt
  function ausschnitt(D, si) {
    const S = D.stimmen[si], T = D.takte, klingt = i => S.noten.some(x => x.t < T[i].t + T[i].l && x.t + x.l > T[i].t); let a = T[0].auf ? 1 : 0; if (!(a && klingt(0))) while (a < T.length - 1 && !klingt(a)) a++; if (T.length === 1) a = 0;
    const strecke = von => { let z = von; while (z + 1 < T.length && T[z + 1].met === T[von].met) z++; while (z > von && !klingt(z)) z--; return z; }; let gut = a; while (gut < T.length && !takt(T[gut].met)) gut++; if (gut >= T.length) throw fehler(`Im ${T[a].met}-Takt kann hier niemand mitzählen. Es gehen 2/4, 3/4, 4/4, 5/4, 6/4, 7/4, 2/2, 3/2, 3/8, 5/8, 6/8, 7/8, 9/8 und 12/8.`);
    return { erst: T[0].auf ? 1 : 0, letzt: T.length - 1, von: gut, bis: Math.min(strecke(gut), gut + MAX - 1), strecke };
  }

  // ---------- Tonart ----------
  const KIRCHE = { lydian: 0, major: 1, ionian: 1, mixolydian: 2, dorian: 3, minor: 4, aeolian: 4, phrygian: 5, locrian: 5 };
  // Vorzeichen allein sagen nicht, wo eine Melodie zu Hause ist. Entscheidend sind Schluss, Anfang, lange Töne und ein erhöhter Leitton
  function tonarten(N, fi, mode) {
    const l = N.reduce((s, x) => s + x.l, 0) || 1, z = N[N.length - 1], a = N[0].l < 24 && N[1] ? N[1] : N[0];
    return MODE.map((M, q) => { const L = fi - M.q, r = ROOT.findIndex(x => x.q === L); if (r < 0) return null; const p = mod(ROOT[r].p, 12), T = [0, 2, 4].map(i => mod(p + M.s[i], 12)), pc = x => mod(x.m, 12);
      let c = [-2.5, 1.6, -1.4, -1, 1, -2.6][q] + (pc(z) === p ? 5 : T.includes(pc(z)) ? 1 : 0) + (pc(a) === p ? 1.5 : T.includes(pc(a)) ? .8 : 0) + N.reduce((s, x) => s + (T.includes(pc(x)) ? x.l : 0), 0) / l * 4; if (q > 2) c += Math.min(2, N.filter(x => pc(x) === mod(p - 1, 12)).length * .8);
      const k = KIRCHE[mode]; if (k === q) c += mode === 'major' || mode === 'minor' ? 2.5 : 9; return { r, q, c }; }).filter(Boolean).sort((a, b) => b.c - a.c);
  }
  // Tonhöhe → Stufe der Leiter, dazu ein Vorzeichen, wenn der Ton nicht hineingehört
  function stufe(x, G) { let best = null, bc = 9; for (const e of [0, -1, 1, -2, 2]) { const d = x.n - G.n + e, a = x.m - (G.m + 12 * Math.floor(d / 7) + G.s[mod(d, 7)]), c = Math.abs(a) * 1 + Math.abs(e) * .6 + (Math.abs(a) > 1 ? 9 : 0); if (c < bc) { bc = c; best = [d, a]; } } return best ? [best[0], best[1] > 0 ? '+' : best[1] < 0 ? '-' : ''] : [Math.round((x.m - G.m) * 7 / 12), '']; }

  // Das Original, wie es in der Flasche liegt: { b, n, u, m, r, s, …}. o: { si Stimme, von, bis, r, q Tonart nach Wunsch }
  function original(D, o) {
    const T = D.takte, S = D.stimmen[o.si], A = T[o.von], b = takt(A.met); if (!b) throw fehler(`Im ${A.met}-Takt kann hier niemand mitzählen.`); const auf = o.von === 1 && T[0].auf ? T[0] : null, a0 = A.t, B = MET[b].bar * 12, bis = Math.min(o.bis, o.von + MAX - 1);
    const Z = []; for (let i = o.von; i <= bis; i++) { if (T[i].met !== A.met) break; Z.push(T[i]); } const ende = Z[Z.length - 1], e = ende.t + ende.l, N = S.noten.filter(x => x.t < e && x.t + x.l > (auf ? auf.t : a0)).map(x => { const t = Math.max(x.t, auf ? auf.t : a0); return { ...x, t, l: Math.min(x.t + x.l, e) - t }; }); if (N.length < (o.frei ? 1 : 3)) throw fehler('In diesen Takten sind weniger als drei Töne. Nimm einen größeren Ausschnitt.');
    const TA = tonarten(N, A.fi, A.mode), w = o.r === undefined ? TA[0] : TA.find(x => x.r === o.r && x.q === o.q) || TA[0], mitte = N.reduce((s, x) => s + x.m * x.l, 0) / N.reduce((s, x) => s + x.l, 0), R = ROOT[w.r], ok = Math.round((mitte - 5 - 60 - R.p) / 12), G = { n: 28 + R.l + 7 * ok, m: 60 + R.p + 12 * ok, s: MODE[w.q].s };
    const zeile = (t0, len) => { const out = []; let p = t0; for (const x of N) { if (x.t + x.l <= t0 || x.t >= t0 + len) continue; const a = Math.max(x.t, t0), z = Math.min(x.t + x.l, t0 + len); if (a > p) out.push([null, (a - p) / 12]); const [d, f] = stufe(x, G), y = [d, (z - a) / 12]; if (f || x.ly || x.t < t0) y.push(f); if (x.ly && x.t >= t0) y[3] = x.ly; if (x.t < t0) { y[3] = null; y[4] = 1; } out.push(y); p = z; } if (p < t0 + len) out.push([null, (t0 + len - p) / 12]); return out; };
    const n = Z.map(x => zeile(x.t, x.l < B && x !== ende ? x.l : B)), u = auf ? zeile(auf.t, auf.l) : []; while (u.length && u[0][0] === null) u.shift(); if (auf && !u.some(x => x[0] !== null)) u.length = 0;
    const q = D.q || (/^(6|9|12)\/8/.test(b) || b === '3/8' ? 105 : b === '3/4' ? 120 : 100), text = woerter(n, u);
    return { b, n, u, m: w.q, r: w.r, s: Math.round(clamp(30000 / q, 90, 900)), hz: G.m, tonarten: TA.map(x => ({ r: x.r, q: x.q })), text, y: 0, c: '', t: text.join(' '), f: '' };
  }
  function woerter(n, u) { const o = []; [u || [], ...n].forEach(b => b.forEach(x => { if (!x[3]) return; const [s, h] = x[3]; if (h === 2 || h === 3) { if (o.length) o[o.length - 1] += s; else o.push(s); } else o.push(s); })); return o; }

  // ---------- Was das Dorf daraus macht ----------
  // Triolen und Zweiunddreißigstel werden gerade gesungen: Jede Gruppe behält ihre Länge, jeder Ton wenigstens ein Sechzehntel
  function gerade(b) {
    const o = []; let g = [], s = 0, neu = false; let weg = false; const flush = () => { if (!g.length) return; const G = Math.round(s); neu = true; while (g.length > G) if (g.splice(g.length > 2 ? 1 : g.length - 1, 1)[0][3]) weg = true; if (G) { const l = g.map(() => 1); let r = G - g.length; while (r-- > 0) { let k = 0, m = -1e9; g.forEach((x, i) => { const d = x[1] - l[i]; if (d > m + 1e-6) { m = d; k = i; } }); l[k]++; } g.forEach((x, i) => o.push([x[0], l[i], ...x.slice(2)])); } g = []; s = 0; };
    for (const x of b) { const ganz = Math.abs(x[1] - Math.round(x[1])) < 1e-6; if (ganz && !g.length) { o.push([x[0], Math.round(x[1]), ...x.slice(2)]); continue; } g.push(x); s = rund12(s + x[1]); if (Math.abs(s - Math.round(s)) < 1e-6) flush(); } if (g.length) { s = Math.ceil(s); flush(); } return { b: o, neu, weg };
  }
  // Gibt { v Fassung für song.js, hin: [Hinweise] }
  function dorf(o, k) {
    const hin = []; let n = o.n.map(b => b.map(x => x.slice())), u = (o.u || []).map(x => x.slice()), schief = false, stumm = false;
    if (n.length > DORF) { hin.push(`Mehr als ${DORF} Takte merkt sich hier niemand. Gesungen werden die ersten ${DORF}.`); n = n.slice(0, DORF); }
    n = n.map(b => { const g = gerade(b); if (g.neu) schief = true; if (g.weg) stumm = true; return g.b; }); { const g = gerade(u); if (g.neu) schief = true; if (g.weg) stumm = true; u = g.b; } if (schief) hin.push('Triolen und sehr schnelle Noten singt das Dorf gerade. Im Original bleiben sie, wie sie sind.');
    if (n.length < 6) { const a = n, m = Math.ceil(6 / a.length); n = Array.from({ length: m }, () => a.map(b => b.map(x => x.slice()))).flat(); hin.push(`Weil das Lied so kurz ist, singt man es ${m === 2 ? 'zweimal' : m === 3 ? 'dreimal' : m + '-mal'} hintereinander.`); }
    if (k) { const un = o.m > 2 ? 1 : 0; let weit = 0, z = 0; for (const b of [u, ...n]) for (const x of b) if (x[0] !== null) { const [d, c] = Song.bergwaerts(x[0], x[2], o.m, un); if (c > 60) weit++; z++; x[0] = d; x[2] = ''; } hin.push(`Die Schummerlinge singen nur, was der Berg kann: Jeder Ton rutscht auf den nächsten Teilton der ${un ? 'Untertonreihe' : 'Obertonreihe'}.${weit > z * .15 ? ' Deine Melodie wird man wiedererkennen, aber sie wird schielen.' : ''}`); }
    const hoch = k ? 11 : 12, tief = k ? -5 : -6; let eng = false; { const drau = s => [u, ...n].flat().reduce((c, x) => c + (x[0] !== null && (x[0] + s > hoch || x[0] + s < tief) ? x[1] : 0), 0), s = [0, 7, -7].map(s => [drau(s), s]).sort((a, b) => a[0] - b[0])[0][1]; if (s) for (const b of [u, ...n]) for (const x of b) if (x[0] !== null) x[0] += s; } for (const b of [u, ...n]) for (const x of b) if (x[0] !== null) { while (x[0] > hoch) { x[0] -= 7; eng = true; } while (x[0] < tief) { x[0] += 7; eng = true; } } if (eng) hin.push('Einzelne Töne liegen für das Dorf zu hoch oder zu tief. Es singt sie eine Oktave versetzt.');
    // Der Auftakt nimmt sich seine Zeit vom letzten Takt, sonst stolpert die nächste Strophe
    let ul = sum(u), z = n[n.length - 1]; const bar = MET[o.b].bar; if (ul >= bar) { u = []; ul = 0; } if (ul) { let zu = Math.max(0, sum(z) + ul - bar); while (zu > 0 && z.length) { const x = z[z.length - 1]; if (x[1] > zu) { x[1] -= zu; zu = 0; } else if (z.length > 1) { zu -= x[1]; z.pop(); } else break; } }
    let vor = null; for (const b of [u, ...n]) for (const x of b) { if (haelt(vor, x)) x[3] = null; else x.length = x[3] && !stumm ? 4 : x[2] ? 3 : 2; vor = x; }
    const t = zeilen(o, k ? 3 : 4); return { v: { n, u, m: k ? (o.m > 2 ? 1 : 0) : o.m, b: o.b, s: Math.round(clamp(o.s, 165, 430)) }, t, hin };
  }
  const KLEIN = /^(und|oder|der|die|das|den|dem|des|eine?[mnrs]?|im|ins?|am|ans?|auf|aus|zu[mr]?|vo[nmr]|mit|bei[m]?|für|ist|sind|war|wir|ich|du|er|sie|es|nicht|mein|dein|sein|ihr|so|wie|als|wenn|dass|sehr|the|an?|and|of|to|in|on|is|my|your)$/i;
  // Eigener Text: in Zeilen gebrochen, möglichst gleich lang und möglichst dort, wo ein Satzzeichen steht
  function zeilen(o, L) {
    const N = Math.min(o.n.length, DORF), W = []; [o.u || [], ...o.n.slice(0, N)].forEach((b, i) => { let p = 0; const B = sum(b) || 1; b.forEach(x => { if (x[3]) { const [s, h] = x[3], v = W[W.length - 1]; if ((h === 2 || h === 3) && v) v.w += s; else W.push({ w: s, t: i ? i - 1 + p / B : -.01 }); } p += x[1]; }); }); if (!W.length) return '';
    const wert = (i, l) => { const d = Math.abs(W[i].t - l * N / L) / (N / L), v = W[i - 1].w; return d * d - (/[,.;:!?–—]["“”»«)]*$/.test(v) ? .5 : 0) + (KLEIN.test(v) ? .4 : 0); }; let f = W.map(() => 1e9); f[0] = 0; const bk = [];
    for (let l = 1; l < L && l < W.length; l++) { const g = W.map(() => 1e9), k = W.map(() => 0); for (let i = l; i < W.length; i++) for (let j = l - 1; j < i; j++) { const c = f[j] + wert(i, l) + (i - j < 2 ? .6 : 0); if (c < g[i]) { g[i] = c; k[i] = j; } } bk.push(k); f = g; }
    if (W.length > L) f[W.length - 1] += .6; let i = f.indexOf(Math.min(...f)); const S = [i]; for (let l = bk.length - 1; l >= 0; l--) { i = bk[l][i]; S.unshift(i); } return S.map((a, n) => W.slice(a, S[n + 1] ?? W.length).map(x => x.w).join(' ').replace(/[{}|<>]/g, '')).join('|').slice(0, 420);
  }

  // ---------- Von Hand geschrieben ----------
  // Aus getippten Noten [{ m Tonhöhe oder null, l Ticks }] eine Datei machen, wie sie sonst aus dem Notenprogramm kommt
  function getippt(N, o) { // o: { met, fi, mode, auf Ticks Auftakt, q, titel }
    const kreuz = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], be = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6], sig = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < Math.abs(o.fi); i++) sig[o.fi > 0 ? [3, 0, 4, 1, 5, 2, 6][i] : [6, 2, 5, 1, 4, 0, 3][i]] = Math.sign(o.fi);
    const linie = m => { const pc = mod(m, 12), ok = Math.floor(m / 12) - 1, inn = NAT.findIndex((x, i) => mod(x + sig[i], 12) === pc); let l = inn >= 0 ? inn : NAT.indexOf(pc) >= 0 ? NAT.indexOf(pc) : (o.fi < 0 ? be : kreuz)[pc]; const a = m - (12 * (ok + 1) + NAT[l]); return (a > 6 ? ok + 1 : a < -6 ? ok - 1 : ok) * 7 + l; };
    const [a, b] = o.met.split('/').map(Number), voll = a * 192 / b, takte = [], noten = []; let t = 0; N.forEach(x => { if (x.m !== null) noten.push({ t, l: x.l, m: x.m, n: linie(x.m), ly: null }); t += x.l; }); let p = 0; if (o.auf) { takte.push({ t: 0, l: o.auf, voll, met: o.met, fi: o.fi, mode: o.mode || '', auf: 1 }); p = o.auf; } do { takte.push({ t: p, l: voll, voll, met: o.met, fi: o.fi, mode: o.mode || '' }); p += voll; } while (p < t);
    return { titel: o.titel || '', von: '', q: o.q || 0, takte, stimmen: [{ name: 'Von Hand', pi: 0, noten, text: false }], beste: 0, extra: [] };
  }
  const HINWEIS = { wdh: 'Wiederholungszeichen werden nicht ausgespielt. Die Takte stehen einfach hintereinander.', vorschlag: 'Vorschlagsnoten hat das Salzwasser aufgelöst.', viertel: 'Vierteltöne runde ich auf den nächsten Halbton.', akkord: 'Von Akkorden nehme ich den obersten Ton.', gliss: 'Glissandi werden zu einzelnen Tönen.' };
  // Eine Probeflasche, damit man es auch ohne Notenprogramm versuchen kann. Eigene Melodie
  const PROBE = () => { const P = [[76, 48], [74, 24], [71, 48], [67, 24], [69, 48], [71, 24], [72, 72], [71, 48], [69, 24], [67, 48], [64, 24], [66, 48], [67, 24], [69, 48], [71, 24], [76, 48], [74, 24], [71, 48], [67, 24], [69, 24], [71, 24], [72, 24], [76, 72], [74, 24], [72, 24], [71, 24], [69, 48], [66, 24], [64, 120]].map(([m, l]) => ({ m, l })); return getippt([{ m: 71, l: 24 }, ...P], { met: '6/8', fi: 1, mode: 'minor', auf: 24, q: 126, titel: 'Probeflasche' }); };

  return { MAX, DORF, oeffne, lies, baum, ausschnitt, original, dorf, tonarten, getippt, woerter, takt, HINWEIS, PROBE, sum };
})();
if (typeof module !== 'undefined') module.exports = Flasche;
