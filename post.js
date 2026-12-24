// Flaschenpost: das Fenster, in dem eine Melodie in die Flasche kommt. Aus einer Datei, von der Klaviatur oder zur Probe.
// Zeigt das Original und daneben, was das Dorf daraus machen wird. Geworfen wird in app.js.
const createPost = ({ el, snd, laut, werfen }) => {
  const S = Sim, F = Flasche, dlg = document.getElementById('dFlasche'), fehlt = '–', clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  let w = null, v = null, stufe = 'quelle', D = null, wahl = {}, o = null, d = null, dmu = null, titel = '', von = '', T = null, tippte = false, blatt = [], knopf = [], stand = null, meldung = '';

  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z" fill="currentColor"/></svg>';
  const datei = el('input', { type: 'file', hidden: '', 'aria-label': 'Notendatei' }), feld = (l, x) => el('label', {}, el('span', {}, l), x), liste = (o, wert, tun, name) => { const s = el('select', { 'aria-label': name, onchange: e => tun(e.target.value) }, ...o.map(([k, t]) => el('option', { value: k }, t))); s.value = String(wert); return s; };
  datei.addEventListener('change', () => { const f = datei.files[0]; datei.value = ''; if (f) lies(f); });
  async function lies(f) {
    meldung = ''; try { if (f.size > 2e7) throw Object.assign(new Error('Die Datei ist zu groß für eine Flasche.'), { klar: 1 }); lade(await F.oeffne(await f.arrayBuffer(), f.name)); if (!titel) { titel = f.name.replace(/\.[^.]*$/, '').replace(/[{}|<>]/g, '').slice(0, 42).trim(); zeig(); } }
    catch (e) { if (!e || !e.klar) console.warn('Noten:', e); meldung = e && e.klar ? e.message : 'Diese Datei kann ich nicht lesen. Exportiere sie im Notenprogramm noch einmal als MusicXML.'; if (stufe === 'pruefen' && !o) stufe = 'quelle'; zeig(); }
  }
  function lade(D1, w1) { const si = D1.beste, A = F.ausschnitt(D1, si); D = D1; wahl = { si, von: A.von, bis: A.bis, ...w1 }; titel = D.titel || titel; von = D.von || von; stufe = 'pruefen'; meldung = ''; tippte = !!w1; zeig(); }

  // ---------- Aufbau ----------
  const fehler = () => el('p', { class: 'fehl', role: 'alert' }, meldung), zu = t => el('button', { class: 'no', onclick: () => dlg.close() }, t);
  function zeig() {
    if (snd.now() && /^post/.test(snd.now().id)) snd.stop(); blatt = []; knopf = []; stand = null; dlg.replaceChildren(...{ quelle, tippen, pruefen }[stufe](), datei); if (stufe === 'pruefen') rechne(); if (stufe === 'tippen') notiere(); dlg.scrollTop = 0;
  }
  function quelle() {
    return [el('h2', {}, 'Flaschenpost'), el('p', {}, 'Steck eine Melodie in eine Flasche und wirf sie ins Meer. Ein Dorf findet sie und singt sie, so gut es kann. Danach wird sie vererbt, und jede Generation macht etwas anderes daraus.'),
      el('div', { class: 'opts wahl' }, ...[['Noten öffnen', 'MusicXML aus Sibelius, MuseScore oder Dorico', () => datei.click()], ['Selbst tippen', 'Auf einer Klaviatur, auch am Handy', () => { T ||= { N: [], met: '4/4', ton: 0, auf: 0, l: 48, p: false, tri: false, ok: 60 }; stufe = 'tippen'; meldung = ''; zeig(); }], ['Probeflasche nehmen', 'Eine fertige Melodie, zum Ausprobieren', () => lade(F.PROBE())]].map(([a, b, f]) => el('button', { onclick: f }, el('b', {}, a), el('small', {}, b)))),
      meldung ? fehler() : null, el('details', {}, el('summary', {}, 'So kommt die Melodie aus Sibelius hierher'), el('p', {}, 'Wähle in Sibelius „Datei > Exportieren > MusicXML“ und öffne die neue Datei hier oder zieh sie in dieses Fenster. Ob gepackt oder nicht, ist egal.'), el('p', {}, 'Einstimmig reicht. Bei mehreren Stimmen suchst du dir eine aus. Text unter den Noten singt das Dorf mit.')), zu('Doch nichts')].filter(Boolean);
  }

  // ---------- Prüfen und werfen ----------
  const name = (r, q) => Song.keyName({ k: 0, r, h: [] }, { m: q, n: [[[0, 4]]], u: [] });
  let P = {}; // die Stellen im Fenster, die sich beim Umstellen ändern
  function pruefen() {
    const A = F.ausschnitt(D, wahl.si), nr = i => D.takte[i].nr || String(i + (D.takte[0].auf ? 0 : 1)), viele = D.stimmen.length > 1, lang = A.letzt - A.erst > 0; P = { a: el('div', { class: 'host' }), b: el('div', { class: 'host' }), ah: el('p', { class: 'fuss' }), bh: el('div'), at: el('small'), bt: el('small'), ton: el('div'), los: el('button', { class: 'go', onclick: los }, 'Ins Meer werfen'), e: el('p', { class: 'fehl', role: 'alert' }) };
    const bis = von => { const n = Math.min(A.strecke(von), von + F.MAX - 1); return Array.from({ length: n - von + 1 }, (_, i) => [von + i, nr(von + i)]); }, ganz = A.erst;
    P.a.dataset.id = 'post-o'; P.b.dataset.id = 'post-d'; const pa = taste('post-o', 'Original'), pb = taste('post-d', 'So singt es das Dorf');
    return [el('h2', {}, 'Was ist drin?'),
      el('div', { class: 'reihe' }, feld('Titel', el('input', { maxlength: 42, autocomplete: 'off', placeholder: 'Ohne Titel', value: titel, oninput: e => { titel = e.target.value; } })), feld('Absender', el('input', { maxlength: 32, autocomplete: 'off', placeholder: 'Niemand', value: von, oninput: e => { von = e.target.value; } }))),
      el('p', { class: 'fuss' }, 'Der Absender wird auf der Insel zur Sagengestalt. Such dir einen Namen aus, mit dem du leben kannst.'),
      viele || lang ? el('div', { class: 'reihe' }, viele ? feld('Stimme', liste(D.stimmen.map((s, i) => [i, s.name + (s.text ? ', mit Text' : '')]), wahl.si, x => { const B = F.ausschnitt(D, +x); wahl = { si: +x, von: B.von, bis: B.bis }; zeig(); }, 'Stimme')) : null, lang ? feld('Von Takt', liste(Array.from({ length: A.letzt - ganz + 1 }, (_, i) => [ganz + i, nr(ganz + i)]), wahl.von, x => { const B = bis(+x); wahl = { si: wahl.si, von: +x, bis: B[B.length - 1][0] }; zeig(); }, 'Von Takt')) : null, lang ? feld('Bis Takt', liste(bis(wahl.von), wahl.bis, x => { wahl = { si: wahl.si, von: wahl.von, bis: +x }; rechne(); }, 'Bis Takt')) : null) : null,
      el('div', { class: 'box fl' }, el('div', { class: 'sh' }, el('span', { class: 'st' }, el('b', {}, 'In der Flasche'), P.at), pa), P.a, P.ah, P.ton),
      el('div', { class: 'box fl' }, el('div', { class: 'sh' }, el('span', { class: 'st' }, el('b', {}, 'Was das Dorf daraus macht'), P.bt), pb), feld('Angespült wird sie bei', liste(w.v.filter(x => x.mu).map(x => [x.id, x.n + (x.k ? ', Schummerlinge' : '')]), v.id, x => { v = S.vill(w, +x); rechne(); }, 'Dorf')), P.b, P.bh),
      S.weicht(w) ? el('p', { class: 'fuss' }, `„${S.weicht(w).n}“ von ${S.weicht(w).a} singt niemand mehr. Das Meer nimmt es mit, wenn du diese Flasche wirfst. Die Noten kannst du vorher unter Musik mitnehmen.`) : null, P.e, el('div', { class: 'two' }, P.los, el('button', { class: 'no', onclick: () => { stufe = tippte ? 'tippen' : 'quelle'; meldung = ''; zeig(); } }, tippte ? 'Weiter tippen' : 'Andere Melodie'), zu('Später'))].filter(Boolean);
  }
  function rechne() {
    P.e.textContent = meldung; try { o = F.original(D, wahl); d = F.dorf(o, S.k01(v)); } catch (e) { o = d = null; if (!e.klar) console.warn(e); P.e.textContent = e.klar ? e.message : 'Aus diesen Takten wird kein Lied. Nimm einen anderen Ausschnitt.'; }
    P.los.disabled = !d; if (!d) { P.a.replaceChildren(); P.b.replaceChildren(); return; } const k = S.k01(v), m = v.old || v.mu, W = F.HINWEIS, zahl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    dmu = Song.flasche(k, d.v, 1, 0, { r: k ? m.r : o.r, i: m.i, fl: 1, n: '', s: 'm', t: d.t }); const dv = Song.cur(dmu); if (!d.t) dv.t = '';
    P.at.textContent = `${name(o.r, o.m)}, ${Song.zaehler(o.b).join('/')}-Takt, ${zahl(o.n.length, 'Takt', 'Takte')}`; P.bt.textContent = `${Song.keyName(dmu, dv)}, ${Song.INS[k][m.i]}`;
    P.ah.textContent = D.extra.map(x => W[x]).filter(Boolean).join(' '); P.bh.replaceChildren(...d.hin.map(h => el('p', { class: 'fuss' }, h)), ...(d.t ? [] : [el('p', { class: 'fuss' }, 'Den Text dichtet das Dorf selbst.')]));
    P.ton.replaceChildren(...(o.tonarten.length > 1 && !tippte ? [feld('Tonart, falls ich falsch geraten habe', liste(o.tonarten.map(x => [x.r + '.' + x.q, name(x.r, x.q)]), o.r + '.' + o.m, x => { const [r, q] = x.split('.').map(Number); wahl = { ...wahl, r, q }; rechne(); }, 'Tonart'))] : [])); male();
  }
  function male() { // Noten zeichnen, erst wenn das Fenster offen ist und eine Breite hat
    if (!d || !dlg.open) return; blatt = []; const omu = { k: 0, r: o.r, i: 0, h: [o], fl: 1 };
    [[P.a, 'post-o', omu, o, { hz: o.hz, label: 'Noten: das Original' }], [P.b, 'post-d', dmu, Song.cur(dmu), { label: 'Noten: die Fassung des Dorfs' }]].forEach(([h, id, mu, ver, x]) => { const s = createScore.make(mu, ver, Math.min(620, h.clientWidth || 300), x); h.replaceChildren(s); blatt.push({ el: s, id, ver }); });
  }
  function taste(id, t) { const b = el('button', { class: 'play', 'aria-label': t + ' spielen', onclick: () => hoer(id) }); b.innerHTML = PLAY; knopf.push({ b, id, t }); return b; }
  async function hoer(id) { const q = snd.now(); if (q && q.id === id) { snd.stop(); return marke(); } if (!d || !await laut()) return; snd.start(id === 'post-o' ? orig(o, id) : { id, mu: dmu, ver: Song.cur(dmu), manual: true, pop: S.inV(w, v).length }); marke(); }
  // Das Original spielt eine Stimme allein, in der Lage, in der es geschrieben ist
  const orig = (o, id) => { const N = [...(o.u || []), ...o.n.flat()].filter(x => x[0] !== null), mitte = N.reduce((s, x) => s + x[0], 0) / (N.length || 1) * 12 / 7 + o.hz; return { id, mu: { k: 0, r: o.r, i: 0, h: [o], fl: 1 }, ver: o, manual: true, pop: 1, hz: o.hz, nur: mitte < 57 ? 'laute' : 'floete' }; };
  function marke() { const q = snd.now(); for (const k of knopf) { const an = !!q && q.id === k.id; if (k.b.dataset.an !== String(an)) { k.b.dataset.an = an; k.b.innerHTML = an ? STOP : PLAY; k.b.setAttribute('aria-label', an ? 'Anhalten' : k.t + ' spielen'); } } }
  function los() {
    if (!d || !o) return; const { tonarten, text, ...rein } = o, f = { n: titel, a: von, o: { ...rein, y: S.year(w.t) }, v: d.v, t: d.t, r: o.r }; let n = 0; const m = [...o.u, ...o.n.flat()].filter(x => x[0] !== null).slice(0, 7).map(x => Song.pitch({ k: 0 }, o.m, x[0]) / 100 + (x[2] === '+' ? 1 : x[2] === '-' ? -1 : 0) + o.hz).map(x => { while (x + n < 72) n += 12; return x + n; });
    const id = v.id; snd.stop(); if (werfen(id, f, m) === false) { P.e.textContent = 'Das Meer ist voll: Acht Lieder aus Flaschen werden gerade gesungen. Warte, bis eins vergessen ist.'; return; } dlg.close(); D = o = d = null; T = null; titel = von = ''; stufe = 'quelle';
  }

  // ---------- Selbst tippen ----------
  const TONART = [['C-Dur', 0, 1], ['G-Dur', 1, 1], ['D-Dur', 2, 1], ['A-Dur', 3, 1], ['E-Dur', 4, 1], ['F-Dur', -1, 1], ['B-Dur', -2, 1], ['Es-Dur', -3, 1], ['As-Dur', -4, 1], ['a-Moll', 0, 4], ['e-Moll', 1, 4], ['h-Moll', 2, 4], ['fis-Moll', 3, 4], ['cis-Moll', 4, 4], ['d-Moll', -1, 4], ['g-Moll', -2, 4], ['c-Moll', -3, 4], ['f-Moll', -4, 4], ['d dorisch', 0, 3], ['g mixolydisch', 0, 2], ['f lydisch', 0, 0], ['e phrygisch', 0, 5]];
  const TAKT = ['2/4', '3/4', '4/4', '5/4', '6/4', '7/4', '2/2', '3/2', '3/8', '5/8', '6/8', '7/8', '9/8', '12/8'], WERT = [[192, 'Ganze', '6'], [96, 'Halbe', '5'], [48, 'Viertel', '4'], [24, 'Achtel', '3'], [12, 'Sechzehntel', '2']];
  const bild = l => { const hohl = l > 48, q = l < 48; return `<svg viewBox="0 0 24 24" aria-hidden="true" style="stroke-width:1.7"><ellipse cx="${l === 192 ? 12 : 10}" cy="18" rx="${l === 192 ? 5 : 3.900}" ry="2.900" transform="rotate(-18 ${l === 192 ? 12 : 10} 18)" ${hohl ? '' : 'fill="currentColor"'}/>${l === 192 ? '' : '<path d="M13.700 17V3.500"/>'}${q ? '<path d="M13.700 3.500c.6 3.200 5 3.600 4.400 8.200"/>' : ''}${l === 12 ? '<path d="M13.700 7.300c.6 3.200 5 3.600 4.400 8.200"/>' : ''}</svg>`; };
  const NATUR = [0, 2, 4, 5, 7, 9, 11], vz = fi => { const s = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < Math.abs(fi); i++) s[fi > 0 ? [3, 0, 4, 1, 5, 2, 6][i] : [6, 2, 5, 1, 4, 0, 3][i]] = Math.sign(fi); return s; }, leiter = () => { const s = vz(TONART[T.ton][1]); return NATUR.map((x, i) => (x + s[i] + 12) % 12); };
  const NAMEN = ['c', 'cis', 'd', 'es', 'e', 'f', 'fis', 'g', 'as', 'a', 'b', 'h'], tonname = m => NAMEN[m % 12] + (m >= 60 ? "'".repeat(Math.floor(m / 12) - 4) : m < 48 ? ' groß' : ''), dauer = () => T.l * (T.p ? 1.5 : 1) * (T.tri ? 2 / 3 : 1);
  function tippen() {
    P = { n: el('div', { class: 'host tipp', 'aria-live': 'off' }), k: el('div', { class: 'klav' }), w: el('div', { class: 'wert' }), e: el('p', { class: 'fuss' }), z: el('button', { class: 'go', onclick: fertig }, 'Weiter') };
    return [el('h2', {}, 'Selbst tippen'), el('div', { class: 'reihe drei' }, feld('Takt', liste(TAKT.map(x => [x, x]), T.met, x => { T.met = x; T.auf = 0; zeig(); }, 'Takt')), feld('Tonart', liste(TONART.map((x, i) => [i, x[0]]), T.ton, x => { T.ton = +x; notiere(); }, 'Tonart')), feld('Auftakt', liste([[0, 'keiner'], [24, 'ein Achtel'], [48, 'ein Viertel'], [72, 'drei Achtel'], [96, 'eine Halbe']].filter(x => x[0] < Song.MET[F.takt(T.met)].bar * 12), T.auf, x => { T.auf = +x; notiere(); }, 'Auftakt'))),
      P.n, P.w, P.k, P.e, el('div', { class: 'two' }, P.z, el('button', { class: 'no', onclick: () => { stufe = 'quelle'; zeig(); } }, 'Zurück'), zu('Später'))];
  }
  const merk = tu => { const a = document.activeElement, n = a && P.w && (P.w.contains(a) || P.k.contains(a)) ? a.getAttribute('aria-label') || a.textContent : null; tu(); if (n) { const b = [...P.w.querySelectorAll('button'), ...P.k.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent) === n); if (b) b.focus({ preventScroll: true }); } }; // Neu gezeichnete Knöpfe behalten den Fokus
  function notiere() { merk(schreibe); }
  function schreibe() {
    const [, fi, q] = TONART[T.ton], N = T.N, t = N.reduce((s, x) => s + x.l, 0), voll = Song.MET[F.takt(T.met)].bar * 12, takte = Math.ceil(Math.max(0, t - T.auf) / voll - 1e-6), toene = N.filter(x => x.m !== null).length; T.voll = takte >= F.MAX;
    P.z.disabled = toene < 3; if (toene) { const D1 = daten(), r = Song.ROOT.findIndex(x => x.q === fi - Song.MODE[q].q), a = D1.takte[0].auf ? 1 : 0; try { const o1 = F.original(D1, { si: 0, von: Math.min(a, D1.takte.length - 1), bis: D1.takte.length - 1, r, q, frei: 1 }); P.n.replaceChildren(createScore.make({ k: 0, r: o1.r, i: 0, h: [o1], fl: 1 }, o1, Math.min(620, P.n.clientWidth || 300), { hz: o1.hz, label: `Deine Melodie bisher, ${toene} Töne` })); P.n.scrollTop = 1e6; } catch (e) { console.warn(e); } } else P.n.replaceChildren(el('p', { class: 'none' }, 'Wähle eine Notenlänge und tippe auf die Tasten.'));
    P.e.textContent = T.voll ? `Mehr als ${F.MAX} Takte passen nicht in die Flasche.` : matchMedia('(hover:hover) and (min-width:700px)').matches ? 'Mit der Tastatur geht es wie in Sibelius: Buchstaben für Töne, 2 bis 6 für die Länge, Punkt, 0 für die Pause, Pfeile zum Verschieben, mit Strg oder cmd um eine Oktave.' : toene && toene < 3 ? 'Ab drei Tönen ist es eine Melodie.' : '';
    P.w.replaceChildren(...WERT.map(([l, n]) => { const b = el('button', { 'aria-pressed': String(T.l === l), 'aria-label': n, title: n, onclick: () => { T.l = l; notiere(); } }); b.innerHTML = bild(l); return b; }), el('button', { 'aria-pressed': String(T.p), title: 'Punktiert', onclick: () => { T.p = !T.p; T.tri = false; notiere(); } }, 'Punkt'), el('button', { 'aria-pressed': String(T.tri), title: 'Triole', onclick: () => { T.tri = !T.tri; T.p = false; notiere(); } }, 'Triole'), el('button', { onclick: () => setz(null) }, 'Pause'), el('button', { onclick: weg, ...(N.length ? {} : { disabled: '' }) }, 'Zurück'));
    klaviatur();
  }
  function klaviatur() {
    const n = clamp(Math.floor((P.k.clientWidth || 320) / 43), 7, 15), S = NATUR, W = [], B = [], tip = m => el('button', { 'aria-label': tonname(m), onclick: () => setz(m) }); T.ok = clamp(T.ok, 36, 84 - 12 * Math.floor((n - 1) / 7) + 12);
    for (let i = 0; i < n; i++) { const m = T.ok + 12 * Math.floor(i / 7) + S[i % 7], b = tip(m); if (i % 7 === 0) b.append(el('small', {}, tonname(m))); W.push(b); if ([0, 1, 3, 4, 5].includes(i % 7) && i < n - 1) { const s = tip(m + 1); s.style.left = `calc(${(i + 1) * 100 / n}% - ${31 / n}%)`; s.style.width = 62 / n + '%'; B.push(s); } }
    P.k.replaceChildren(el('div', { class: 'tasten' }, el('div', { class: 'ws' }, ...W), ...B), el('div', { class: 'two' }, el('button', { class: 'no', onclick: () => { T.ok -= 12; merk(klaviatur); } }, 'Oktave tiefer'), el('button', { class: 'no', onclick: () => { T.ok += 12; merk(klaviatur); } }, 'Oktave höher')));
  }
  const daten = () => { const [, fi, q] = TONART[T.ton]; return F.getippt(T.N, { met: T.met, fi, mode: q === 1 ? 'major' : q === 4 ? 'minor' : '', auf: T.auf, q: 0, titel }); };
  async function setz(m) { if (T.voll) return; T.N.push({ m, l: dauer() }); notiere(); if (m !== null && await laut(true)) snd.ton(m, dauer() / 100); }
  function weg() { T.N.pop(); notiere(); }
  function fertig() { const [, fi, q] = TONART[T.ton]; if (T.N.filter(x => x.m !== null).length < 3) return; lade(daten(), { r: Song.ROOT.findIndex(x => x.q === fi - Song.MODE[q].q), q }); }
  document.addEventListener('keydown', e => { // Eingabe wie in Sibelius
    if (!dlg.open || stufe !== 'tippen' || /^(INPUT|SELECT)$/.test(e.target.tagName) || e.altKey) return; const N = T.N, z = [...N].reverse().find(x => x.m !== null), k = e.key.toLowerCase(), i = 'cdefgah'.indexOf(k), fern = e.ctrlKey || e.metaKey; let neu = null;
    if (fern && !/^arrow/.test(k)) return; if (k.length === 1 && (i >= 0 || k === 'b')) { const pc = k === 'b' ? 10 : k === 'h' ? 11 : leiter()[i], a = z ? z.m : 67; let m = Math.floor(a / 12) * 12 + pc; while (m - a > 6) m -= 12; while (a - m > 6) m += 12; setz(clamp(m, 24, 107)); }
    else if (/^[2-6]$/.test(k)) { T.l = WERT.find(x => x[2] === k)[0]; T.tri = false; notiere(); } else if (k === '.' || k === ',') { T.p = !T.p; T.tri = false; notiere(); } else if (k === 't') { T.tri = !T.tri; T.p = false; notiere(); } else if (k === '0') setz(null); else if (k === 'backspace' || k === 'delete') weg();
    else if (z && (k === 'arrowup' || k === 'arrowdown')) { const r = k === 'arrowup' ? 1 : -1, L = leiter(); neu = z.m; if (fern) neu += 12 * r; else do neu += r; while (!L.includes((neu + 120) % 12)); } else if (z && (k === '+' || k === '-')) neu = z.m + (k === '+' ? 1 : -1); else return;
    e.preventDefault(); if (neu !== null && neu > 23 && neu < 108) { z.m = neu; notiere(); laut(true).then(x => x && snd.ton(neu, .4)); }
  });

  // ---------- Hereinziehen ----------
  for (const t of ['dragenter', 'dragover']) dlg.addEventListener(t, e => { e.preventDefault(); dlg.classList.add('zieh'); }); for (const t of ['dragleave', 'drop']) dlg.addEventListener(t, e => { e.preventDefault(); if (t === 'drop' || e.target === dlg) dlg.classList.remove('zieh'); });
  dlg.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) lies(f); }); dlg.addEventListener('close', () => { const q = snd.now(); if (q && /^post/.test(q.id)) snd.stop(); });
  let breit = 0; addEventListener('resize', () => { if (!dlg.open || Math.abs(dlg.clientWidth - breit) < 8) return; breit = dlg.clientWidth; if (stufe === 'pruefen') male(); if (stufe === 'tippen') notiere(); });

  return {
    auf(w1, v1) { if (v !== v1 || w !== w1) { v = v1; w = w1; } dlg.showModal(); breit = dlg.clientWidth; zeig(); }, get offen() { return dlg.open; }, orig,
    frame() { if (!dlg.open) return; const q = snd.now(); for (const b of blatt) if (q && q.id === b.id && q.ver === b.ver) b.el.mark(q.b, q.j, q.line); else b.el.mark(null, 0, -1); marke(); }
  };
};
