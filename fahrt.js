// Überfahrt: Wer Segel setzt, fährt selbst mit. Regie für das offene Meer aus hochsee.js: Einstellungen, Logbuch, Begegnungen und Stimmkarte.
// Das Lied des Dorfs, aus dem man kommt, fährt mit. Unterwegs rückt jeder seiner Töne ein Stück, bis er zu denen auf der anderen Insel passt.
const createFahrt = ({ el, snd, view, calm, stand, unterwegs, ankunft, nebel, landen }) => {
  const $ = id => document.getElementById(id), S = Sim, BODY = document.body, FARBEN = createView.COLORS, PI = Math.PI;
  const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u), sanft = (u, a, b) => weich(klemm((u - a) / (b - a))), misch = (a, b, u) => a + (b - a) * u, zug = (a, b, u) => a.map((x, i) => misch(x, b[i], u)), mod = (x, n) => ((x % n) + n) % n, gross = s => s[0].toUpperCase() + s.slice(1);
  const ZAHL = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn'], WIEVIELTER = ['Erster', 'Zweiter', 'Dritter', 'Vierter', 'Fünfter', 'Sechster', 'Siebter', 'Achter'];
  let L = null; const gesagt = new Set(), nimm = a => { let frei = a.filter(x => !gesagt.has(x)); if (!frei.length) { a.forEach(x => gesagt.delete(x)); frei = a; } const x = frei[Math.floor(Math.random() * frei.length)]; gesagt.add(x); return x; };

  // ---------- Logbuch ----------
  const LOG = {
    ab: v => [`Abreise aus ${v}. Jemand winkt. Vielleicht trocknet er auch nur die Hände.`, `${v} wird kleiner. Von dort aus werde ich es auch.`, 'Leinen los. Drei Leute haben geholfen, zwei davon an derselben Leine, in verschiedene Richtungen.', 'An Bord: Wasser, Brot und ein Topf Mut. Der Topf hat ein Loch.', 'Man hat mir ein Tuch mitgegeben, zum Winken, Weinen oder Abdichten.'],
    see: n => ['Wasser links, Wasser rechts. Die Karte stimmt also.', 'Heute eine Welle gesehen, die gestern schon da war.', 'Kein Land, kein Schiff, keine Meinung. Sehr erholsam.', 'Neben dem Boot springen Fische. Sie sehen nach, ob ich noch da bin.', 'Der Wind kommt aus allen Richtungen, die ich nicht brauche.', ...(n > 1 ? [`Das Segel ist aus den Resten von ${n < 13 ? ZAHL[n] : 'sehr vielen'} Dörfern genäht. Hier oben vertragen sie sich.`] : [])],
    abend: ['Die Sonne geht unter, wie jeden Tag ohne Probe.', 'Abendrot. Niemand da, dem ich es zeigen könnte, also sieht es für mich allein so aus.', 'Das Licht geht. Das Meer bleibt noch und räumt auf.'],
    nacht: ['Nachts sind alle Inseln gleich weit weg.', 'Unter dem Boot schläft etwas Großes. Ich summe nur noch.', 'Die Sterne stehen richtig. Niemand kümmert sich darum.', 'Nachts hört man das Holz arbeiten. Wenigstens einer.', 'Der Mond fährt mit. Ein Ziel hat er auch nicht angegeben.'],
    sturm: ['Sturm. Das Boot hält ihn für übertrieben.', 'Ich habe dem Meer in allen Punkten zugestimmt.', 'Die Wellen sind heute höher als nötig.', 'Alles festgebunden, auch mich. Den Knoten merke ich mir diesmal.'],
    neu: ['Land. Erst die Spitze, dann der Rest, wie bei einer schlechten Nachricht.', 'Land. Es hat mich vermutlich zuerst gesehen.'], bekannt: n => [`${n}. Es liegt noch da, wo ich es gelassen habe.`, `${n} in Sicht. Ich tue so, als käme ich zufällig vorbei.`], heim: ['Zu Hause. Es ist kleiner, als ich es unterwegs erzählt habe.', 'Zu Hause steigt Rauch auf. Also kocht jemand, oder es brennt.'],
    gegenwind: ['Gegenwind. Das Boot fährt, das Meer fährt mit.', 'Flaute, aber in die falsche Richtung.'], boje: ['Eine Boje. Sie markiert die Stelle, an der eine Boje liegt.', 'Eine Boje. Sie nickt zu allem.'], fass: ['Ein Fass mit einer Möwe darauf. Beide wirken beschäftigt.', 'Eine Möwe auf einem Fass. Ich habe Vorfahrt, sie hat Recht.'],
    ziege: ['Die Ziege war nicht eingeladen. Sie hat das Logbuch gefressen, es fehlen die Seiten eins bis neun.', 'Die Ziege steht seit Tagen auf derselben Stelle und hält das für Steuern.'], moewe: ['Seit Tagen fährt dieselbe Möwe mit. Sie sieht es umgekehrt.'], palme: ['Eine Palme im Topf fährt mit. Aus der Ferne hält man mich sicher für eine Insel.']
  };
  // Was mit den Tönen geschieht. a und b: wie viele das Lied vorher und nachher hat
  const WANDEL = { 2: 'Die Töne rücken auf gleiche Abstände. Es sind sehr große Abstände.', 3: 'Die Terzen hören auf zu schweben. Dafür soll es drüben einen Wolf geben.', 4: 'Die Quinten stehen jetzt ganz still. Die Terzen hat man nicht gefragt.', 5: 'Die Oktave ist über Bord gegangen. Niemand hat sie rufen hören.', 6: 'Die Terz weiß nicht mehr, ob sie traurig ist. Ich sage ihr nichts.', 7: 'Alles rückt auf gleiche Abstände. Es klingt ordentlich und ein wenig kühl.', 0: 'Die Töne rücken zurecht, bis alle Halbtöne gleich groß sind. Ganz rein ist danach keiner mehr, aber es beschwert sich auch keiner.', 1: 'Die Töne sortieren sich nach dem Berg. Sie kommen ihm alle von unten.' };
  const wandel = st => st.leer ? 'Hier draußen gibt es niemanden, nach dem man sich richten könnte. Die Töne treiben ein wenig ab.' : st.max < 1 ? st.k === 7 || st.von === 7 ? 'Zwölf Töne hier wie dort. Drüben zählt nur jemand mit.' : 'Drüben stimmt man wie hier. Das Lied langweilt sich und zählt Wellen.' : st.nb < st.na && st.k === 2 ? `${gross(ZAHL[st.na] || 'viele')} Töne sind losgefahren, ${ZAHL[st.nb]} werden ankommen. Der Rest teilt sich die Koje.` : WANDEL[st.k];

  // ---------- Stimmung ----------
  const NAME = (k, m) => ['zwölf gleiche Stufen', m ? 'Untertonreihe' : 'Obertonreihe', m ? 'fünf von sieben gleichen Stufen' : 'fünf gleiche Stufen', 'mitteltönig, mit Wolf', 'reine Quinten', 'dreizehn Stufen ohne Oktave', 'neutrale Terzen', 'zwölf Töne, jeder einmal'][k], MODI = { 0: [0, 1, 2, 3, 4, 5], 1: [0, 1], 2: [0, 1], 3: [0, 1], 4: [0, 1, 2], 5: [0, 1], 6: [2], 7: [0] };
  // Jeder Ton des Lieds und der nächste, den es drüben gibt, beide in Cent über dem Grundton. kB null: Dort draußen gibt es niemanden
  function stimme(mu, ver, kB) {
    const extra = mu.k === 5 ? Fern.DREI : 100, n = mu.k > 1 ? Fern.SYS[mu.k].n : 7, T = new Map(), wo = new Map(), P = Song.tonic(mu, ver);
    for (const [b, ns] of [[-1, ver.u || []], ...ver.n.map((x, i) => [i, x])]) ns.forEach((x, j) => { if (!Song.isN(x)) return; const c = Math.round((Song.pitch(mu, ver.m, x[0]) + (x[2] === '+' ? extra : x[2] === '-' ? -extra : 0)) * 10) / 10; if (!T.has(c)) T.set(c, { a: c, b: c, w: 0, d: x[0], n: mod(x[0], n) + 1, t: (mu.k === 7 ? `Ton ${mod(x[0], n) + 1}` : `${mod(x[0], n) + 1}. Stufe`) + (x[2] === '+' ? ' erhöht' : x[2] === '-' ? ' erniedrigt' : ''), z: x[2] === '+' || x[2] === '-' }); const q = T.get(c); q.w += x[1]; wo.set(b + ':' + j, q); });
    const Z = [...T.values()].sort((p, q) => p.a - q.a); Z.forEach((q, i) => { q.i = i; }); let mB = 0;
    if (kB !== null) { let best = 1e9; for (const m of MODI[kB]) { const B = { k: kB, r: 0 }, ziel = Z.map(q => Song.pitch(B, m, Fern.nah(B, m, q.a)[0])), e = Z.reduce((s, q, i) => s + q.w * Math.abs(ziel[i] - q.a), 0); if (e < best - .01) { best = e; mB = m; Z.forEach((q, i) => { q.b = ziel[i]; }); } } }
    const max = kB === null ? 38 : Math.max(0, ...Z.map(q => Math.abs(q.b - q.a))), g = max > 60 ? 1 : max > 30 ? 2 : max > 12 ? 5 : max > 1 ? 8 : 1, alle = Z.flatMap(q => [q.a, q.a + (q.b - q.a) * g]);
    return { Z, wo, P, mu, ver, k: kB, von: mu.k, leer: kB === null, max, g, na: Z.length, nb: new Set(Z.map(q => Math.round(q.b))).size, lo: Math.min(0, ...alle) - 70, hi: Math.max(...alle, 700) + 70, nA: NAME(mu.k, ver.m), nB: kB === null ? '' : NAME(kB, mB) };
  }
  const cent = (st, q, u) => st.leer ? q.a + Math.sin(u * 10 + q.i * 1.9) * 38 * sanft(u, .08, .7) : q.a + (q.b - q.a) * sanft(u, .12, .88);
  const eigen = m => { const x = Math.sin(m * 12.9898) * 43758.5453; return ((x - Math.floor(x)) * 2 - 1) * 34; }; // Verstimmung des Klaviers, je Taste eine andere

  // ---------- Stimmkarte: Fahrtenschreiber für ein Lied ----------
  const INK = a => `rgba(211,235,229,${a})`;
  function male() {
    const c = $('fC'), st = L.st; if (!st) return; const W = c.clientWidth, H = c.clientHeight, q = Math.min(2.5, devicePixelRatio || 1); if (!W || !H) return; if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); }
    const g = c.getContext('2d'), x0 = 24, x1 = W - 14, X = u => x0 + (x1 - x0) * u, Y = z => H - 15 - (z - st.lo) / (st.hi - st.lo) * (H - 30), y = (z, u) => Y(z.a + (cent(st, z, u) - z.a) * st.g), n = L.f.dau, u = L.u; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'butt';
    for (let i = 0; i < n; i++) { const a = X(i / n), b = X((i + 1) / n), da = klemm((X(u) - a) / (b - a)); for (const r of [2, H - 6]) { g.fillStyle = INK(.24); g.fillRect(a, r, b - a, 4); if (da) { g.fillStyle = i % 2 ? '#0c2f39' : INK(.95); g.fillRect(a, r, (b - a) * da, 4); if (i % 2) { g.fillStyle = INK(.95); g.fillRect(a, r, (b - a) * da, 1); g.fillRect(a, r + 3, (b - a) * da, 1); } } } } // Kartenrand: ein Feld ist ein Monat
    g.lineWidth = 1; g.strokeStyle = INK(.34); g.setLineDash([1, 5]); for (const z of st.Z) { g.beginPath(); g.moveTo(x0, Y(z.a)); g.lineTo(x1, Y(z.a)); g.stroke(); } g.setLineDash([]);
    for (const z of st.Z) { const heim = z.n === 1 && !z.z; g.beginPath(); g.moveTo(X(0), y(z, 0)); for (let a = .02; a < u; a += .02) g.lineTo(X(a), y(z, a)); g.lineTo(X(u), y(z, u)); g.lineWidth = heim ? 2.2 : 1.2; g.strokeStyle = INK(heim ? 1 : .72); g.stroke(); }
    g.lineCap = 'round'; g.lineWidth = 3.6; g.strokeStyle = '#ffd84d'; for (const s of L.spur) { const z = st.Z[s.i]; g.beginPath(); g.moveTo(X(s.u0), y(z, s.u0) + (s.v || 0)); g.lineTo(Math.max(X(s.u0) + .1, X(s.u1) - 1), y(z, s.u1) + (s.v || 0)); g.stroke(); }
    g.font = "500 13px 'Alegreya Sans',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; const frei = []; for (const z of st.Z.slice().sort((a, b) => (b.n === 1) - (a.n === 1) || b.w - a.w)) { const h = Y(z.a); if (z.z || frei.some(f => Math.abs(f - h) < 13)) continue; frei.push(h); g.fillStyle = INK(z.n === 1 ? 1 : .8); g.fillText(z.n, 11, h + .5); }
    // Das Boot hüpft auf der Melodie
    const ziel = L.ton ? y(L.ton, u) - 4 : Y(0) - 4; L.by = L.by === undefined ? ziel : L.by + (ziel - L.by) * .3; const bx = X(u), by = L.by; g.save(); g.translate(bx, by); g.rotate(klemm((ziel - by) * -.03, -.4, .4)); g.fillStyle = '#d92b3a'; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineTo(5.5, 5.5); g.lineTo(-5.5, 5.5); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -1.5); g.lineTo(0, -15); g.quadraticCurveTo(8.5, -8, 8, -1.5); g.fill(); g.beginPath(); g.moveTo(-1.8, -1.5); g.lineTo(-1.8, -11); g.lineTo(-7, -1.5); g.fill(); g.restore();
  }
  function ableser() { // die Zeile unter der Karte
    const z = L.ton, st = L.st; if (!st) return; const d = z ? Math.round(cent(st, z, L.u) - z.a + (z.vs || 0)) : 0, t = !z ? '' : d ? `${z.t}, ${Math.abs(d)} Cent ${d < 0 ? 'tiefer' : 'höher'}` : `${z.t}, wie beim Ablegen`; if (t && $('fR').firstChild.textContent !== t) $('fR').firstChild.textContent = t;
  }

  // ---------- Das Lied an Bord ----------
  // Fährt auf der Uhr des Klangs mit. Ist der Ton aus, läuft es stumm weiter, damit die Karte trotzdem etwas zu schreiben hat
  const INSTR = s => s === 'nacht' ? 'summen' : 'zieh', bei = t => { let i = L.i, x = L.t + t; while (i < L.plan.length - 1 && x > L.plan[i].d) x -= L.plan[i++].d; return L.plan[i].art; };
  function spiele() {
    const { mu, ver, P } = L.st, kl = L.klavier, tief = P > 63 ? 12 : 0, o = { id: kl ? 'klavier' : 'fahrt', mu, ver, manual: true, passes: 1 };
    if (kl) Object.assign(o, { nur: 'klavier', ort: 1, seite: 0, level: .5, je: e => ({ ...e, m: e.m + eigen(taste(e)) / 100, d: e.d * 1.15 }) });
    else Object.assign(o, { nur: 'zieh', level: .74, je: (e, s) => { const z = L && L.st && L.st.wo.get(e.b + ':' + e.j), u = L ? klemm(L.u + (L.haelt ? 0 : s / L.D)) : 0, i = L ? INSTR(bei(s)) : 'zieh'; return { ...e, i, y: 'm', n: 1, v: e.v * (i === 'summen' ? 1.7 : .8), m: e.m + (z ? (cent(L.st, z, u) - z.a) / 100 : 0) - (i === 'summen' ? tief : 0) }; } });
    if (snd.on) return void snd.start(o); const A = Song.perform(mu, ver, { nur: 'zieh', passes: 1 }); L.stumm = { ev: A.ev.filter(e => e.a), t: -.3, i: -1, len: A.len };
  }
  const klavier = () => { if (!L.st) return; L.klavier = 1; snd.weiter(.9, 0); L.stumm = null; L.wart = 1.2; }; // Es spielt das Lied von zu Hause, so gut es noch kann
  const taste = e => { const z = L && L.st.wo.get(e.b + ':' + e.j); return z ? z.d + 3 : 0; };
  function note(b, j, an) {
    const k = an ? b + ':' + j : '', z = k && L.st.wo.get(k), s = L.spur[L.spur.length - 1]; if (!z) { L.note = ''; return; } if (k === L.note && s) { s.u1 = L.u; return; } L.note = k; L.ton = z; z.vs = L.klavier ? eigen(z.d + 3) : 0; L.spur.push({ u0: L.u, u1: L.u, i: z.i, v: L.klavier ? -z.vs * .09 : 0 }); if (L.spur.length > 900) L.spur.shift(); if (L.klavier && L.q) L.q.g.taste(z.d + 3); ableser();
  }
  function lied(dt) {
    if (!L.st || L.ruhig) return; const q = snd.on ? snd.now() : null;
    if (snd.on) { L.stumm = null; if (!q) { note(-9, 0, false); if ((L.wart -= dt) < 0) { L.wart = L.klavier ? 3 : 1.7; spiele(); } } else if (q.manual) note(q.b, q.j, q.sung); return; }
    const s = L.stumm; if (!s) { if ((L.wart -= dt) < 0) { L.wart = 1.7; spiele(); } return; } s.t += dt; while (s.i + 1 < s.ev.length && s.ev[s.i + 1].t <= s.t) s.i++; const e = s.ev[s.i]; if (e) note(e.b, e.j, e.v > 0 && s.t < e.t + e.d + .05); if (s.t > s.len + .4) L.stumm = null;
  }

  // ---------- Was unterwegs vorbeikommt ----------
  function begegnung(f, m) {
    const A = Meer.zelle(m.seed, ...Meer.ort(f.von)), B = f.z, dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy || 1, N = [];
    for (let i = Math.min(A.cx, B.cx) - 1; i <= Math.max(A.cx, B.cx) + 1; i++) for (let j = Math.min(A.cy, B.cy) - 1; j <= Math.max(A.cy, B.cy) + 1; j++) { const z = Meer.zelle(m.seed, i, j); if (z.a !== null || z.id === f.nach || z.id === f.von || z.art === 'ende') continue; const u = klemm(((z.x - A.x) * dx + (z.y - A.y) * dy) / l2, .1, .9), d = Math.hypot(z.x - A.x - dx * u, z.y - A.y - dy * u); if (d < 64) N.push({ z, d, neu: !m.k[z.id] }); }
    N.sort((p, q) => q.neu - p.neu || p.d - q.d); const nah = s => (s.a === f.von) + (s.b === f.von) + (s.a === f.nach) + (s.b === f.nach), F = m.s.filter(s => s.n && s.t0 <= m.t + 1 && s.t1 >= m.t && s.c.k !== 'schlacht' && m.k[s.a] && m.k[s.b]).sort((p, q) => nah(q) - nah(p));
    if (N.length && (N[0].neu || !F.length || Math.random() < .4)) return { art: N[0].z.art, z: N[0].z, neu: N[0].neu }; if (F.length) return { schiff: F[0] }; return { art: Math.random() < .5 ? 'boje' : 'fass' };
  }
  const WINKEN = { geist: 'Sie winken zurück. Durch die Hände sieht man das Meer.', einsam: 'Er blättert um.', schiff: ['Sie winken zurück. Einer lässt dabei etwas fallen, wahrscheinlich die Fracht.', 'Drüben winken alle. Am Ruder steht gerade niemand.', 'Sie winken zurück, erst zögernd, dann mit beiden Armen.'] };
  function hin(q, laut = 1) { const g = q.g.position, o = L.H.ort, x = g.x - o.x, z = g.z - o.z, d = Math.hypot(x, z); return { d, nah: klemm(1.25 - d / 38) * laut, seite: klemm(x / Math.max(6, d), -1, 1) * (L.schau > 0 ? -1 : 1) * .8 }; } // L.schau: Kamera blickt zurück, dann ist Backbord rechts
  const TAKT = { turm: 3.1, boje: 2.4, leucht: 5.4, loch: 4.2, ende: .77, geist: 4.8, tuer: 3.8, einsam: 3.6, bank: 5, fass: 6, wal: 5.6, still: 3.7, flaschen: .62 };

  // ---------- Einstellungen ----------
  // an: Umbau beim Schnitt. bild(u, t): Licht setzen und Standort der Kamera zurückgeben, u läuft von 0 bis 1
  const licht = (tod, az, hoehe) => { const s = L.H.st, d = mod(tod, 1); s.tod = tod; s.az = az; s.hoehe = hoehe ?? (d > .25 && d < .785 ? Math.max(.07, Math.sin((d - .25) / .535 * PI) * .95) : .3); }, hoch = () => innerHeight > innerWidth;
  const SZENE = {
    ab: { d: 8.4, an() { L.tod = view.tod > .27 && view.tod < .74 ? view.tod : .3; const l = L.daheim = L.H.insel(L.w, L.v || { x: 14, z: 8 }); S.use(L.w); l.az = PI + .03; L.zeile = [[.9, LOG.ab(L.v ? L.v.n : L.w.name)]]; },
      bild(u, t) { licht(L.tod + t * .004, -.5); L.H.st.moewen = 1; L.H.st.see.copy(L.daheim.g.meer); L.schau = 1; L.daheim.d = 50 + t * 24; return hoch() ? zug([-3.0, 1.7, -5.4, -1.15, 1.7, 5], [-2.4, 2.4, -6.4, -1.0, 1.6, 5], weich(u)) : zug([-2.9, 1.6, -4.7, .7, 1.7, 5], [-2.3, 2.2, -5.4, .5, 1.6, 5], weich(u)); } },
    see: { d: 7.6, an() { L.schau = 0; L.zeile = [[.7, L.mit && Math.random() < .6 ? LOG[L.mit] : LOG.see(new Set(L.w.v.map(v => v.c)).size)]]; },
      bild(u) { licht(.58 + u * .05, -.9, .8); L.H.st.fische = 1; const h = hoch() ? 4.4 : 0; return zug([-10.4 - h, 2.3 + h * .1, 2.6, 0, 1.8, -.2 + h * .06], [-8.8 - h, 1.8 + h * .1, -1.4, .3, 1.8, -.4 + h * .08], u); } },
    sturm: { d: 7.4, an() { L.schau = 0; L.H.st.gewitter = 1; L.zeile = [[.9, LOG.sturm]]; },
      bild(u, t) { licht(.5, .8, .5); L.H.st.sturm = klemm(t / 1.1); const h = hoch() ? 4 : 0; return zug([-8.6 - h, 2.6 + h * .14, 4.6, 0, 1.8, -1 + h * .22], [-7.4 - h, 2.1 + h * .14, 2.2, .4, 1.9, -1 + h * .22], u); } },
    fund: { d: 13, an() {
      const b = L.fund = begegnung(L.f, L.m), H = L.H; L.schau = 0;
      if (b.schiff) { const s = b.schiff, a = L.m.k[s.a].a, q = L.q = H.schiff(a, a > 1 ? FARBEN.slice(1 + a * 5, 6 + a * 5) : FARBEN.slice(0, 7), -7.6, -62, 2.6); q.r = 9; q.winkt = 'schiff'; L.zeile = [[2, [`Auf Gegenkurs: die „${s.n}“ aus ${L.m.k[s.a].n}, unterwegs nach ${L.m.k[s.b].n}, ${Meer.FRACHT[s.c.k] || 'mit unbekannter Fracht'}.`]]]; }
      else { const q = L.q = H.ding(b.art, -20, -60), r = q.r = q.g.ruhig || 8; q.x = H.ort.x - (3.6 + r * .52); q.z = H.ort.z - 46; q.a = .5; q.art = b.art; if (q.g.winkt || b.art === 'einsam') q.winkt = b.art; L.zeile = [[1.8, b.z ? [[b.z.n, b.z.t]] : LOG[b.art]]]; if (b.art === 'klavier') klavier(); }
      L.ding = .6; },
      bild(u, t, dt) { // erst kommt es voraus an Backbord näher, dann blickt man ihm nach
        licht(.66 + u * .08, .55, misch(.5, .2, u)); const q = L.q, H = L.H, x = q.x - H.ort.x, z = q.z - H.ort.z, nahe = klemm(1 - Math.abs(z + 2) / 15); if (!q.schiff) H.ort.v = misch(5, 2.4, weich(nahe)); if (!q.schiff) q.a += dt * .03;
        if (z < -4.5) { L.schau = 0; const k = klemm((z + 46) / 42), r = q.r; return zug([-1.6, 3, 6.6, -2.6, 1.4, -8], [1.1 + r * .05, 2.7 + r * .05, 8.4 + r * .12, x * .52, 1.2 + r * .09, -7.5], weich(k)); }
        L.schau = 1; L.zurueck = (L.zurueck || 0) + dt; const k = weich(klemm(L.zurueck / 5)); return hoch() ? zug([2.4, 2.9, -8.6 - q.r * .3, x * .86, 1.1 + q.r * .1, z * .9], [1.4, 3.2, -9.4 - q.r * .3, x * .8, 1.1 + q.r * .08, z * .9], k) : rueck([misch(1.9, .8, k), 2.6 + q.r * .1 + k * .6, -8.2 - q.r * .34 - k * .8], x, z, .4 + q.r * .1); },
      aus() { if (L.klavier) { L.klavier = 0; snd.weiter(1.2, 0); L.stumm = null; L.wart = 1.4; } if (L.fund.neu && L.fund.z) Meer.wasser(L.m, L.fund.z.id, 1); if (L.q) { L.H.weg(L.q); L.q = null; } L.H.ort.v = 5; } },
    abend: { d: 6, an() { L.schau = 0; L.zeile = [[.6, LOG.abend]]; }, bild(u) { licht(.748 + u * .036, .35, misch(.13, .035, u)); return zug([-2.3, 2.7, 7.2, 1.6, 1.9, -6], [-1.9, 2.4, 6.6, 1.5, 1.9, -6], u); } },
    nacht: { d: 9, an() { L.schau = 0; L.zeile = [[.6, LOG.nacht], ...(L.gewandelt || !L.st ? [] : [[5.2, [wandel(L.st)]]])]; L.gewandelt = 1; }, bild(u) { licht(.93 + u * .07, -.3, .24 + u * .1); return hoch() ? zug([3.7, 1.6, 7.6, -.5, 2.6, -5], [3.2, 2.0, 7.0, -.4, 2.7, -5], u) : zug([2.9, 1.7, 8.2, -4.4, 2.5, -5], [2.4, 2.1, 7.6, -4.0, 2.6, -5], u); } },
    gegenwind: { d: 6, an() { L.schau = 0; L.zeile = [[.5, LOG.gegenwind]]; }, bild(u) { licht(.62, -.9, .7); L.H.ort.v = 1.4; return zug([-9, 1.6, 3.2, 0, 1.8, -.4], [-9.4, 1.8, 2, 0, 1.8, -.4], u); }, aus() { L.H.ort.v = 5; } },
    land: { d: 11.5, an() {
      const f = L.f, w = f.welt, k = L.m.k[f.nach]; if (L.daheim) L.daheim.da = false; L.schau = 0; L.dort = dorf(w); L.insel = L.H.insel(w, L.dort || { x: 14, z: 8 }); S.use(L.w); L.ruhig = 1; snd.tau(0); snd.weiter(1.6, .7); L.ton = null; L.name = k.n; schilder(); L.zeile = [[1.1, f.nach === Meer.HEIM ? LOG.heim : f.neu ? LOG.neu : LOG.bekannt(k.n)]]; },
      bild(u) { licht(.248 + u * .085, .8, misch(.03, .3, u)); const l = L.insel, s = L.H.st, e = 1 - (1 - u) ** 1.5; l.az = misch(-.1, .03, u); l.d = misch(330, 62, e); s.see.copy(L.meer0).lerp(l.g.meer, sanft(e, .3, 1)); s.dunst = f4(l) * .5 * sanft(u, 0, .5); s.moewen = u; L.H.ort.v = misch(5, 3.4, u);
        if (L.dort && L.dort.mu) { const v = L.dort; snd.umher([{ id: v.id, mu: v.mu, ver: Song.cur(v.mu), pop: S.inV(L.f.welt, v).length, lv: .13 + .5 * e ** 2, nah: .16 + .54 * e, seite: Math.sin(l.az) * .8, hinten: 0, wach: 1 }]); }
        return zug([-3, 2.8, 7.8, -2.2, 2.7, -10], [-2.6, 2.5, 7.0, -1.6, 2.6, -10], u); } },
    ziel: { d: 10.5, an() { // leeres Wasser, das doch nicht leer ist
      const f = L.f, q = L.q = L.H.ding(f.z.art, -8, -60), r = q.r = q.g.ruhig || 8; L.schau = 0; q.art = f.z.art; if (q.g.winkt || q.art === 'einsam') q.winkt = q.art; q.x = L.H.ort.x - r * .5; q.z = L.H.ort.z - r * .8 - 38; q.a = .25; L.zeile = [[3.6, [[f.z.n, f.z.t]]]]; L.ding = 1; if (q.art === 'klavier') klavier(); },
      bild(u, t, dt) { const r = L.q.r, a = L.q.art, H = L.H, weit = L.H.ort.z - L.q.z - r * .8; H.ort.v = klemm(weit * .62, 0, 5) * (weit > .05); H.st.ruhe = a === 'still' ? sanft(u, .2, .8) : 0; licht(a === 'geist' ? .9 : a === 'leucht' ? .8 : .66 + u * .035, .5, a === 'geist' ? .3 : .36); return halt(r, sanft(u, .1, .95), 0); } }
  };
  // Blick zurück, genau zwischen Boot und Fundstück. Wird der Winkel zu groß, bleibt das Boot im Bild
  const rueck = ([a, b, c], x, z, hoehe) => { const zumBoot = Math.atan2(a, -c), w = zumBoot + klemm((Math.atan2(a - x, z - c) - zumBoot) * .5, -.3, .36), d = 12; return [a, b, c, a - Math.sin(w) * d, hoehe, c + Math.cos(w) * d]; };
  const f4 = l => l.g.a === 4 ? 1 : 0, dorf = w => w.v.filter(v => v.mu).sort((a, b) => (a.k ? 1 : 0) - (b.k ? 1 : 0) || S.inV(w, b).length - S.inV(w, a).length)[0] || w.v[0] || null;
  // Vor einem Fundstück: von weitem zur ruhigen Totale, danach pendelt die Kamera ganz langsam
  const halt = (r, e, a) => { const zu = hoch() ? [-r * .1 - 1, 3 + r * .12, r * .34 + 5, -r * .4, 1 + r * .13, -r * .8] : [-r * .78, 2 + r * .1, r * .42 + .6, -r * .2, 1 + r * .12, -r * .55], x = zug([-1.6, 3, 7.2, -1.6, 1.8, -9], zu, e), c = Math.cos(a), s = Math.sin(a), px = -r * .4, pz = -r * .5, dx = x[0] - px, dz = x[2] - pz; return [px + dx * c + dz * s, x[1], pz - dx * s + dz * c, x[3], x[4], x[5]]; };

  // ---------- Anfang und Ende ----------
  function plane(f) {
    const w = f.dau, P = ['ab']; if (w > 2) P.push('see'); if (w > 2 && Math.random() < (w > 4 ? .5 : .25)) P.push('sturm'); if (f.leer) { if (w > 3) P.push('nacht'); P.push('ziel'); } else { P.push('fund'); if (w > 3) P.push('abend'); P.push('nacht', 'land'); } return P.map(art => ({ art, d: SZENE[art].d }));
  }
  function schilder() {
    const { f, m, st } = L, k = m.k[f.nach], da = L.name || (f.blau || f.leer ? '' : k.n); $('fT').textContent = f.nach === Meer.HEIM ? 'Nach Hause' : da ? `Nach ${da}` : f.leer || f.blau ? `Ins Blaue, Richtung ${Meer.wo(m, f.von, f.nach)}` : `Nach ${k.n}`; if (!st) return;
    const teil = (e, a, b) => e.replaceChildren(el('b', {}, a), el('small', {}, b)); teil($('fA'), L.v.n, st.nA); teil($('fB'), da || '?', st.leer ? 'keine Stimmung' : L.u > .45 || !f.neu ? st.nB : 'noch nicht zu hören'); $('fR').replaceChildren(el('span', {}, !L.ruhig ? 'Das Lied stimmt noch.' : st.max < 1 ? 'Das Lied stimmt immer noch.' : st.nb < st.na ? `Angekommen: ${ZAHL[st.nb] || st.nb} von ${ZAHL[st.na] || st.na} Tönen` : `Umgestimmt, um bis zu ${Math.round(st.max)} Cent`), st.g > 1 ? el('small', {}, el('i', {}, 'Abweichungen '), `${{ 2: 'doppelt', 5: 'fünffach', 8: 'achtfach' }[st.g]} überhöht`) : ''); if (L.ton) ableser();
  }
  function auf(f) {
    const s = stand(), H = view.hochsee(), v = s.v && s.v.mu ? s.v : dorf(s.w), mit = Math.random() < .55 ? ['ziege', 'moewe', 'palme'][Math.floor(Math.random() * 3)] : '';
    L = { f, m: s.m, w: s.w, v, H, mit, plan: plane(f), i: -1, t: 0, T: 0, u: 0, ph: '', gier: 0, neig: 0, los: 9, spur: [], note: '', ton: null, wart: 2.3, zeile: [], st: null, um: -1, kn: 3, lt: 0, name: '' }; L.D = L.plan.reduce((a, p) => a + p.d, 0);
    if (v && v.mu) L.st = stimme(v.mu, Song.cur(v.mu), f.leer ? null : f.z.a);
    BODY.classList.add('aufsee'); $('fahrt').hidden = false; $('fS').hidden = !L.st; $('fL').replaceChildren(); $('fW').hidden = true; $('fZ').textContent = f.leer ? 'Bis zum Ziel schlafen' : 'Bis zur Ankunft schlafen'; $('fM').textContent = '';
    H.neu({ tuch: [...new Set(s.w.v.map(q => FARBEN[q.c]))], mit }); L.meer0 = H.st.see.clone(); H.st.gewitter = 0; H.st.moewen = 0; H.st.fische = 0; H.st.donner = () => snd.donner(.4); snd.weiter(1.8, 0); schilder(); schnitt(0); $('fahrt').focus({ preventScroll: true });
  }
  function schnitt(i) { // harter Schnitt zur nächsten Einstellung
    const vor = L.plan[L.i], sz = vor && SZENE[vor.art]; if (sz && sz.aus) sz.aus(); L.i = i; L.t = 0; L.q0 = 0; const s = L.H.st; s.sturm = 0; s.gewitter = 0; s.moewen = 0; s.fische = 0; s.ruhe = 0; s.dunst = 0; s.see.copy(L.meer0); if (L.daheim && L.plan[i].art !== 'ab') L.daheim.da = false; $('fW').hidden = true; SZENE[L.plan[i].art].an();
  }
  function raeume() { const l = L; L = null; l.H.leer(); BODY.classList.remove('aufsee'); $('fahrt').hidden = true; snd.tau(0); return l; }
  function ankommen() {
    const l = L, f = l.f; if (l.ph === 'ende') return; l.ph = 'ende'; const zurueck = f.leer || f.fehl, k = l.m.k[zurueck ? f.von : f.nach], w = zurueck ? l.w : f.welt; nebel(k.n, f.fehl ? 'Der Wind hat gedreht.' : f.leer ? 'Derselbe Strand, nur aus der anderen Richtung.' : f.nach === Meer.HEIM ? `Zu Hause schreibt man das Jahr ${S.year(w.t)}.` : `Dort schreibt man das Jahr ${S.year(w.t)}.`); if (!l.ruhig) snd.weiter(1, 0); snd.tau(0);
    setTimeout(() => { if (L !== l) return; raeume(); ankunft(f, zurueck || !w.v.length ? null : erst => landen(l.dort || dorf(w), erst)); setTimeout(() => nebel(), 1000); }, 1150);
  }
  function schlafen() { // den Rest der Reise verschlafen, oder vom Fundstück umkehren
    const l = L; if (!l || l.ph === 'ende' || l.ph === 'schlaf') return; if (l.ph === 'da') return ankommen(); l.ph = 'schlaf'; l.schlaf = 0; snd.weiter(1, 0); snd.tau(0); l.ruhig = 1; nebel('Gute Nacht', l.f.leer ? 'Das Boot kennt den Weg. Den Zweck kennt es nicht.' : 'Das Boot kennt den Weg.');
  }
  function winke() { const q = L && L.q; if (!q || !q.winkt) return; L.H.boot.winkt(4); if (q.g.winkt) q.g.winkt(6); const a = WINKEN[q.winkt]; sag(Array.isArray(a) ? nimm(a) : a); $('fW').hidden = true; q.winkt = ''; const s = L.fund && L.fund.schiff, r = s && Meer.route(L.m, s.a, s.b); if (r) r.f = klemm(r.f + 3, -100, 100); L.zeile = []; }
  function sag(x) { const e = $('fL'), [kopf, t] = Array.isArray(x) ? x : ['', x]; e.classList.remove('da'); void e.offsetWidth; e.replaceChildren(...[kopf && el('strong', {}, kopf), el('span', {}, t)].filter(Boolean)); e.classList.add('da'); }

  // ---------- Jedes Bild ----------
  function frame(dt) {
    const l = L; if (!l) return; const f = l.f;
    if (l.ph === 'schlaf') { l.schlaf += dt; l.u = Math.min(1, l.u + dt * .8); const da = unterwegs(f, l.u, 30); if (l.schlaf < .8) bild(0); if (da && l.u >= 1 && l.schlaf > 1.6) { if (f.leer && !f.fehl) { l.ph = ''; l.ruhig = 0; l.wart = .8; l.T = l.D - SZENE.ziel.d; schnitt(l.plan.length - 1); l.t = 3; nebel(); } else ankommen(); } return; }
    if (l.ph === 'ende') return bild(dt);
    const p = l.plan[l.i]; l.t += dt;
    if (l.ph !== 'da') {
      if (p.art !== 'gegenwind') l.T += dt; if (l.t >= p.d) {
        const n = l.plan[l.i + 1]; if (f.fehl) return ankommen(); if (n && n.art === 'land' && !f.da) { l.haelt = 1; if (p.art === 'gegenwind') { l.t = 0; } else { l.plan.splice(l.i + 1, 0, { art: 'gegenwind', d: 6 }); schnitt(l.i + 1); } }
        else if (n) { l.haelt = 0; schnitt(l.i + 1); } else if (f.leer) { l.ph = 'da'; l.da = 0; l.t = p.d; $('fZ').textContent = `Zurück nach ${l.m.k[f.von].n}`; } else if (unterwegs(f, 1, 24)) return ankommen(); else l.t = p.d; }
      l.u = klemm(l.T / l.D);
    } else if ((l.da += dt) > 75) return ankommen();
    unterwegs(f, l.u); if (!L) return; bild(dt); schrift(dt); lied(dt); klang(dt);
  }
  function bild(dt) {
    const l = L, p = l.plan[l.i], sz = SZENE[p.art]; let wo = l.ph === 'da' ? null : sz.bild(klemm(l.t / p.d), l.t, dt); if (l.ph === 'da') { l.H.ort.v = 0; if (l.q.art === 'still') l.H.st.ruhe = 1; wo = halt(l.q.r, 1, Math.sin(l.da * .11) * .22); }
    if (!finger.size) { l.los += dt; if (l.los > 2.6) { const e = Math.exp(-dt * 1.5); l.gier *= e; l.neig *= e; } } l.H.bild(dt, { wo, gier: l.gier, neig: l.neig, heb: hoch() && l.st ? .17 : 0 });
  }
  function schrift(dt) {
    const l = L, f = l.f; while (l.zeile.length && l.t >= l.zeile[0][0]) sag(nimm(l.zeile.shift()[1])); const um = Math.min(f.dau - 1, Math.floor(l.u * f.dau)); if (um !== l.um) { l.um = um; $('fM').textContent = `${WIEVIELTER[um] || um + 1 + '.'} von ${ZAHL[f.dau] || f.dau} Monaten`; }
    if (l.st && !l.genannt && l.u > .45) { l.genannt = 1; schilder(); } const q = l.q, w = $('fW'); if (q && q.winkt) { const d = hin(q).d; w.hidden = !(d < 30 && (l.ph === 'da' || l.t > 2.4)); } else if (!w.hidden) w.hidden = true; if ((l.mt = (l.mt || 0) - dt) < 0) { l.mt = .03; if (l.ton) ableser(); male(); }
  }
  function klang(dt) {
    const l = L, s = l.H.st, q = l.q; if (l.st && !l.ruhig) { let m = l.st.P; while (m > 55) m -= l.st.von === 5 ? 19.02 : 12; snd.tau(m, (l.t < 2 && !l.i ? 0 : 1.4) * (s.sturm > .4 ? .5 : 1)); } if ((l.lt -= dt) < 0) { l.lt = .16; snd.luft({ meer: .15 + s.sturm * .2 - s.ruhe * .11, seite: 0, wind: .035 + s.sturm * .22 - s.ruhe * .03, nacht: 0, regen: s.sturm * .13 }); if (l.klavier && q) { const h = hin(q); snd.raum(.1 + .6 * h.nah, h.nah, h.seite); } }
    if ((l.kn -= dt * (1 + s.sturm * 2)) < 0) { l.kn = 4 + Math.random() * 5; snd.knarr(); if (Math.random() < .5) snd.ruder(.35); }
    if (q && TAKT[q.art] && (l.ding -= dt) < 0) { l.ding = TAKT[q.art] * (.9 + Math.random() * .2); const h = hin(q); if (h.d < 40) { const Z = l.st && l.st.Z, z = Z && Z[Math.floor(Math.random() * Z.length)]; snd.fund(q.art, .15 + .75 * h.nah, h.seite, z ? l.st.P + z.a / 100 : 0, l.st ? l.st.P : 62); } }
  }

  // ---------- Hände: umsehen, winken, schlafen ----------
  const finger = new Map(), feld = $('ff'); feld.addEventListener('pointerdown', e => { if (!L || e.button > 0) return; try { feld.setPointerCapture(e.pointerId); } catch { } finger.set(e.pointerId, [e.clientX, e.clientY]); });
  feld.addEventListener('pointermove', e => { const p = finger.get(e.pointerId); if (!p || !L) return; const k = e.pointerType === 'mouse' ? .0052 : .0075; L.gier = klemm(L.gier - (e.clientX - p[0]) * k, -3.1, 3.1); L.neig = klemm(L.neig + (e.clientY - p[1]) * k * .6, -.3, .8); L.los = 0; p[0] = e.clientX; p[1] = e.clientY; });
  for (const t of ['pointerup', 'pointercancel']) feld.addEventListener(t, e => finger.delete(e.pointerId)); $('fZ').onclick = schlafen; $('fW').onclick = winke;
  addEventListener('keydown', e => { if (!L || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const g = { ArrowLeft: .22, ArrowRight: -.22 }[e.key]; if (g) { L.gier = klemm(L.gier + g, -3.1, 3.1); L.los = 0; e.preventDefault(); } else if (e.key === 'Escape') schlafen(); });

  return { auf, frame, schlafen, get kann() { return !!view && !calm; }, get an() { return !!L; }, get L() { return L; }, stimme, cent };
};
