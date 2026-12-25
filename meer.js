// Das Ungefähre Meer: viele Inseln, die voneinander nur wissen, was erzählt wird. Reine Logik, kein Bild, kein Klang.
// Das Meer hat keinen Rand. Was in einer Zelle liegt, folgt allein aus dem Startwert der Heimat; gespeichert wird nur, was jemand gesehen oder gehört hat.
// Uhr ist die Heimat (m.t = ihr Monat). Jede andere Insel geht um d Monate vor oder nach. Wer schläft, holt nach, sobald man hinfährt.
// Meer    = { ver, seed, r Zufall, t, nid, n eigene Fahrten, k Inseln, w Routen, s Schiffe, h im Hafen, log }
// Insel k = { n Name, a Volk, s 0 Gerücht 1 gesehen, d Vorsprung in Monaten, sd Startwert, tv letzter Besuch, lt gerechnet bis, p Leute, v Dörfer, at gespeichert um, x Auszug } oder { s: 1, leer: 1 } für Wasser, auf dem man war
// Route w = { a, b, f Stimmung -100…100, st '' bund stille krieg, st0, n Fahrten, t1 erste Fahrt }
// Schiff  = { i, a woher, b wohin, t0, t1, n Name, c Fracht { k: ware lied flasche sage leute brauch husten zoff kunde gerede erste krieg … } }
const Meer = ((S, Song, V) => {
  const { rnd, pick, ch, int, clamp, log, mem, legend, stufe, H, L, Up, person } = S.lib, { hash, living, inV, year, adult, age, plain } = S;
  const Z = 100, HEIM = '0,0', RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  const zahl = (seed, cx, cy, n) => hash(cx * 811 + n * 37 + 5, cy * 677 - n * 53 + 11, seed ^ 0x2f6e2b1), aus = (a, u) => a[Math.min(a.length - 1, Math.floor(u * a.length))];
  const W = s => s.split(' '), ort = id => id.split(',').map(Number);

  // ---------- Namen ----------
  const TEILE = {
    0: [W('Herings Krumm Möwen Kohl Sturm Anker Suppen Tang Muschel Schwimm'), W('holm sund oog werder hafen riff haken grund nes bucht')],
    2: [W('Brodel Zisch Dampf Glut Ruß Schmauch Funken Blubber Kessel Lava'), W('holm nest feld kopf au stein loch hafen eck ruh')],
    3: [W('Frost Zapfen Schnee Bibber Raureif Eis Flocken Klirr Firn Fäustling'), W('holm ruh au bleib grund eck stille berg winkel ende')],
    4: [W('Dunst Grau Milch Schleier Unge Nebel Trüb Hör Echo Tast'), W('weite kreis zone bank sund werder heim hall winkel fern')],
    5: [W('Drei Kant Eck Prim Rest Winkel Spitz Bruch Wurzel Zähl'), W('holm eck stein kehr feld maß grat horst klipp werk')],
    6: [W('Sowohl Wander Eher Mal Halb Viel Quer Zwei Treib Wende'), W('sand dün hier dort leicht weg eck holm lich hin')],
    7: [W('Reittier Reliefpfeiler Lagerregal Regallager Rotor Kajak Level Siris Renner Neffen Uhu Radar Rentner Marktkram Trabart Nennen Otto'), null] };
  // Die Schwestern der „Zuversicht“. Drei Silben, damit das alte Lied weiter aufgeht
  const ZUVER = W('Übersicht Außensicht Innensicht Untersicht Nebensicht Seitensicht Obersicht');
  const SCHIFF = {
    0: ['Suppenkelle', 'Krumme Ilse', 'Passt schon', 'Trockene Socke', 'Möwe Otto', 'Hering und Söhne', 'Zuversicht II', 'Schwimmt noch', 'Elfriede', 'Land in Sicht', 'Vorläufig dicht', 'Tante Berta'],
    2: ['Nebenkosten', 'Dampf ab', 'Kaution', 'Glutrun', 'Kleine Flamme', 'Halbe Fahrt', 'Restwärme', 'Siebente Mahnung'],
    3: ['Verzeihung', 'Nach Ihnen', 'Eisblume', 'Bitte sehr', 'Wollmütze', 'Herzlichst', 'Hochachtungsvoll', 'Warme Suppe'],
    4: ['Wer da', 'Ungefähr', 'Irgendwo vorn', 'Graue Else', 'Echo', 'Schöne Stimme', 'Hier drüben', 'Achtung'],
    5: ['Erstens', 'Zweitens', 'Drittens', 'Primzahl', 'Rest Eins', 'Fast rund', 'Gegenbeweis', 'Hypotenuse'],
    6: ['Vielleicht', 'Eventuell', 'Oder doch', 'Mal sehen', 'Morgen', 'Einerseits', 'Doch andersrum', 'Schwankende Emma'],
    7: ['Anna', 'Otto', 'Hannah', 'Reliefpfeiler', 'Rotor', 'Lagerregal', 'Reittier', 'Renner'] };
  const schiffsname = (m, a) => pick(m, SCHIFF[a] || SCHIFF[0]), mit = n => '„' + n.replace(/^(Krumme|Trockene|Schwankende|Graue|Schöne|Warme|Kleine|Siebente|Halbe) /, '$1n ') + '“'; // mit der „Krummen Ilse“

  // ---------- Was wo liegt ----------
  // Leeres Wasser ist nie ganz leer
  const ZEICHEN = [
    ['turm', 'Ein Kirchturm im Wasser', 'Läutet bei Ebbe. Bei Flut auch, man hört es nur nicht.'],
    ['tuer', 'Eine Tür auf dem Meer', 'Klopfen zwecklos, sie ist offen. Dahinter ist auch Meer.'],
    ['wal', 'Ein Wal, der sich für eine Insel hält', 'Er hat zwei Palmen und eine Postanschrift. Man lässt ihn.'],
    ['flaschen', 'Das Flaschenfeld', 'Hier treibt alle Post, die niemand bekommen hat.'],
    ['bank', 'Eine Parkbank', 'Auf einer Sandbank, mit Blick nach allen Seiten. Montags ist Ruhetag.'],
    ['klavier', 'Ein treibendes Klavier', 'Verstimmt, aber nicht nachtragend.'],
    ['geist', 'Ein Geisterschiff', 'Die Mannschaft ist freundlich. Man sieht durch sie hindurch bis auf den Grund.'],
    ['leucht', 'Ein Leuchtturm ohne Land', 'Er warnt vor sich selbst.'],
    ['loch', 'Ein Loch im Meer', 'Mit Deckel. Bitte nicht anheben, es zieht.'],
    ['einsam', 'Eine Insel für eine Person', 'Besetzt.'],
    ['ende', 'Das Ende der Welt', 'Vorläufig. Wegen Umbau verschoben.'],
    ['still', 'Die Windstille', 'Hier wohnt der Wind, wenn er frei hat.']];
  const mischen = (a, f) => a.map((x, i) => [f(i), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  function zelle(seed, cx, cy) {
    const id = cx + ',' + cy, z = n => zahl(seed, cx, cy, n), x = (cx + (cx || cy ? (z(1) - .5) * .56 : 0)) * Z, y = (cy + (cx || cy ? (z(2) - .5) * .56 : 0)) * Z, o = { id, cx, cy, x, y };
    if (!cx && !cy) return { ...o, a: 0, heim: 1 };
    // Rund um die Heimat wohnt jedes ferne Volk genau einmal, dazu ein Vetterdorf und eine Zelle Wasser. Weiter draußen entscheidet der Zufall
    const ring = RING.findIndex(q => q[0] === cx && q[1] === cy), a = ring >= 0 ? mischen([2, 3, 4, 5, 6, 7, 0, null], i => zahl(seed, 3, 9, 20 + i))[ring] : z(3) < .36 ? null : z(4) < .22 ? 0 : 2 + Math.floor(z(5) * 6);
    if (a === null) { const [art, n, t] = aus(ZEICHEN, z(6)); return { ...o, a, art, n, t }; }
    const T = TEILE[a], n = ring >= 0 && a > 1 ? aus(V[a].insel, z(7)) : T[1] ? aus(T[0], z(7)) + aus(T[1], z(8)) : aus(T[0], z(7));
    return { ...o, a, n, seed: Math.floor(z(9) * 4294967295) >>> 0, off: 300 + Math.floor(z(10) * 2400), raune: aus(V[a].raune, z(11)) };
  }
  const weit = (m, a, b) => { const p = zelle(m.seed, ...ort(a)), q = zelle(m.seed, ...ort(b)); return Math.hypot(p.x - q.x, p.y - q.y); }, dauer = d => Math.max(2, Math.round(d / 40));
  const nachbarn = (m, id, r = 1) => { const [x, y] = ort(id), o = []; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i || j) o.push(zelle(m.seed, x + i, y + j)); return o.map(z => [weit(m, id, z.id), z]).sort((a, b) => a[0] - b[0]).map(q => q[1]); };
  const wo = (m, von, nach) => { const p = zelle(m.seed, ...ort(von)), q = zelle(m.seed, ...ort(nach)), a = Math.atan2(q.y - p.y, q.x - p.x); return ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'][Math.round(a / (Math.PI / 4)) + 8 & 7]; };

  // ---------- Das Meer beginnt ----------
  function neu(heim) {
    const m = { ver: 1, seed: heim.seed, r: heim.seed ^ 0x51ed27, t: heim.t, nid: 1, n: 0, k: { [HEIM]: { n: heim.name, a: 0, s: 1, d: 0, sd: heim.seed, tv: heim.t, lt: heim.t } }, w: {}, s: [], h: {}, log: [] };
    nachbarn(m, HEIM).filter(z => z.a > 1).slice(0, 3).forEach(z => hoeren(m, z.id)); return m;
  }
  function hoeren(m, id) { // Ein Gerücht: Irgendwo dort soll etwas sein
    if (m.k[id]) return null; const z = zelle(m.seed, ...ort(id)); if (z.a === null) return null; let n = z.n; while (Object.values(m.k).some(q => q.n === n)) n = 'Auch ' + n; return m.k[id] = { n, a: z.a, s: 0, t0: m.t };
  }
  const kunde = (m, i, x, a, b, k = '') => { m.log.push({ t: m.t, i, x: plain(x), a, b, ...(k ? { k } : {}) }); if (m.log.length > 170) m.log.splice(m.log.findIndex(e => e.i < 3), 1); };
  const schluessel = (a, b) => a < b ? a + '|' + b : b + '|' + a, route = (m, a, b) => m.w[schluessel(a, b)];
  function oeffne(m, a, b, frei) { const k = schluessel(a, b); return m.w[k] || (m.w[k] = { a, b, f: int(m, 2, 18), st: '', st0: m.t, n: frei ? 1 : 0, t1: m.t + int(m, 2, 6) }); }

  // Eine Insel zum ersten Mal sehen heißt: Sie war die ganze Zeit schon da
  function geburt(m, id) {
    const z = zelle(m.seed, ...ort(id)), k = m.k[id] || hoeren(m, id); if (!k) return null;
    const w = S.create(k.sd ?? z.seed, k.n, z.a > 1 ? z.a : undefined); k.sd = w.seed; if (k.d === undefined) k.d = Math.max(z.a > 1 ? 120 : 520, Math.min(m.t + z.off, 4800)) - m.t;
    if (!(z.a > 1)) { const s = aus(ZUVER, zahl(m.seed, z.cx, z.cy, 12)); w.sf = s; w.log[0].x = w.log[0].x.replace('Zuversicht', s); const v = w.v[0], q = v.mu && Song.cur(v.mu); if (q) q.t = q.t.replace(/Zuversicht/g, s); }
    w.xy = id; return w;
  }
  const jetzt = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  // Rechnet eine Insel bis zur Gegenwart weiter, höchstens ms Millisekunden lang. true: Sie ist im Heute angekommen
  function nachholen(m, id, w, ms = 1e9) {
    const k = m.k[id]; if (w.t > m.t + k.d) k.d = w.t - m.t; const ziel = m.t + k.d, ende = jetzt() + ms; while (w.t < ziel) { S.tick(w); anlegen(m, id, w); if (!(w.t & 3) && jetzt() > ende) break; } k.lt = w.t - k.d; return w.t >= ziel;
  }
  function entdecke(m, id, w) { // man ist da. Gibt zurück, ob zum ersten Mal
    const k = m.k[id], erst = !k.s; k.s = 1; k.tv = m.t; k.lt = m.t; m.n++; if (id === HEIM) return false;
    if (erst) {
      kunde(m, 3, `Du hast ${k.n} gefunden. Die Leute dort wussten schon, wo sie sind.`, HEIM, id, 'fund'); oeffne(m, HEIM, id);
      for (const j in m.k) if (j !== id && j !== HEIM && m.k[j].s && !m.k[j].leer && weit(m, j, id) < 1.7 * Z) oeffne(m, j, id, 1).f = int(m, -22, 26);
      nachbarn(m, id).filter(z => z.a !== null && !m.k[z.id]).slice(0, 3).forEach(z => hoeren(m, z.id)); ausmisten(m);
    }
    return erst;
  }
  function wasser(m, id, nebenbei) { const z = zelle(m.seed, ...ort(id)); if (z.a !== null) return null; if (!nebenbei) m.n++; if (!m.k[id]) { m.k[id] = { s: 1, leer: 1, t0: m.t }; kunde(m, 2, nebenbei ? `Unterwegs bist du an etwas vorbeigekommen, im ${wo(m, HEIM, id)}: ${z.n}. ${z.t}` : `Du hast nachgesehen, was im ${wo(m, HEIM, id)} liegt: ${z.n}. ${z.t}`, HEIM, id, 'fund'); } return z; }
  // Mehr als ein Dutzend Handelspartner hält niemand durch: Die ältesten Bekanntschaften schlafen ein
  function ausmisten(m) { const a = Object.keys(m.k).filter(id => id !== HEIM && m.k[id].s && !m.k[id].leer && Object.values(m.w).some(r => r.a === id || r.b === id)).sort((p, q) => m.k[p].tv - m.k[q].tv); while (a.length > 12) { const id = a.shift(); for (const j in m.w) if (m.w[j].a === id || m.w[j].b === id) delete m.w[j]; delete m.k[id].x; m.s = m.s.filter(s => s.a !== id && s.b !== id); } }

  // ---------- Was eine Insel zu bieten hat ----------
  // Auszug: genug, damit von einer schlafenden Insel weiter Schiffe kommen können
  function auszug(w) {
    const le = living(w), an = new Map(w.v.map(v => [v.id, 0])); le.forEach(p => an.set(p.v, (an.get(p.v) || 0) + 1));
    const lied = v => ({ n: v.n, mu: { k: v.mu.k, r: v.mu.r, i: v.mu.i, ...(v.mu.fl ? { fl: v.mu.fl } : {}), ...(v.mu.txt ? { txt: v.mu.txt } : {}), h: [Song.cur(v.mu)] } }), D = w.v.filter(v => v.mu).sort((a, b) => an.get(b.id) - an.get(a.id));
    const f = D.filter(v => v.mu.fl).map(v => { const q = S.flasche(w, v.mu.fl); return q && { ...lied(v), q: { n: q.n, a: q.a, o: q.o, ...(q.tx ? { tx: q.tx } : {}) } }; }).filter(Boolean).slice(0, 2), g = w.log.filter(e => e.i === 3 && e.k !== 'schiff').slice(-1)[0], fest = new Set(w.v.map(v => v.lead)); for (const p of le) if (w.t - p.b < 180) { fest.add(p.mo); fest.add(p.fa); fest.add(p.ad); } // wer regiert oder kleine Kinder hat, bleibt
    return JSON.parse(JSON.stringify({ t: w.t, n: le.length, v: D.filter(v => !v.mu.fl).slice(0, 3).map(lied), f, l: w.leg.filter(l => !l.fl && l.ty !== 'besuch').sort((a, b) => b.pow - a.pow).slice(0, 3).map(l => ({ ty: l.ty, s: l.s, dg: l.dg, tr: l.truth, y: year(l.t), ...(l.a ? { a: l.a } : {}) })), c: w.v.flatMap(v => v.cu.map(c => c.x)).slice(-4), g: g ? { y: year(g.t), x: plain(g.x) } : null,
      p: le.filter(p => !p.k && !p.pa && !fest.has(p.id) && age(w, p) > 18 && age(w, p) < 45).slice(0, 40).filter((p, i, a) => i % Math.ceil(a.length / 3) === 0).map(p => ({ id: p.id, n: p.n, f: p.f, s: p.s, al: w.t - p.b, tr: p.tr, a: p.a || 0, ...(p.ep ? { ep: p.ep } : {}) })) }));
  }
  function schlafe(m, id, w) { const k = m.k[id]; k.lt = w.t - k.d; k.p = living(w).length; k.v = w.v.map(v => [v.n, Math.round(v.x), Math.round(v.z)]); if (Object.values(m.w).some(r => r.a === id || r.b === id)) k.x = auszug(w); }
  // Jemand geht an Bord. Zu Hause bleibt ein Name im Buch und ein Teller zu viel
  function fort(w, p, wohin, schiff) {
    delete w.p[p.id]; const v = S.vill(w, p.v); w.dead.push({ id: p.id, n: p.n, f: p.f, s: p.s, b: p.b, d: w.t, v: p.v, vn: v ? v.n : '', c: `fuhr mit der ${mit(schiff)} nach ${wohin}`, weg: wohin, tr: p.tr, ep: p.ep, j: p.j, mo: p.mo, fa: p.fa, m: p.m.slice(-3) }); if (w.dead.length > 260) w.dead.splice(0, 40);
    for (const c of living(w)) { if (c.r[p.id] > 45 || c.id === p.mo || c.id === p.fa) mem(w, c, `${p.n} ist nach ${wohin} gefahren. Ich winke noch, meistens morgens.`, 5); delete c.r[p.id]; } if (v && v.lead === p.id) v.lead = 0;
  }

  // ---------- Schiffe ----------
  const FRACHT = { erste: 'mit Neugier', ware: 'mit Waren', lied: 'mit einem Lied', flasche: 'mit einer Melodie aus der Flasche', sage: 'mit einer Geschichte', leute: 'mit Leuten, die bleiben wollen', brauch: 'mit guten Sitten', husten: 'mit einem Husten, den noch niemand bemerkt hat', zoff: 'mit schlechter Laune', kunde: 'mit Neuigkeiten', gerede: 'mit Gerüchten', schlacht: 'mit Rüben, zum Werfen', sorry: 'mit einer Entschuldigung' };
  const eigen = a => a > 5 ? `Die ${V[a].volk}n` : a > 1 ? 'Die ' + V[a].volk : 'Sie', ding = o => { const [, a, r] = /^(?:([a-zäöüß]+e) )?(.*)$/.exec(o.n); return { m: 'einen', f: 'eine', n: 'ein' }[o.g] + ' ' + (a ? a + { m: 'n', f: '', n: 's' }[o.g] + ' ' : '') + r; };
  function auslaufen(m, a, b, c, n, extra = 0) { const s = { i: m.nid++, a, b, t0: m.t, t1: m.t + dauer(weit(m, a, b)) + extra, n: n || schiffsname(m, m.k[a].a), c }; m.s.push(s); const wart = m.s.filter(q => q.b === b && q.t1 < m.t - 12); if (wart.length > 9) { const alt = wart.find(q => ['ware', 'zoff', 'kunde', 'brauch'].includes(q.c.k)) || wart[0]; m.s.splice(m.s.indexOf(alt), 1); } return s; }
  function fahre(m, a, b, welt) {
    const live = welt[a], x = live ? auszug(live) : m.k[a].x, A = m.k[a], B = m.k[b], r = route(m, a, b); if (!x) return null; const g = r.f, vb = welt[b];
    const arten = [['ware', 3.2], ['lied', x.v.length ? 2.4 : 0], ['flasche', x.f.length ? 2.4 : 0], ['sage', x.l.length ? 2 : 0], ['leute', x.p.length && (!vb || living(vb).length < 230) ? 1.7 : 0], ['brauch', x.c.length || A.a > 1 ? 1.1 : 0], ['husten', .4], ['zoff', g > 50 ? .6 : 1.1], ['kunde', x.g ? 1.1 : 0], ['gerede', b === HEIM && nachbarn(m, a).some(z => z.a !== null && !m.k[z.id]) ? 1.6 : 0]];
    let u = rnd(m) * arten.reduce((s, q) => s + q[1], 0), k = 'ware'; for (const [n, q] of arten) if ((u -= q) < 0) { k = n; break; }
    const c = { k }, name = schiffsname(m, A.a);
    if (k === 'lied') c.l = pick(m, x.v); else if (k === 'flasche') c.l = pick(m, x.f); else if (k === 'sage') c.l = pick(m, x.l); else if (k === 'brauch') c.x = A.a > 1 && (ch(m, .6) || !x.c.length) ? pick(m, V[A.a].brauch) : pick(m, x.c); else if (k === 'kunde') c.x = x.g.x; else if (k === 'gerede') c.z = nachbarn(m, a).find(z => z.a !== null && !m.k[z.id]).id;
    else if (k === 'ware') c.o = pick(m, V[A.a].ware);
    else if (k === 'leute') {
      c.p = x.p.slice(0, int(m, 1, Math.min(3, x.p.length))); if (x.v.length) c.l = x.v[0];
      if (live) { const L0 = c.p.map(q => live.p[q.id]).filter(Boolean); if (!L0.length) return null; const t = L0.map(L); log(live, 2, `${S.lib.list(t)} ${t.length > 1 ? 'gingen' : 'ging'} in ${S.vill(live, L0[0].v).n} an Bord der ${mit(name)} nach ${B.n}. ${pick(live, ['Man winkte, bis die Arme schwer wurden. Dann winkte man mit den Füßen.', 'Es sei nur für einen Sommer, hieß es. Welcher, blieb offen.', 'Der Abschied dauerte drei Tage, weil der Wind nicht mitmachte.', 'Mitgenommen wurden ein Koffer, ein Lied und der gute Topf.'])}`, 'schiff', L0, S.vill(live, L0[0].v)); L0.forEach(p => fort(live, p, B.n, name)); } else x.p = m.k[a].x.p = x.p.filter(q => !c.p.includes(q));
    }
    r.n++; return auslaufen(m, a, b, c, name);
  }
  // Wo du hinfährst, fahren sie hinterher
  function hinterher(m, r, welt) {
    const heim = welt[r.a], B = m.k[r.b], n = schiffsname(m, m.k[r.a].a); let kapt = null; if (!heim || !heim.v.length) { r.t1 = m.t + 6; return; }
    const v = hafen(heim), ad = inV(heim, v).filter(p => adult(heim, p) && age(heim, p) < 60 && !p.k), p = ad.find(p => p.tr.includes('mutig') && !p.ep) || (ad.length ? pick(heim, ad) : null); if (!p) { r.t1 = m.t + 6; return; }
    const pr = S.pr(p), erst = !Object.values(m.w).some(q => q !== r && q.a === HEIM && q.n); p.ep = p.s === 'm' ? 'der Seefahrer' : 'die Seefahrerin';
    log(heim, 3, erst ? `${L(p)} sah in ${v.n} ein Boot hinter dem Horizont verschwinden, ohne herunterzufallen. Damit war bewiesen, dass dort etwas ist. ${Up(pr.er)} fuhr mit der ${mit(n)} hinterher.` : `${pick(heim, [`Es heißt, auch hinter ${B.n} gehe das Meer nicht einfach aus.`, `Seit jemand von ${B.n} erzählt, sieht in ${v.n} niemand mehr geradeaus.`, `In ${v.n} fehlt seit Tagen ein Boot, und es fehlt in Richtung ${B.n}.`])} ${L(p)} fuhr mit der ${mit(n)} nachsehen.`, 'schiff', [p], v);
    mem(heim, p, `Ich bin nach ${B.n} gefahren. Das Meer war länger als gedacht.`, 7); kapt = { id: p.id, n: p.n, s: p.s }; const s = auslaufen(m, r.a, r.b, { k: 'erste', p: kapt }, n); r.n = 1; r.zur = { t: s.t1 + dauer(weit(m, r.a, r.b)) + 1, p: kapt, n };
    kunde(m, 3, `${p.n} aus ${m.k[r.a].n} fährt mit der ${mit(n)} nach ${B.n}. Wo du hinfährst, fahren sie hinterher.`, r.a, r.b);
  }
  function heimkehr(m, r, welt) {
    const w = welt[r.a], z = r.zur, B = m.k[r.b]; delete r.zur; if (!w || !w.v.length) return; const p = w.p[z.p.id], v = p ? S.vill(w, p.v) : w.v[0], T = V[B.a], er = z.p.s === 'm' ? 'ihm' : 'ihr';
    const t = p ? `Die „${z.n}“ ist zurück aus ${B.n}. ${L(p)} erzählt: ${S.quote(pick(w, T.bericht))} Niemand glaubt ${er}. Alle wollen hin.` : `Die „${z.n}“ kam aus ${B.n} zurück, aber ohne ${z.p.n}. Es habe dort besser geschmeckt, heißt es.`;
    log(w, 3, t, 'schiff', p ? [p] : [], v); if (p) { legend(w, 'seefahrt', v, { h: H(p), n: int(w, 3, 9), i: B.n }, t, 1.8); inV(w, v).filter(q => q !== p && adult(w, q)).slice(0, 14).forEach(q => mem(w, q, `${p.n} war in ${B.n}. Oder behauptet es sehr ausführlich.`, 3)); }
    kunde(m, 2, t, r.b, r.a); hafenliste(m, r.a, { n: z.n, a: 0, v: v.id, i: m.nid++ });
  }
  const hafen = w => { const v = w.v.filter(v => !v.k), a = v.length && (!w.v.some(v => v.k) || ch(w, .82)) ? v : w.v, g = a.map(v => [v, inV(w, v).length + 1]); let u = rnd(w) * g.reduce((s, q) => s + q[1], 0); for (const [v, n] of g) if ((u -= n) < 0) return v; return a[0]; };
  function hafenliste(m, id, s) { const h = (m.h[id] || []).filter(q => m.t - q.t < 3); h.push({ ...s, t: m.t }); m.h[id] = h.slice(-3); }
  function anlegen(m, id, w) { const d = m.k[id].d, t = w.t - d; for (let i = 0; i < m.s.length; i++) { const s = m.s[i]; if (s.b !== id || s.t1 > t) continue; m.s.splice(i--, 1); if (w.v.length) lande(m, s, w); } }

  const KRIEG = ['wegen einer Ziege, die übers Meer gemeckert haben soll', 'wegen der Frage, auf welcher Seite der Horizont aufhört', 'weil ein Echo nicht zurückgegeben wurde', 'wegen eines Liedes, das man drüben mit Absicht falsch singt', 'weil jemand die andere Insel auf der Karte mit einem Suppenfleck verwechselt hat', 'wegen eines Tellers, der sauber zurückkam', 'weil beide Seiten dieselbe Welle beanspruchen'];
  // Bündnisse halten, bis etwas Kleines dazwischenkommt
  const BRUCH = ['Dann wollte eine Seite einen geliehenen Topf zurück.', 'Dann sang jemand beim Jahresfest die falsche Strophe, und zwar mit Absicht.', 'Dann kam heraus, dass beide Seiten die Geschenke der anderen weiterverschenkt hatten, und zwar aneinander.', 'Dann nannte jemand die andere Insel „die kleine“.', 'Dann gewann eine Seite zum dritten Mal hintereinander beim Suppenwettessen.', 'Dann las jemand den Vertrag.', 'Dann vergaß eine Seite den Jahrestag und die andere, welcher es war.'];
  // Ein Schiff ist da. Alles, was es mitbringt, wird hier zu Geschichte
  function lande(m, s, w) {
    const A = m.k[s.a], B = m.k[s.b], v = hafen(w), c = s.c, Q = V[A.a], T = V[B.a], r = route(m, s.a, s.b), k = c.k, y = year(w.t), ad = () => inV(w, v).filter(p => adult(w, p)), nacht = v.k ? ' Es war Nacht, man hatte extra gewartet.' : '';
    const an = pick(w, [`Die „${s.n}“ aus ${A.n} legte in ${v.n} an.`, `Ein Segel vor ${v.n}: die „${s.n}“ aus ${A.n}.`, `Aus ${A.n} kam die „${s.n}“ nach ${v.n}.`, `In ${v.n} machte die „${s.n}“ aus ${A.n} fest.`, `Die „${s.n}“ aus ${A.n} lag eines Morgens vor ${v.n}, als wäre sie schon immer da gewesen.`, `Drei Wochen zu spät und sehr zufrieden kam die „${s.n}“ aus ${A.n} in ${v.n} an.`, `Die „${s.n}“ aus ${A.n} fand ${v.n} beim zweiten Versuch.`, `Ganz ${v.n} stand am Strand, als die „${s.n}“ aus ${A.n} kam. Es war sonst nichts los.`]) + nacht, stimm = d => { if (r) r.f = clamp(Math.round(r.f + (d > 0 && r.f > 0 ? d * (1 - r.f / 105) : d)), -100, 100); }; // Freundschaft wächst langsamer, je größer sie schon ist
    const buch = (i, x, ps = []) => { const e = log(w, i, x, 'schiff', ps, v); if (s.b === HEIM || i > 1) kunde(m, Math.min(i, s.b === HEIM ? i : 2), x, s.a, s.b, k); return e; };
    if (!['krieg', 'frieden', 'bund', 'bruch', 'stille'].includes(k)) hafenliste(m, s.b, { i: s.i, n: s.n, a: A.a, von: s.a, v: v.id });
    if (k === 'erste') { // erster Kontakt
      const t = `Ein Schiff, das hier niemand bestellt hatte, legte in ${v.n} an: die „${s.n}“ aus ${A.n}. ${pick(w, Q.ruf)} ${pick(w, T.gast)}`; buch(3, t); stimm(int(w, 4, 14)); ad().slice(0, 20).forEach(p => mem(w, p, `Leute aus ${A.n}. Sie sind über das Wasser gekommen, als wäre es ein Weg.`, 5));
      legend(w, 'seefahrt', v, { h: { n: c.p.n, s: c.p.s }, n: int(w, 3, 9), i: B.n }, t, 1.7);
    } else if (k === 'ware') { const g = pick(w, T.ware); buch(1, `${an} ${eigen(A.a)} brachten ${ding(c.o)} und wollten dafür ${Q.nimmt}. ${pick(w, [`Man gab ihnen ${ding(g)}.`, 'Beide Seiten hielten das für ein gutes Geschäft und schämten sich ein wenig.', 'Seitdem weiß in ' + v.n + ' niemand, wohin damit.', 'Man hat nicht nachgefragt.'])}`); stimm(int(w, 2, 6)); }
    else if (k === 'lied') { const q = S.sing(w, v, r && r.f > 40 && !v.mu.g && ch(w, .4) ? 'fest' : 'schiff', { o: A.n, from: c.l.mu, p: undefined }, 3); buch(q ? 2 : 1, `${an} ${q ? pick(w, ['Beim Ausladen wurde gesungen. Man stand herum, tat beschäftigt und merkte sich den Anfang.', 'An Bord sang jemand, und in ' + v.n + ' ging niemand nach Hause.', 'Die Fracht war enttäuschend, das Lied nicht.']) : 'Es wurde gesungen, aber der Wind stand schlecht, und niemand verstand ein Wort.'}`); stimm(int(w, 3, 8)); }
    else if (k === 'flasche') flaschenlied(m, s, w, v, an, stimm, buch);
    else if (k === 'sage') {
      const l0 = c.l, dg = clamp(l0.dg + (ch(w, .5) ? 1 : 0), 1, 5), l = legend(w, l0.ty, v, l0.s, `Das geschah nicht hier, sondern auf ${A.n}${l0.y ? `, in deren Jahr ${l0.y}` : ''}: ${l0.tr}`, 1.3, l0.a || 0); if (l0.ty !== 'sage') delete l.a; l.dg = dg; l.ver = [{ y, x: stufe(l, dg), c: `So kam die Geschichte mit der ${mit(s.n)} aus ${A.n} an.`, by: '' }]; l.von = A.n;
      buch(2, `${an} Mitgebracht wurde vor allem eine Geschichte: ${S.quote(l.ver[0].x)} In ${v.n} erzählt man sie schon, als wäre sie hier passiert.`); stimm(int(w, 1, 5));
    } else if (k === 'leute') {
      const da = c.p.map(q => { const p = person(w, { n: q.n, f: q.f, s: q.s, v: v.id, k: 0, b: w.t - Math.max(228, q.al + (m.t - s.t0)), tr: q.tr, a: q.a, x: `kam mit der ${mit(s.n)} aus ${A.n}` }); if (!p.a) delete p.a; mem(w, p, `${A.n} wurde kleiner und kleiner. Dann war es ein Strich, dann war es weg.`, 7); return p; }), p = da[0], pr = S.pr(p);
      const G = { 0: [`Es sei nur zu Besuch, sagte ${pr.er}. Das ist jetzt ein Haushalt.`], 2: ['Die Miete war dort gestiegen, wegen Ausbruch.'], 3: [`In der Heimat hatte ${pr.er} versehentlich jemanden geduzt.`], 4: [`Einmal im Leben wollte ${pr.er} etwas sehen. Danach reiche es.`], 5: [`Dort war ${pr.er} überzählig gewesen. Es ging nicht auf.`], 6: ['Vermutlich nur vorübergehend. Der Koffer steht noch neben der Tür.'], 7: [`${Up(pr.seine)} Nummer war abgelaufen.`] }[A.a] || ['Mehr war nicht zu erfahren.'];
      buch(2, `${an} ${S.lib.list(da.map(L))} ${da.length > 1 ? 'stiegen aus und blieben' : 'stieg aus und blieb'}. ${pick(w, G)}`, da); stimm(int(w, 3, 8)); if (c.l && ch(w, .6)) S.sing(w, v, 'hochzeit', { p, o: A.n, from: c.l.mu }, 40);
    } else if (k === 'brauch') { if (v.cu.some(q => q.x === c.x)) return buch(1, `${an} Man stellte fest, dass man sich in manchem einig ist, und war darüber etwas enttäuscht.`); v.cu.push({ x: c.x, l: 0, y, von: A.n }); if (v.cu.length > 5) v.cu.shift(); buch(2, `${an} ${eigen(A.a)} zeigten, was man bei ihnen so macht. Seitdem gilt auch in ${v.n}: ${c.x}`); stimm(int(w, 2, 6)); }
    else if (k === 'husten') {
      const alt = shuffle(w, inV(w, v).filter(p => age(w, p) > 61)).slice(0, int(w, 0, 2)), t = `${an} An Bord war ein Husten. ${alt.length ? `Er blieb drei Wochen, probierte alle Betten aus und nahm ${S.lib.list(alt.map(L))} mit.` : 'Er blieb drei Wochen, fand aber niemanden, der zu ihm passte.'}`; buch(alt.length ? 2 : 1, t, alt); alt.forEach(p => S.lib.die(w, p, `starb an einem Husten aus ${A.n}`, true)); stimm(-int(w, 8, 20));
    } else if (k === 'zoff') { buch(2, `${an} ${pick(w, [`Der Dolmetscher übersetzte „Guten Morgen“ mit „Euer Dach ist hässlich“.`, 'Zur Begrüßung streckte man den Gästen die Zunge heraus, weil es hieß, das mache man dort so. Man macht es dort nicht so.', 'Man verwechselte das Gastgeschenk mit dem Abendessen.', 'Beide Seiten sangen zur Begrüßung ihr Lied, gleichzeitig und jede in den eigenen Tönen. Danach war auch die Stimmung verstimmt.', 'Man bot ihnen den besten Stuhl an. Er brach. Seitdem heißt es, das sei Absicht gewesen.'])}`); stimm(-int(w, 14, 30)); }
    else if (k === 'kunde') { buch(1, `${an} Sie hatte eine Neuigkeit dabei: ${S.quote(c.x)} Man beschloss, sie erst zu glauben, wenn eine zweite kommt.`); stimm(int(w, 0, 4)); }
    else if (k === 'gerede') { const z = hoeren(m, c.z); if (z) { const q = zelle(m.seed, ...ort(c.z)); buch(2, `${an} An Bord erzählte man von ${z.n}, ${wo(m, HEIM, c.z) === wo(m, HEIM, s.a) ? 'noch ein Stück weiter' : 'weit'} im ${wo(m, HEIM, c.z)}. ${q.raune}`); } else buch(1, `${an} Erzählt wurde viel, behalten wenig.`); stimm(2); }
    else if (k === 'sorry') { buch(3, `Nach ${c.n} ${c.n === 1 ? 'Jahr' : 'Jahren'} Funkstille kam wieder ein Boot aus ${A.n}, die „${s.n}“. An Bord: eine Entschuldigung, etwas feucht. ${pick(w, T.gast)}`); }
    else if (k === 'krieg') { buch(3, `${A.n} und ${B.n} liegen im Krieg, ${c.x}. ${pick(w, ['Man hat die Fischerboote angemalt, damit sie gefährlicher aussehen.', 'Kriegserklärung und Einladung zum Essen steckten im selben Umschlag.', 'Beide Flotten fahren nachts, deshalb ist man sich bisher nur in Briefen begegnet.'])}`); w.v.slice(0, 2).forEach(q => S.sing(w, q, 'krieg', { o: A.n }, 3)); }
    else if (k === 'schlacht') buch(2, `Die Flotte aus ${A.n} erschien vor ${v.n}. ${pick(w, ['Sie bestand aus zwei Booten und einem Schwein. Nach der Suppe fuhr sie wieder.', 'Es war neblig. Beide Seiten erklärten sich zum Sieger und riefen es einander zu.', 'Man bewarf sich bis zum Abend mit Rüben. Der Eintopf danach gilt als Waffenruhe.', 'Sie hatte sich in der Insel geirrt und bat um eine Karte.'])}`);
    else if (k === 'frieden') { buch(3, `Frieden zwischen ${A.n} und ${B.n}. ${pick(w, ['Man hatte vergessen, wer angefangen hat, und wollte nicht unhöflich sein.', 'Der Vertrag besteht aus einem Satz, und auch der ist durchgestrichen.', 'Beide Seiten zahlen einander denselben Betrag. Es ist sogar derselbe Beutel.'])}`); w.v.filter(q => q.mu && (Song.cur(q.mu).f || '').includes('M')).forEach(q => S.sing(w, q, 'frieden', { o: A.n }, 1)); }
    else if (k === 'bund') buch(3, `${A.n} und ${B.n} haben ein Bündnis geschlossen. ${pick(w, ['Unterschrieben wurde mit Suppe, weil die Tinte ins Wasser gefallen war.', 'Fällt eine der Inseln ins Meer, darf sie auf der anderen schlafen.', 'Man feierte drei Tage. Der vierte war nicht Teil des Vertrags.'])}`);
    else if (k === 'bruch') buch(3, `Das Bündnis zwischen ${A.n} und ${B.n} ist zerbrochen. Es hielt ${c.n} ${c.n === 1 ? 'Jahr' : 'Jahre'}. ${c.x}`);
    else if (k === 'stille') buch(2, `Mit ${A.n} redet man nicht mehr. ${pick(w, ['Die Boote fahren noch aus, drehen aber kurz vorher um.', 'Man grüßt nur noch mit eingezogenem Segel.', 'Selbst die Möwen nehmen einen Umweg.'])}`);
  }
  const shuffle = (w, a) => a.map(x => [rnd(w), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

  // Eine Melodie aus der Flaschenpost geht auf Reisen und muss sich in fremden Tönen zurechtfinden
  function flaschenlied(m, s, w, v0, an, stimm, buch) {
    const { q, mu, n } = s.c.l, A = m.k[s.a], heim = s.b === HEIM; w.fl = w.fl || []; let f = w.fl.find(f => f.n === q.n && f.a === q.a); const nur = () => buch(1, `${an} An Bord summte man „${q.n}“. In ${v0.n} kennt man das längst und summte es besser.`);
    if (f && S.singt(w, f.id).length) { stimm(2); return nur(); } const v = [v0, ...w.v].find(v => v.mu && !v.mu.fl && inV(w, v).some(p => adult(w, p))); if (!v) return nur();
    if (!f) { const alt = S.weicht(w); if (alt === false) return nur(); if (alt) w.fl.splice(w.fl.indexOf(alt), 1); f = { id: w.nid++, n: q.n, a: q.a, y: year(w.t), t0: w.t, v: v.id, vn: v.n, k: v.mu.k, by: '', o: q.o, ...(q.tx ? { tx: q.tx } : {}), h: [], von: A.n }; w.fl.push(f); } const zurueck = heim && f.h.length > 0;
    const p = pick(w, inV(w, v).filter(p => adult(w, p))); if (!f.by) f.by = p.n; const t = buch(3, zurueck ? `${an} Beim Ausladen pfiff jemand ein Lied, das man hier kannte und doch nicht: „${q.n}“. Es war einmal um die halbe Welt gefahren und hat Umwege im Gesicht.` : `${an} In einer Kiste lag ein Lied, „${q.n}“, von ${q.a}. ${L(p)} sang es nach, so gut das mit hiesigen Tönen geht.`, [p]);
    S.lib.uebernimm(w, { n: A.n, mu: { ...mu, fl: f.id, ...(mu.txt ? { txt: mu.txt } : {}) } }, v, zurueck ? 'heim' : 'uebersee', p); stimm(int(w, 5, 10)); return t;
  }

  // ---------- Der Verkehr eines Monats ----------
  const beide = (m, r, c) => { for (const [a, b] of [[r.a, r.b], [r.b, r.a]]) m.s.push({ i: m.nid++, a, b, t0: m.t, t1: m.t, n: '', c }); };
  const stand = (r, m, st) => { r.st = st; r.st0 = m.t; };
  function verkehr(m, welt) {
    const zuhaus = Object.values(m.w).filter(r => r.a === HEIM && !['krieg', 'stille'].includes(r.st)).length || 1;
    for (const key in m.w) {
      const r = m.w[key], A = m.k[r.a], B = m.k[r.b], nah = r.a === HEIM; if (ch(m, .03)) r.f = clamp(r.f + (welt[r.a] || welt[r.b] ? -Math.sign(r.f) : int(m, -2, 4)), -100, 90);
      if (r.zur && m.t >= r.zur.t) heimkehr(m, r, welt); if (!r.n) { if (m.t >= r.t1) hinterher(m, r, welt); continue; }
      const weitersagen = (i, x, k) => { if (!nah && !welt[r.a] && !welt[r.b]) kunde(m, i, x, r.a, r.b, k); };
      if (r.st === 'krieg') { const n = m.t - r.st0; if (n > 14 && ch(m, .035)) { stand(r, m, ''); r.f = int(m, 0, 15); beide(m, r, { k: 'frieden' }); weitersagen(2, `Frieden zwischen ${A.n} und ${B.n}. Beide sind stolz und etwas verlegen.`, 'frieden'); } else if (ch(m, .045)) { const [a, b] = ch(m, .5) ? [r.a, r.b] : [r.b, r.a]; auslaufen(m, a, b, { k: 'schlacht' }); } continue; }
      if (r.st === 'stille') { const n = m.t - r.st0; if (n > 40 && ch(m, .03)) { stand(r, m, ''); r.f = 5; const [a, b] = ch(m, .5) ? [r.a, r.b] : [r.b, r.a]; auslaufen(m, a, b, { k: 'sorry', n: Math.max(1, Math.round(n / 12)) }); } continue; }
      const p = (nah ? Math.min(.034, .13 / zuhaus) : .012) * (r.st === 'bund' ? 1.4 : 1); if (A.x || welt[r.a]) if (ch(m, p)) fahre(m, r.a, r.b, welt); if (B.x || welt[r.b]) if (ch(m, p)) fahre(m, r.b, r.a, welt);
      if (r.st === 'bund' && ch(m, .0045)) { const n = Math.max(1, Math.round((m.t - r.st0) / 12)), x = pick(m, BRUCH); stand(r, m, ''); r.f = -int(m, 5, 75); beide(m, r, { k: 'bruch', n, x }); weitersagen(3, `Das Bündnis zwischen ${A.n} und ${B.n} ist zerbrochen. Es hielt ${n} ${n === 1 ? 'Jahr' : 'Jahre'}. ${x}`, 'bruch'); continue; }
      if (r.st !== 'bund' && r.n > 4 && ch(m, .0013)) r.f = clamp(r.f - int(m, 25, 80), -100, 100); // schlechte Laune braucht keinen Grund
      if (r.f < -48 && ch(m, .06)) { const x = pick(m, KRIEG); stand(r, m, 'krieg'); beide(m, r, { k: 'krieg', x }); weitersagen(3, `${A.n} und ${B.n} liegen im Krieg, ${x}.`, 'krieg'); }
      else if (r.f < -26 && r.st !== 'bund' && ch(m, .04)) { stand(r, m, 'stille'); beide(m, r, { k: 'stille' }); weitersagen(2, `${A.n} und ${B.n} reden nicht mehr miteinander. Man hört es bis hierher.`, 'stille'); }
      else if (r.f > 45 && r.st !== 'bund' && ch(m, .03)) { stand(r, m, 'bund'); beide(m, r, { k: 'bund' }); weitersagen(2, `${A.n} und ${B.n} haben ein Bündnis geschlossen, gegen niemand Bestimmten.`, 'bund'); }
      else if (r.st === 'bund' && r.f < 8) stand(r, m, '');
    }
  }
  // Ein Monat auf See und auf allen wachen Inseln. welt: { '0,0': Heimat, weitere wache Inseln }
  function monat(m, welt) { const h = welt[HEIM]; S.tick(h); m.t = h.t; verkehr(m, welt); anlegen(m, HEIM, h); for (const id in welt) if (id !== HEIM) nachholen(m, id, welt[id]); for (const id in m.h) if (m.h[id].length && m.t - m.h[id][0].t > 3) m.h[id] = m.h[id].filter(q => m.t - q.t < 3); }

  // ---------- Auskunft ----------
  const lage = r => !r || !r.n ? null : r.st === 'krieg' ? { t: 'Krieg', x: 'Es ist noch niemand zu Schaden gekommen, aber alle sind sehr beleidigt.' } : r.st === 'stille' ? { t: 'Funkstille', x: 'Man redet nicht mehr miteinander, das aber laut.' } : r.st === 'bund' ? { t: 'Bündnis', x: 'Man leiht sich Boote und bringt sie sogar zurück.' } : r.f > 35 ? { t: 'Gute Nachbarn', x: 'Man winkt, bevor man das Schiff erkennt.' } : r.f > -8 ? { t: 'Handel', x: 'Man tauscht Dinge, die beide nicht brauchen.' } : { t: 'Gespannt', x: 'Man zählt nach dem Besuch die Löffel.' };
  const zuSehen = (m, id) => [...(m.h[id] || []).filter(q => m.t - q.t < 2).map(q => ({ ...q, da: 1 })), ...m.s.filter(s => s.b === id && s.t1 > m.t - 1 && s.t1 - m.t <= 1 && s.n && s.c.k !== 'schlacht').map(s => ({ i: s.i, n: s.n, a: m.k[s.a].a, von: s.a, t: s.t1, da: 0 }))]; // was man vom Strand aus sieht
  const gut = m => !!m && m.ver === 1 && m.k && m.k[HEIM] && Array.isArray(m.s) && Array.isArray(m.log) && m.w && m.h;
  return { Z, HEIM, ZEICHEN, FRACHT, zelle, ort, weit, dauer, nachbarn, wo, neu, hoeren, geburt, nachholen, entdecke, wasser, schlafe, auszug, route, oeffne, monat, anlegen, lande, auslaufen, fahre, lage, zuSehen, kunde, ding, gut };
})(typeof Sim !== 'undefined' ? Sim : require('./sim.js'), typeof Song !== 'undefined' ? Song : require('./song.js'), typeof Voelker !== 'undefined' ? Voelker : require('./voelker.js'));
if (typeof module !== 'undefined') module.exports = Meer;
