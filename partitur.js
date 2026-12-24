// Partitur: schreibt die Sinfonie als MusicXML, so wie sie Sibelius, Dorico, MuseScore und der Notensetzer dieser Seite lesen.
if (typeof module !== 'undefined') { globalThis.Song ??= require('./song.js'); globalThis.Satz ??= require('./satz.js'); globalThis.Sinfonie ??= require('./sinfonie.js'); }
const Partitur = (() => {
  const { mod, pc, nat, lof } = Satz, { MET } = Song, { LV } = Sinfonie;
  // Stimmen in Partiturordnung. w: notiert minus klingend [Linien, Halbtöne]; o: ohne Vorzeichen am Schlüssel (Hörner, Trompeten, Pauken, wie im Orchester üblich)
  const TEILE = [
    ['pc', 'Piccolo', 'Picc.', ['pc'], 'G', { w: [-7, -12], mp: 73 }], ['fl', '2 Flöten', 'Fl.', ['fl1', 'fl2'], 'G', { mp: 74 }], ['ob', '2 Oboen', 'Ob.', ['ob1', 'ob2'], 'G', { mp: 69 }], ['eh', 'Englischhorn', 'E. H.', ['eh'], 'G', { w: [4, 7], mp: 70 }], ['kl', '2 Klarinetten in B', 'Kl.', ['kl1', 'kl2'], 'G', { w: [1, 2], mp: 72 }], ['fg', '2 Fagotte', 'Fg.', ['fg1', 'fg2'], 'F', { mp: 71 }],
    ['ha', 'Hörner in F 1.2', 'Hr. 1.2', ['hn1', 'hn2'], 'G', { w: [4, 7], o: 1, mp: 61 }], ['hb', 'Hörner in F 3.4', 'Hr. 3.4', ['hn3', 'hn4'], 'G', { w: [4, 7], o: 1, mp: 61 }], ['tp', '2 Trompeten in B', 'Trp.', ['tp1', 'tp2'], 'G', { w: [1, 2], o: 1, mp: 57 }], ['ps', '2 Posaunen', 'Pos.', ['ps1', 'ps2'], 'F', { mp: 58 }], ['pb', 'Bassposaune, Tuba', 'Bpos. Tb.', ['ps3', 'tb'], 'F', { mp: 59 }],
    ['pk', 'Pauken', 'Pk.', ['pk'], 'F', { o: 1, mp: 48 }], ['s1', 'Schlagzeug 1', 'Schl. 1', ['s1'], 'P', {}], ['s2', 'Schlagzeug 2', 'Schl. 2', ['s2'], 'P', {}], ['s3', 'Große Trommel', 'Gr. Tr.', ['s3'], 'P', {}], ['gl', 'Glockenspiel', 'Glsp.', ['gl'], 'G', { w: [-14, -24], mp: 10 }], ['rg', 'Röhrenglocken', 'Rgl.', ['rg'], 'G', { mp: 15 }], ['ce', 'Celesta', 'Cel.', ['ce'], 'G', { w: [-7, -12], mp: 9 }], ['hf', 'Harfe', 'Hf.', ['hr', 'hl'], 'H', { mp: 47 }],
    ['so', 'Sopran', 'S', ['so'], 'G', { ch: 1, mp: 53 }], ['al', 'Alt', 'A', ['al'], 'G', { ch: 1, mp: 53 }], ['te', 'Tenor', 'T', ['te'], 'G8', { ch: 1, mp: 53 }], ['ba', 'Bass', 'B', ['ba'], 'F', { ch: 1, mp: 53 }],
    ['vs', 'Violine solo', 'Vl. solo', ['vs'], 'G', { mp: 41 }], ['v1', 'Violine I', 'Vl. I', ['vl1'], 'G', { mp: 49 }], ['v2', 'Violine II', 'Vl. II', ['vl2'], 'G', { mp: 49 }], ['va', 'Viola', 'Va.', ['va'], 'C', { mp: 42 }], ['cs', 'Violoncello solo', 'Vc. solo', ['cs'], 'F', { mp: 43 }], ['vc', 'Violoncello', 'Vc.', ['vc'], 'F', { mp: 43 }], ['kb', 'Kontrabass', 'Kb.', ['kb'], 'F', { w: [7, 12], mp: 44 }]
  ].map(([id, n, kz, tr, cl, o]) => ({ id, n, kz, tr, cl, w: [0, 0], ...o }));
  const name = M => M.no ? M.no + '. ' + M.titel : M.titel;
  const GRUPPE = [['pc', 'fg'], ['ha', 'pb'], ['so', 'ba'], ['vs', 'kb']], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const SCHL = { 80: 'Triangel (gedämpft)', 81: 'Triangel', 38: 'Kleine Trommel', 36: 'Große Trommel', 57: 'Becken', 93: 'Becken hängend', 52: 'Tamtam', 76: 'Holzblock hoch', 77: 'Holzblock tief', 56: 'Kuhglocke', 54: 'Tamburin', 84: 'Glöckchenbaum' };
  const PLATZ = { 81: ['G', 4], 80: ['G', 4], 56: ['G', 4], 76: ['G', 4], 84: ['G', 4], 77: ['C', 4], 52: ['C', 4] }, platz = d => PLATZ[d] || ['E', 4];
  const TYP = [[288, 'whole', 1], [192, 'whole', 0], [144, 'half', 1], [96, 'half', 0], [72, 'quarter', 1], [48, 'quarter', 0], [36, 'eighth', 1], [24, 'eighth', 0], [18, '16th', 1], [12, '16th', 0], [6, '32nd', 0]], TRI = [[32, 'quarter'], [16, 'eighth'], [8, '16th']], WEIT = [[128, 'whole', 0], [96, 'half', 1], [64, 'half', 0], [48, 'quarter', 1], [32, 'quarter', 0], [24, 'eighth', 1], [16, 'eighth', 0], [8, '16th', 0]], BALKEN = { eighth: 1, '16th': 2, '32nd': 3 }, STEP = 'CDEFGAB';
  const gruppen = met => { let a = 0; return MET[met].grp.map(g => { const x = [a, a + g * 12]; a += g * 12; return x; }); };

  // Triolen über zwei oder vier Viertel: Wo eine Triolennote über den Schlag hinausreicht, gehört sie in eine weitere Klammer
  function fenster(evs, tk) {
    const K = [...new Set(evs.flatMap(e => [e.t - tk.t, e.t + e.l - tk.t]))].filter(x => x > 0 && x < tk.l), F = []; if (!K.some(x => x % 6)) return F;
    const frei = (a, b) => b <= tk.l && !evs.some(e => { const x = e.t - tk.t, z = x + e.l; return x < a && z > a && z % 6 || x < b && z > b && x % 6; });
    for (const x of K) { if (!(x % 6) || F.some(([a, b]) => x > a && x < b)) continue; for (const w of [48, 96, 192]) { const a = [Math.floor(x / w) * w, Math.floor((x - 48) / w) * w + 48].find(a => a >= 0 && x > a && x < a + w && frei(a, a + w)); if (a !== undefined) { if (w > 48) F.push([a, a + w]); break; } } }
    return F.concat(ntolen(evs, tk, F));
  }
  // Quintolen und Septolen: fünf oder sieben gleich weite Plätze in einem Achtel, Viertel oder einer Halben
  function ntolen(evs, tk, F) {
    const K = [...new Set(evs.flatMap(e => [e.t - tk.t, e.t + e.l - tk.t]))].filter(x => x >= 0 && x <= tk.l), o = [];
    for (const x of K) { if (!(x % 6) || !(x % 8) || F.concat(o).some(([a, b]) => x > a && x < b)) continue; for (const w of [48, 96, 24, 192]) { const a = Math.floor(x / w) * w; if (a + w > tk.l || !K.includes(a) && evs.some(e => e.t - tk.t < a && e.t + e.l - tk.t > a)) continue; const q = K.filter(y => y > a && y < a + w), n = [5, 7].find(n => q.every(y => { const k = (y - a) * n / w; return Math.abs(k - Math.round(k)) * w / n < .76; })); if (n && q.length > 1) { o.push([a, a + w, n]); break; } } }
    return o;
  }
  const WIE = { '2/2': '4/4', '2/4': '4/4', '3/2': '4/4', '6/4': '4/4', '7/4': '4/4' }; // diese Taktarten teilen lange Töne wie der Viervierteltakt
  // Notenwerte finden: Ein langer Ton wird so geteilt, dass die Schläge des Takts sichtbar bleiben
  function teile(p, l, met, rest, F = []) {
    const bar = MET[met].bar * 12, o = []; if (rest && p === 0 && l === bar) return [{ l, voll: 1 }]; let G = gruppen(met); if (WIE[met]) { met = WIE[met]; G = Array.from({ length: bar / 48 }, (_, i) => [i * 48, i * 48 + 48]); }
    while (l > 0) {
      const W = F.find(([a, b]) => p >= a && p < b); if (W && W[2]) { const [a, b, n] = W, u = (b - a) / n, i = Math.round((p - a) / u), j = Math.min(n, Math.max(i + 1, Math.round((Math.min(p + l, b) - a) / u))), g = { 24: 5, 48: 4, 96: 3, 192: 2 }[b - a]; let d = [4, 3, 2, 1].find(d => d <= j - i && !(rest && d === 3)), z = Math.min(p + l, i + d >= j ? p + l : 1e9, b, a + Math.round((i + d) * u)); if (i + d >= n) z = Math.min(b, p + l); o.push({ l: z - p, ty: ['whole', 'half', 'quarter', 'eighth', '16th', '32nd'][g - (d >= 4 ? 2 : d > 1 ? 1 : 0)], dot: d === 3 ? 1 : 0, tri: 1, tm: [n, 4] }); l -= z - p; p = z; continue; }
      if (W) { const x = WEIT.find(([d, , dot]) => d <= l && p + d <= W[1] && !(rest && dot)) || WEIT[7]; o.push({ l: x[0], ty: x[1], dot: x[2], tri: 1 }); p += x[0]; l -= x[0]; continue; }
      if (p % 6 || l % 6 || (p % 12 && p % 18 && l > 12 && p % 6)) { const x = TRI.find(([d]) => d <= l && (p % 48) + d <= 48 && (p % 48) % d === 0 || d === 8 && d <= l) || TRI[2]; o.push({ l: x[0], ty: x[1], dot: 0, tri: 1 }); p += x[0]; l -= x[0]; continue; }
      const g = G.find(([a, b]) => p >= a && p < b) || G[G.length - 1], q = p - g[0], w = g[1] - g[0], comp = w === 72;
      const ok = d => { const e = p + d; if (d === bar) return p === 0; if (e > g[1]) { if (rest && met !== '4/4' && met !== '3/4' && !(comp && q === 0)) return false; if (q === 0) { if (!G.some(x => x[1] === e)) return met === '4/4' && !rest && d === 72 && p % 96 === 0; if (met === '4/4') return rest ? p % d === 0 : p % 96 === 0 || p === 48; if (met === '3/4') return !rest || p === 0 && d !== 96; return !comp || d === 144 && p % 144 === 0; } return !rest && !comp && d === 48 && q === 24 && (met !== '4/4' || p % 96 === 24) && G.some(x => x[0] === g[1] && x[1] - x[0] === 48) || !rest && !comp && d === 72 && q === 24 && met === '4/4' && p % 96 === 24; }
        if (rest) return comp ? d === 72 ? q === 0 : d === 48 ? q === 0 : q % d === 0 && d !== 36 && d !== 18 : q % d === 0 && d !== 36 && d !== 18; return comp ? (d === 48 ? q === 0 || q === 24 : d === 36 ? q % 12 === 0 && (q % 24 === 0) : d === 24 ? q % 12 === 0 : true) : d === 24 ? q === 0 || q === 12 || q === 24 : d === 36 ? q <= 12 : true; };
      const x = TYP.find(([d]) => d <= l && ok(d)) || [6, '32nd', 0]; o.push({ l: x[0], ty: x[1], dot: x[2] }); p += x[0]; l -= x[0];
    }
    return o;
  }
  const kvor = k => { const o = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < Math.abs(k); i++) o[k > 0 ? [3, 0, 4, 1, 5, 2, 6][i] : [6, 2, 5, 1, 4, 0, 3][i]] = Math.sign(k); return o; };
  const VORZ = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };

  // Notierte Stimme: Töne eines Takts in Akkorde und Pausen zerlegen
  function stimme(evs, tk) { const o = [], F = o.F = fenster(evs, tk); let p = 0; for (const e of evs) { const a = Math.max(e.t, tk.t) - tk.t, z = Math.min(e.t + e.l, tk.t + tk.l) - tk.t; if (a > p) teile(p, a - p, tk.met, 1, F).forEach(x => { o.push({ ...x, p, rest: 1 }); p += x.l; }); if (z <= p) continue; const st = Math.max(a, p), T = teile(st, z - st, tk.met, 0, F); T.forEach((x, i) => { o.push({ ...x, p, e, erst: i === 0 && e.t >= tk.t, letzt: i === T.length - 1 && e.t + e.l <= tk.t + tk.l }); p += x.l; }); } if (p < tk.l) teile(p, tk.l - p, tk.met, 1, F).forEach(x => { o.push({ ...x, p, rest: 1 }); p += x.l; }); return o; }
  function balken(v, tk) { // je Schlaggruppe, in Vierteltakten Achtel zu viert
    const G = tk.met === '4/4' ? (() => { const g = gruppen('4/4'), o = []; for (const [a, b] of [[0, 96], [96, 192]]) v.some(x => x.p >= a && x.p < b && (x.l < 24 || x.tri || x.rest && x.l < 48 || x.l % 24)) ? o.push(...g.filter(x => x[0] >= a && x[0] < b)) : o.push([a, b]); return o; })() : gruppen(tk.met);
    for (const [a, b] of G) { let run = []; const flush = () => { if (run.length > 1) for (let lv = 1; lv < 4; lv++) run.forEach((x, i) => { if (BALKEN[x.ty] < lv) return; const l = i && BALKEN[run[i - 1].ty] >= lv, r = i + 1 < run.length && BALKEN[run[i + 1].ty] >= lv; (x.bm ||= []).push(l && r ? 'continue' : l ? 'end' : r ? 'begin' : i ? 'backward hook' : 'forward hook'); }); run = []; }; for (const x of v) if (x.p >= a && x.p < b) { if (x.rest || !BALKEN[x.ty]) flush(); else run.push(x); } flush(); }
    const F = v.F || []; for (const [a, b] of [...F, ...Array.from({ length: Math.ceil(tk.l / 48) }, (_, i) => [i * 48, i * 48 + 48])]) { const q = v.filter(x => x.tri && x.p >= a && x.p < b && (F.some(f => f[0] === a && f[1] === b) || !F.some(([c, d]) => x.p >= c && x.p < d))); if (q.length) { q[0].ts = 1; q[q.length - 1].te = 1; if (b - a === 48 && q.filter(x => x.l === 8).length > 3) q.forEach(x => x.tm ||= [6, 4]); } }
  }
  const gleich = (a, b) => a.length === b.length && a.every((x, i) => x.t === b[i].t && x.l === b[i].l && (x.a || '').replace(/[()]/g, '') === (b[i].a || '').replace(/[()]/g, ''));

  // Dynamik je Stimme: Zeichen beim Einsatz und bei jedem neuen Abschnitt, dazwischen Gabeln
  function dynamik(M, evs) {
    const o = []; let last = 0, end = -1e9; const add = (t, v) => { const r = Math.max(1, Math.min(8, Math.round(v))); if (r !== last || t - end > 384) o.push({ t, x: LV[r] }); last = r; };
    for (const C of M.teile) { const a = evs.filter(e => e.s === C.t0); if (!a.length) continue; const off = a[0].off || 0; add(a[0].t, C.lev(a[0].t - C.t0) + off); end = a[a.length - 1].t + a[a.length - 1].l;
      for (let i = 1; i < C.L.length; i++) { const [t1, v1] = C.L[i - 1], [t2, v2] = C.L[i]; if (Math.abs(v2 - v1) < .75) continue; const q = a.filter(e => e.t >= t1 - 12 && e.t < t2); if (!q.length) continue; const s = Math.max(t1, q[0].t), z = Math.min(t2, Math.max(...q.map(e => e.t + e.l))); if (z - s >= 48) { o.push(z - s > 4 * C.B ? { t: s, w: v2 > v1 ? 'poco a poco cresc.' : 'poco a poco dim.' } : { t: s, g: v2 > v1 ? 'crescendo' : 'diminuendo', z }); const nx = a.find(e => e.t >= t2 - 1); if (nx) add(nx.t, C.lev(nx.t - C.t0) + off); else last = Math.max(1, Math.min(8, Math.round(v2 + off))); } } }
    return o;
  }
  // Vorzeichen am Schlüssel und Transposition einer Stimme in einem Takt
  function schluessel(T, M, tk) { const natur = T.id === 'ha' && M.naturhorn, W = natur ? M.naturhorn.w : T.w; if (T.cl === 'P' || T.o || natur || tk.k === null) return { kn: 0, w: W }; const w = T.w[1] % 12 && tk.k + lof(28 + T.w[0], 60 + T.w[1]) > 6 ? [T.w[0] + 1, T.w[1]] : W; return { kn: tk.k + (T.w[1] % 12 ? lof(28 + w[0], 60 + w[1]) : 0), w }; }
  const spielt = (T, M) => T.tr.some(t => (M.spuren[t] || []).length);
  // Studierzeichen und Tempoangaben eines Takts
  const buchst = i => i > 26 ? 'A' + String.fromCharCode(64 + i - 26) : String.fromCharCode(64 + i);
  // Nacharbeit am MEI, bevor Verovio es setzt: Tonartwechsel stehen im MusicXML-Import nur im obersten System, und Tempoangaben verschwinden,
  // wenn das oberste System leer ist. Darum bekommt jedes System seine Tonart, und eine unsichtbare Zeile ganz oben trägt Tempo und Studierzeichen.
  function mei(text, M) {
    const N = TEILE.filter(T => spielt(T, M)), W = M.takte.filter((t, i) => i && t.k !== M.takte[i - 1].k), i = text.indexOf('<section'); let n = 0, b = 0;
    let kopf = text.slice(0, i), rest = text.slice(i).replace(/<scoreDef[^>]*>(?:(?!<\/scoreDef>)[\s\S])*<\/scoreDef>/g, x => { if (!x.includes('<keySig') || !W[n]) return x; const tk = W[n++]; let z = 0; return x.replace(/<keySig[^>]*(?:\/>|>\s*<\/keySig>)/, '').replace('</scoreDef>', '<staffGrp>' + N.flatMap(T => { const k = schluessel(T, M, tk).kn; return Array.from({ length: T.cl === 'H' ? 2 : 1 }, () => `<staffDef n="${++z}" lines="${T.cl === 'P' ? 1 : 5}"><keySig sig="${k ? Math.abs(k) + (k > 0 ? 's' : 'f') : 0}"/></staffDef>`); }).join('') + '</staffGrp></scoreDef>'); });
    kopf = kopf.replace(/(<staffGrp[^>]*>)/, '$1<staffDef n="99" lines="1" lines.visible="false"><clef shape="G" line="2" visible="false"/></staffDef>');
    rest = rest.replace(/<measure([^>]*)>([\s\S]*?)<\/measure>/g, (x, at, inn) => { const tk = M.takte[b++]; if (!tk) return x; const zi = M.marken.indexOf(tk.t); let d = '';
      if (zi > 0) d += `<reh staff="99" tstamp="0" place="above"><rend rend="box">${buchst(zi)}</rend></reh>`;
      M.tempo.filter(q => q.t >= tk.t && q.t < tk.t + tk.l && !q.halt && (q.tx || q.q)).forEach(q => { const f = dreier(tk.met) ? 1.5 : 1, num = q.q ? Math.round(q.q / f) : 0, tx = esc(q.tx || '') + (num ? `${q.tx ? ' ' : ''}(♩${f > 1 ? '.' : ''} = ${num})` : ''); d += `<tempo staff="99" tstamp="${1 + (q.t - tk.t) / 48}" place="above">${q.t2 ? `<rend fontstyle="italic" fontweight="normal">${tx}</rend>` : tx}</tempo>`; });
      return `<measure${at.replace(/xml:id="[^"]*"/, `xml:id="m${b - 1}"`)}><staff n="99" xml:id="zeile${b - 1}"><layer n="1"><note dur="4" pname="e" oct="4" head.visible="false" stem.visible="false"/></layer></staff>${inn}${d}</measure>`; });
    return kopf + rest; }
  // Die Striche der unsichtbaren Zeile aus dem fertigen Bild nehmen
  function saeubern(svg) {
    for (let a; (a = svg.search(/<g id="zeile\d+" class="staff"/)) >= 0;) { const re = /<g\b[^>]*?(\/?)>|<\/g>/g; re.lastIndex = a; let tief = 0, m; while ((m = re.exec(svg))) { if (m[0] === '</g>') tief--; else if (!m[1]) tief++; if (!tief) break; } if (!m) break; svg = svg.slice(0, a) + svg.slice(re.lastIndex); }
    return svg.split(/(?=<g[^>]*class="system")/).map(x => { const m = x.match(/class="system">\s*<path d="M\d+ (\d+) L\d+ \d+"/); if (!m) return x; const y = m[1]; let nx = 1e9;
      x = x.replace(/<g[^>]*class="barLine[\s\S]*?<\/g>/g, g => g.replace(/\s*<path d="M\d+ (\d+) L\d+ \d+"[^>]*\/>/g, (p, a) => { if (a === y) return ''; nx = Math.min(nx, +a); return p; }));
      return nx < 1e9 ? x.replace(m[0], m[0].replace(` ${y} L`, ` ${nx} L`)) : x; }).join('');
  }
  const dreier = m => MET[m].grp.every(g => g === 6), NOTENWERT = m => dreier(m) ? ['quarter', 1, 1.5] : ['quarter', 0, 1];

  function schreibe(S, o = {}) {
    const saetze = (o.satz === undefined ? S.saetze : [S.saetze[o.satz]]).filter(M => !M.fehlt), nur = o.teile || (o.knapp ? TEILE.filter(T => saetze.some(M => spielt(T, M))) : TEILE), x = [];
    x.push('<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n<score-partwise version="4.0">');
    x.push(`<work><work-title>${esc(S.titel)}</work-title></work>${o.satz !== undefined ? `<movement-title>${esc(name(saetze[0]))}</movement-title>` : ''}<identification><creator type="composer">${esc(S.von)}</creator>${S.recht ? `<rights>${esc(S.recht)}</rights>` : ''}<encoding><software>Lebende Insel</software><supports element="accidental" type="yes"/><supports element="beam" type="yes"/><supports element="stem" type="no"/></encoding></identification>`);
    if (!o.bild) x.push('<defaults><scaling><millimeters>4.4</millimeters><tenths>40</tenths></scaling><page-layout><page-height>3818</page-height><page-width>2700</page-width><page-margins type="both"><left-margin>160</left-margin><right-margin>110</right-margin><top-margin>120</top-margin><bottom-margin>110</bottom-margin></page-margins></page-layout></defaults>');
    x.push('<part-list>'); const offen = {};
    nur.forEach((T, i) => { const g = GRUPPE.findIndex(([a, b]) => { const r = TEILE.slice(TEILE.findIndex(q => q.id === a), TEILE.findIndex(q => q.id === b) + 1).filter(q => nur.includes(q)); return r.length > 1 && r[0] === T; }); if (g >= 0) { x.push(`<part-group number="${g + 1}" type="start"><group-symbol>bracket</group-symbol><group-barline>yes</group-barline></part-group>`); offen[g] = 1; }
      const id = 'P' + (TEILE.indexOf(T) + 1); x.push(`<score-part id="${id}"><part-name>${esc(T.n)}</part-name><part-abbreviation>${esc(T.kz)}</part-abbreviation>`);
      if (T.cl === 'P') { const D = Object.keys(SCHL).filter(d => saetze.some(M => (M.spuren[T.id] || []).some(e => +e.d === +d))); (D.length ? D : [38]).forEach(d => x.push(`<score-instrument id="${id}-I${d}"><instrument-name>${SCHL[d]}</instrument-name></score-instrument>`)); (D.length ? D : [38]).forEach(d => x.push(`<midi-instrument id="${id}-I${d}"><midi-channel>10</midi-channel><midi-program>49</midi-program><midi-unpitched>${(+d === 93 ? 59 : +d) + 1}</midi-unpitched></midi-instrument>`)); }
      else x.push(`<score-instrument id="${id}-I1"><instrument-name>${esc(T.n)}</instrument-name></score-instrument><midi-instrument id="${id}-I1"><midi-channel>${i % 15 + (i % 15 > 8 ? 2 : 1)}</midi-channel><midi-program>${T.mp}</midi-program></midi-instrument>`); x.push('</score-part>');
      GRUPPE.forEach(([a, b], g) => { const r = TEILE.slice(TEILE.findIndex(q => q.id === a), TEILE.findIndex(q => q.id === b) + 1).filter(q => nur.includes(q)); if (offen[g] && r[r.length - 1] === T) { x.push(`<part-group number="${g + 1}" type="stop"/>`); offen[g] = 0; } }); });
    x.push('</part-list>');
    nur.forEach((T, ti) => { x.push(`<part id="P${TEILE.indexOf(T) + 1}">`); let nr = 0;
      saetze.forEach((M, mi) => { x.push(...stimmeSatz(T, M, ti === 0, mi, S, o)); }); x.push('</part>'); });
    x.push('</score-partwise>'); return x.join('\n');
  }

  function stimmeSatz(T, M, oben, mi, S, o) {
    const x = [], harfe = T.cl === 'H', spuren = T.tr.map(t => (M.spuren[t] || []).slice().sort((a, b) => a.t - b.t)), all = spuren.flat().sort((a, b) => a.t - b.t), natur = T.id === 'ha' && M.naturhorn;
    const W = natur ? M.naturhorn.w : T.w, dyn = T.cl === 'P' ? dynamik(M, all) : dynamik(M, harfe ? all : spuren[0].length ? spuren[0].concat(spuren[1] && !spuren[0].length ? spuren[1] : []) : all), TI = 'P' + (TEILE.indexOf(T) + 1);
    let key = null, met = null, clef = T.cl === 'H' ? null : T.cl, tec = '', wer = '', schl = {}, vorher = {}, st = {}, geste = {}, trans = null, bogen = {}, sl = {};
    const CL = { G: ['G', 2], G8: ['G', 2, -1], F: ['F', 4], C: ['C', 3], T: ['C', 4], P: ['percussion', 2] }, wahl = tk => { if (!['F', 'C', 'G'].includes(T.cl) || T.id === 'pk' || natur) return clef; const q = all.filter(e => e.t < tk.t + tk.l && e.t + e.l > tk.t && e.p.length); if (!q.length) return clef; const m = q.reduce((s, e) => s + e.p[0][1] + W[1], 0) / q.length, hi = Math.max(...q.map(e => e.p[0][1] + W[1])); if (T.cl === 'F') return clef === 'F' ? (m > 63 || hi > 68 ? (T.id === 'kb' || m > 70 ? 'G' : 'T') : 'F') : clef === 'T' ? (m < 57 ? 'F' : m > 72 ? 'G' : 'T') : (m < 57 ? 'F' : m < 64 ? 'T' : 'G'); if (T.cl === 'C') return clef === 'C' ? (m > 75 ? 'G' : 'C') : (m < 70 ? 'C' : 'G'); return clef; };
    const dirT = (inner, place = 'above', staff = '') => `<direction placement="${place}"><direction-type>${inner}</direction-type>${staff}</direction>`;
    let kurz = 0; M.takte.forEach((tk, bi) => { // kurz zählt die Auftakte, die einen eigenen kurzen Takt haben
      x.push(`<measure ${tk.v ? `number="${bi ? 'X' + (kurz + 1) : 0}" implicit="yes"` : `number="${bi + 1 - kurz}"`}${o.bild ? ` id="${'m' + bi}"` : ''}>`); if (bi === 0 && !o.bild) x.push(`<print${mi ? ' new-page="yes"' : ''}/>`); else if (M.zeilen && M.zeilen.includes(tk.t)) x.push('<print new-system="yes"/>');
      const neuK = bi === 0 || M.takte[bi - 1].k !== tk.k, { kn, w } = schluessel(T, M, tk), nc = wahl(tk), at = [];
      if (bi === 0) at.push('<divisions>48</divisions>'); if (key !== kn || neuK) at.push(`<key${T.cl === 'P' ? ' print-object="no"' : ''}><fifths>${kn}</fifths></key>`); if (met !== tk.met) at.push(`<time><beats>${Song.zaehler(tk.met)[0]}</beats><beat-type>${Song.zaehler(tk.met)[1]}</beat-type></time>`);
      if (bi === 0 && harfe) at.push('<staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>'); else if (bi === 0 || nc !== clef) { const c = CL[nc]; at.push(`<clef><sign>${c[0]}</sign>${c[0] === 'percussion' ? '' : `<line>${c[1]}</line>`}${c[2] ? `<clef-octave-change>${c[2]}</clef-octave-change>` : ''}</clef>`); }
      if (bi === 0 && T.cl === 'P') at.push('<staff-details><staff-lines>1</staff-lines></staff-details>'); const tr = w.join(); if ((w[1] && trans !== tr) || (bi === 0 && mi && !w[1] && T.w[1])) { const oc = Math.trunc(-w[1] / 12), rest = w[1] % 12 ? 0 : 1; at.push(rest ? `<transpose><diatonic>0</diatonic><chromatic>0</chromatic><octave-change>${-w[1] / 12}</octave-change></transpose>` : `<transpose><diatonic>${-w[0]}</diatonic><chromatic>${-w[1]}</chromatic></transpose>`); }
      if (at.length) x.push(`<attributes>${at.join('')}</attributes>`); if (key !== kn) vorher = {}; key = kn; met = tk.met; clef = nc; trans = tr;
      const dirs = []; if (oben && !o.bild) {
        if (bi === 0 && o.satz === undefined && S.saetze.length > 1) dirs.push([0, dirT(`<words font-size="16" font-weight="bold">${esc(name(M))}</words>`)]);
        const zi = M.marken.indexOf(tk.t); if (zi > 0) dirs.push([0, dirT(`<rehearsal>${buchst(zi)}</rehearsal>`)]);
        M.tempo.filter(q => q.t >= tk.t && q.t < tk.t + tk.l && !q.halt && (q.tx || q.q)).forEach(q => { const [bu, d, f] = NOTENWERT(tk.met), num = q.q ? Math.round(q.q / f) : 0; dirs.push([q.t - tk.t, `<direction placement="above">${q.tx ? `<direction-type><words font-weight="${q.t2 ? 'normal' : 'bold'}"${q.t2 ? ' font-style="italic"' : ''}>${esc(q.tx)}</words></direction-type>` : ''}${num ? `<direction-type><metronome parentheses="yes"><beat-unit>${bu}</beat-unit>${d ? '<beat-unit-dot/>' : ''}<per-minute>${num}</per-minute></metronome></direction-type>` : ''}${q.q ? `<sound tempo="${Math.round(q.q)}"/>` : ''}</direction>`]); });
        if (!o.ohneText) M.cues.filter(q => q.t >= tk.t && q.t < tk.t + tk.l && q.kurz).forEach(q => dirs.push([q.t - tk.t, dirT(`<words font-style="italic" font-size="9">${esc(q.kurz)}</words>`)]));
      }
      const stimmen = []; // [{ v: Stimme, s: System, ev, hals, zeig }]
      const inT = spuren.map(s => s.filter(e => e.t < tk.t + tk.l && e.t + e.l > tk.t));
      if (harfe) { stimmen.push({ v: 1, s: 1, ev: inT[0], src: 0 }, { v: 5, s: 2, ev: inT[1], src: 1 }); }
      else if (T.tr.length === 1) stimmen.push({ v: 1, ev: inT[0], src: 0 });
      else { const [a, b] = inT, uni = a.length && gleich(a, b) && a.every((e, i) => e.p[0][1] === b[i].p[0][1]); let neu = wer;
        if (!b.length && a.length) { stimmen.push({ v: 1, ev: a, src: 0 }); neu = '1.'; } else if (!a.length && b.length) { stimmen.push({ v: 1, ev: b, src: 1 }); neu = '2.'; } else if (uni) { stimmen.push({ v: 1, ev: a, src: 0 }); neu = 'zu 2'; }
        else if (a.length && gleich(a, b)) { stimmen.push({ v: 1, ev: a.map((e, i) => ({ ...e, id: e, p: [...e.p, ...b[i].p] })), src: 0 }); neu = ''; } else if (a.length) { stimmen.push({ v: 1, ev: a, src: 0, hals: 'up' }, { v: 2, ev: b, src: 1, hals: 'down' }); neu = ''; } else stimmen.push({ v: 1, ev: [], src: 0 });
        if (neu !== wer && neu && (a.length || b.length)) { const e = (a.length ? a : b)[0]; if (e.t >= tk.t) { dirs.push([e.t - tk.t, dirT(`<words>${T.id === 'pb' ? { '1.': 'Pos.', '2.': 'Tb.', 'zu 2': 'zu 2' }[neu] : neu}</words>`)]); wer = neu; } } else if (a.length || b.length) wer = neu; }
      dyn.filter(d => d.t >= tk.t && d.t < tk.t + tk.l).forEach(d => dirs.push([d.t - tk.t, dirT(d.x ? `<dynamics><${d.x}/></dynamics>` : d.w ? `<words font-style="italic">${d.w}</words>` : `<wedge type="${d.g}" number="1"/>`, T.ch ? 'above' : 'below', harfe ? '<staff>1</staff>' : '')])); dyn.filter(d => d.g && d.z > tk.t && d.z <= tk.t + tk.l).forEach(d => dirs.push([Math.min(d.z - tk.t, tk.l), dirT('<wedge type="stop" number="1"/>', T.ch ? 'above' : 'below', harfe ? '<staff>1</staff>' : ''), 1]));
      all.forEach(e => { if (e.t < tk.t || e.t >= tk.t + tk.l) return; const k = e.k === 'tr' ? (tec === 'pz' ? 'ar' : tec) : e.k || (tec === 'pz' ? 'ar' : tec === 'so' ? 'se' : ''); if (T.cl !== 'P' && k !== tec && (k || tec)) { const t = { pz: 'pizz.', ar: 'arco', so: tec === 'pz' ? 'arco, con sord.' : 'con sord.', se: 'senza sord.', na: '' }[k]; if (t) dirs.push([e.t - tk.t, dirT(`<words font-style="italic">${t}</words>`)]); tec = k === 'se' || k === 'ar' ? '' : k; } if (e.tx) dirs.push([e.t - tk.t, dirT(`<words font-style="italic">${esc(e.tx)}</words>`)]); if (T.cl === 'P' && T.id !== 's3') { const alt = schl[e.d], ort = platz(e.d).join(''); if (alt === undefined || e.t - alt > 4 * tk.l || schl[ort] !== e.d) dirs.push([e.t - tk.t, dirT(`<words>${SCHL[e.d]}</words>`, ort === 'C4' && !o.bild ? 'below' : 'above')]); schl[e.d] = e.t + e.l; schl[ort] = e.d; } });
      M.texte.filter(q => q.t >= tk.t && q.t < tk.t + tk.l && (q.tr ? T.tr.includes(q.tr) : oben)).forEach(q => dirs.push([q.t - tk.t, dirT(`<words font-style="italic">${esc(q.x)}</words>`)]));
      dirs.sort((a, b) => a[0] - b[0] || (a[2] || 0) - (b[2] || 0)); st = {}; const heute = {}; let d0 = 0;
      stimmen.forEach((V, vi) => { if (vi) x.push(`<backup><duration>${tk.l}</duration></backup>`); const ganz = tk.v ? { ...tk, t: tk.t - tk.v, l: tk.l + tk.v } : tk; let L = stimme(V.ev, ganz); balken(L, ganz); if (tk.v) L = L.filter(n => n.p >= tk.v).map(n => { n.p -= tk.v; return n; });
        for (const n of L) { while (!vi && d0 < dirs.length && (dirs[d0][0] <= n.p)) x.push(dirs[d0++][1]); while (!vi && d0 < dirs.length && dirs[d0][0] < n.p + n.l) { const off = dirs[d0][0] - n.p; x.push(dirs[d0++][1].replace('</direction-type>', '</direction-type>').replace(/<\/direction>$/, '').replace(/(<\/direction-type>)(?![\s\S]*<\/direction-type>)/, `$1<offset>${off}</offset>`) + '</direction>'); }
          x.push(...note(n, V, T, w, kn, tk, { st, vorher, heute, geste, sl, TI, harfe, bild: o.bild })); } });
      while (d0 < dirs.length) x.push(dirs[d0++][1]); vorher = heute;
      if (bi === M.takte.length - 1) x.push('<barline location="right"><bar-style>light-heavy</bar-style></barline>'); else if (M.takte[bi + 1].met !== tk.met || M.takte[bi + 1].k !== tk.k || M.zeilen && M.zeilen.includes(M.takte[bi + 1].t)) x.push('<barline location="right"><bar-style>light-light</bar-style></barline>'); x.push('</measure>'); if (tk.v) kurz++;
    }); return x;
  }

  let lauf = 0;
  function note(n, V, T, w, kn, tk, X) {
    const dur = `<duration>${n.l}</duration>`, vo = `<voice>${V.v}</voice>`, ty = n.voll ? '' : `<type>${n.ty}</type>${n.dot ? '<dot/>' : ''}`, tm = n.tri && !n.voll ? '<time-modification><actual-notes>' + (n.tm ? n.tm[0] : 3) + '</actual-notes><normal-notes>' + (n.tm ? n.tm[1] : 2) + '</normal-notes></time-modification>' : '', sy = V.s ? `<staff>${V.s}</staff>` : '', bm = (n.bm || []).map((b, i) => `<beam number="${i + 1}">${b}</beam>`).join(''), tup = (n.ts ? '<tuplet type="start" bracket="yes" number="1"/>' : '') + (n.te ? '<tuplet type="stop" number="1"/>' : '');
    if (n.rest) return [`<note><rest${n.voll ? ' measure="yes"' : ''}/>${dur}${vo}${ty}${tm}${sy}${tup ? `<notations>${tup}</notations>` : ''}</note>`];
    const e = n.e, a = e.a || '', kv = kvor(kn), slot = V.src + (X.harfe ? 5 : 0), out = [];
    const P = T.cl === 'P' ? [null] : e.p.slice().sort((p, q) => p[1] - q[1]);
    P.forEach((p, i) => {
      let h = (X.bild ? `<note id="n${tk.t + n.p}-${n.l}-${lauf++}">` : '<note>') + (i ? '<chord/>' : ''), acc = ''; if (T.cl === 'P') h += `<unpitched><display-step>${platz(e.d)[0]}</display-step><display-octave>${platz(e.d)[1]}</display-octave></unpitched>`;
      else { const ln = p[0] + w[0], m = p[1] + w[1], alt = m - nat(ln), s = mod(ln, 7), pf = p[3] || 0; h += `<pitch><step>${STEP[s]}</step>${alt || pf ? `<alter>${alt + pf * .5}</alter>` : ''}<octave>${Math.floor(ln / 7)}</octave></pitch>`; const key = V.s + ':' + ln, is = X.st[key] ?? kv[s], now = pf ? alt + '/' + pf : alt;
        if (n.erst) { if (is !== now) { acc = pf ? `<accidental>${{ '-1': 'flat', 0: 'natural', 1: 'sharp' }[alt] || 'natural'}-${pf < 0 ? 'down' : 'up'}</accidental>` : `<accidental>${VORZ[alt]}</accidental>`; X.st[key] = now; } else if (X.vorher[key] !== undefined && X.vorher[key] !== now && X.st[key] === undefined) { acc = `<accidental cautionary="yes">${VORZ[alt] || 'natural'}</accidental>`; X.st[key] = now; } if (now !== kv[s]) X.heute[key] = now; } }
      const tieIn = !n.erst, tieOut = !n.letzt; h += dur + (T.cl === 'P' ? '' : (tieIn ? '<tie type="stop"/>' : '') + (tieOut ? '<tie type="start"/>' : '')) + (T.cl === 'P' ? `<instrument id="${X.TI}-I${e.d}"/>` : '') + vo + ty + acc + tm + (V.hals ? `<stem>${V.hals}</stem>` : '') + (T.cl === 'P' && [57, 93, 81, 80, 52].includes(e.d) ? '<notehead>x</notehead>' : '') + sy + (i ? '' : bm);
      let nt = ''; if (T.cl !== 'P') nt += (tieIn ? '<tied type="stop"/>' : '') + (tieOut ? '<tied type="start"/>' : '');
      if (!i) { if (n.letzt && a.includes(')') && X.sl[slot]) { nt += `<slur type="stop" number="${slot % 5 + 1}"/>`; X.sl[slot] = 0; } if (n.erst && a.includes('(')) { nt += `<slur type="start" number="${slot % 5 + 1}"/>`; X.sl[slot] = 1; } nt += tup;
        if (X.geste[slot] && n.erst) { nt += `<slide type="stop" number="1"/>`; X.geste[slot] = 0; } if (a.includes('g') && n.letzt) { nt += '<slide type="start" line-type="solid" number="1"/>'; X.geste[slot] = 1; }
        if (a.includes('z')) nt += '<ornaments><tremolo type="single">3</tremolo></ornaments>'; if (n.erst) { const A = (a.includes('^') ? '<strong-accent type="up"/>' : '') + (a.includes('>') ? '<accent/>' : '') + (a.includes('.') ? '<staccato/>' : '') + (a.includes('-') ? '<tenuto/>' : ''); if (A) nt += `<articulations>${A}</articulations>`; } if (n.letzt && a.includes(',')) nt += '<articulations><breath-mark>comma</breath-mark></articulations>'; if (n.letzt && a.includes('f')) nt += '<fermata type="upright"/>'; }
      if (n.erst && a.includes('r')) nt += '<arpeggiate/>'; if (nt) h += `<notations>${nt}</notations>`;
      if (!i && e.ly && n.erst) h += (Array.isArray(e.ly) ? e.ly : [e.ly]).map((y, q) => y ? `<lyric number="${q + 1}"><syllabic>${y.h}</syllabic><text>${esc(y.s)}</text></lyric>` : '').join(''); out.push(h + '</note>');
    }); return out;
  }
  return { TEILE, SCHL, name, schreibe, mei, saeubern, spielt, schluessel, teile, stimme, dynamik };
})();
if (typeof module !== 'undefined') module.exports = Partitur;
