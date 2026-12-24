// Das Konzert: lässt aus der Chronik eine Sinfonie schreiben, holt das Orchester auf die Bühne und führt Kamera, Programmheft und Partitur durch die Musik.
const createKonzert = ({ el, snd, view, calm, ende }) => {
  const $ = id => document.getElementById(id), BODY = document.body, B = $('kB'), szene = $('scene');
  const mmss = s => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, warte = ms => new Promise(r => setTimeout(r, ms)), luft = () => new Promise(r => setTimeout(r, 30));
  const plan = M => Orchester.zeitplan(M), tempo = M => M.unter || (M.tempo.find(x => x.tx && !x.t2) || {}).tx || '';
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', POST = '<svg class="fzei" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 2.500h4V7l2.300 3.200q.7 1 .7 2.200V20a1.800 1.800 0 0 1-1.800 1.800H8.800A1.800 1.800 0 0 1 7 20v-7.600q0-1.200.7-2.200L10 7zM9.200 13v5.500h5.600V13z" fill="currentColor" fill-rule="evenodd"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" fill="currentColor"/></svg>';
  let K = null, letzte = null, bank = {}, buehne = null, laden = null, anteil = 0, stimmt = 0, pult = null, sicht = 'heft', speicher = null, wache = null, kT = 0, kD = 0, tT = 0, gerollt = 0, zieht = false;

  // ---------- Das Orchester kommt ----------
  function orchester() { // einmal je Besuch. Während noch Instrumente eintreffen, stimmen die anderen schon
    return laden ||= (async () => {
      bank = {}; buehne = Orchester.buehne(snd.ctx, bank); let gestimmt = false; const k = K, M = k && k.S && k.S.saetze[0];
      await Orchester.lade(snd.ctx, async f => { const r = await fetch('klang/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }, p => {
        anteil = Math.min(.99, p); stand();
        if (!gestimmt && K && K.st === 'laedt' && ['ob', 'vl', 'va', 'vc', 'kb'].every(x => bank[x])) { gestimmt = true; const fl = M && M.spuren.fl1 ? M.spuren.fl1.slice().sort((a, b) => a.t - b.t).slice(4, 15).map(e => [e.p[0][1], Math.max(.09, e.l / 48 * .22)]) : []; stimmt = performance.now() + buehne.einstimmen(fl) * 1000 + 900; karte('', 'Das Orchester stimmt', 'Die zweite Oboe stimmt dagegen.'); }
      }, bank); anteil = 1; stand();
    })().catch(e => { laden = null; anteil = 0; throw e; });
  }

  // ---------- Spielen ----------
  async function los(i = K.i, ab = K.ab) {
    const k = K, M = k && k.S && k.S.saetze[i]; if (!M || M.fehlt) return; const m = ++k.lauf, gilt = () => K === k && m === k.lauf; clearTimeout(k.uhr); const wechsel = k.i !== i; k.i = i; k.ab = ab; k.q = k.b = k.qt = -1; if (view) view.ruhe(); if (wechsel) { heft(); aufschlagen(); if (sicht === 'noten') noten(); }
    if (!snd.on || !snd.ctx || snd.ctx.state !== 'running') { const ok = await snd.wake(); if (!gilt()) return; if (!ok) { k.st = 'stumm'; karte(); vorhang(false); return zustand(); } }
    if (anteil < 1) { k.st = 'laedt'; zustand(); karte('', 'Das Orchester sucht seine Stühle', 'Es sind weniger da als Leute.'); try { await orchester(); } catch (e) { console.warn('Orchester:', e); if (gilt()) { k.st = 'fehler'; karte(); vorhang(false); zustand(); } return; } if (!gilt()) return; }
    const rest = stimmt - performance.now(); if (rest > 0) { k.st = 'laedt'; zustand(); await warte(rest); if (!gilt()) return; } stimmt = 0;
    k.st = 'spielt'; if (ab < 1) { if (!$('kv').classList.contains('zu')) schnitt = true; karte(M.no || (k.S.saetze.length > 1 ? 'Zwischenspiel' : ''), k.S.saetze.length > 1 ? M.titel : k.S.titel, k.S.saetze.length > 1 ? tempo(M) : k.S.untertitel, 4800, schnitt); text(null); } else karte(); vorhang(false); buehne.spiel(M, ab, () => K === k && zuEnde(k, i)); wach(true); zustand();
  }
  function halt() { const k = K; if (!k) return; k.lauf++; clearTimeout(k.uhr); if (buehne) { if (k.st === 'spielt') k.ab = buehne.pause(); else buehne.stop(); } if (stimmt) stimmt = 0; if (k.st !== 'ende') k.st = 'pause'; karte(); vorhang(false); wach(false); zustand(); }
  function springe(sec, i = K.i) { const k = K; if (!k || !k.S) return; const spielte = k.st === 'spielt' || k.st === 'zwischen' || k.st === 'laedt'; if (spielte) return los(i, sec); const w = k.i !== i; k.i = i; k.ab = sec; k.q = k.b = k.qt = -1; if (view) view.ruhe(); if (k.st === 'ende') k.st = 'pause'; if (w) { heft(); aufschlagen(); if (sicht === 'noten') noten(); } zustand(); }
  const nachbar = d => { const s = K.S.saetze; for (let i = K.i + d; i >= 0 && i < s.length; i += d) if (!s[i].fehlt) return i; return -1; };
  function zuEnde(k, i) {
    const j = k.S.saetze.findIndex((M, n) => n > i && !M.fehlt), w = k.w, leute = Sim.living(w); k.ab = 0; k.lauf++; text(null);
    if (j < 0) { k.st = 'ende'; k.i = k.S.saetze.findIndex(M => !M.fehlt); wach(false); heft(); zustand(); buehne.klatschen(leute.length, 8); karte('Ende', `${leute.length} Leute klatschen`, 'Einige sind davon aufgewacht.', 11000); k.uhr = setTimeout(() => K === k && k.st === 'ende' && vorhang(true), 5200); if (view) { wo = 'alles'; dreht = .03; view.zeit(.785); view.fly(0, 0, 88, null, .55); } return; }
    const gross = leute.filter(p => Sim.adult(w, p)), wer = gross.find(p => p.tr.includes('lustig')) || gross.find(p => p.tr.includes('schwatzhaft')) || gross[0], ort = wer && Sim.vill(w, wer.v);
    const aus = k.S.saetze[i], ziege = /Ziege/.test((k.S.saetze.find(M => M.no === 'III') || {}).titel), sagt = aus.post ? ['Jemand sammelt die Flasche ein', 'Pfand gibt es hier nicht.'] : { I: wer ? [`${Sim.full(wer)} klatscht zwischen den Sätzen`, ort ? `Ganz ${ort.n} schaut auf den Boden.` : 'Alle schauen auf den Boden.'] : ['Kurze Pause', 'Niemand traut sich zu husten.'], II: ['Jemand hustet', 'Drei andere nutzen die Gelegenheit.'], III: ['Kurze Pause', ziege ? 'Die Ziege möchte nichts dazu sagen.' : 'Alle tun so, als hätten sie sich vertragen.'] }[aus.no] || ['Niemand klatscht', 'Das ist hier die höchste Form von Lob.'];
    k.st = 'zwischen'; k.i = j; const m = k.lauf; karte('', ...sagt); if (i === 0 && wer) setTimeout(() => K === k && m === k.lauf && buehne.klatschen(1, 2.6), 700); heft(); aufschlagen(); zustand(); if (sicht === 'noten') noten(); k.uhr = setTimeout(() => K === k && m === k.lauf && los(j, 0), 4300);
  }
  async function wach(x) { // Der Bildschirm soll während der Musik nicht ausgehen. Wo das nicht erlaubt ist, geht es auch ohne
    const regeln = document.permissionsPolicy || document.featurePolicy; try { if (regeln && regeln.allowsFeature && !regeln.allowsFeature('screen-wake-lock')) return; if (x && !wache && navigator.wakeLock) { wache = await navigator.wakeLock.request('screen'); wache.addEventListener('release', () => { wache = null; }); } else if (!x && wache) { const v = wache; wache = null; await v.release(); } } catch { wache = null; }
  }

  // ---------- Bild ----------
  function karte(oben = '', gross = '', unten = '', ms = 0, dunkel = false) { const c = $('kk'); clearTimeout(kT); clearTimeout(kD); c.classList.toggle('dunkel', dunkel); if (dunkel) kD = setTimeout(() => c.classList.remove('dunkel'), 1500); if (!gross) { c.hidden = true; return; } c.replaceChildren(...[oben && el('b', {}, oben), el('strong', {}, gross), unten && el('span', {}, unten)].filter(Boolean)); c.hidden = false; if (ms) kT = setTimeout(() => { c.hidden = true; }, ms); }
  const jahr = c => c.j === '' || c.j === undefined ? '' : 'Jahr ' + c.j;
  function text(c) { const t = $('kt'), u = $('kC'); clearTimeout(tT); if (!c || !c.x) { t.hidden = true; u.textContent = ''; return; } t.replaceChildren(...[jahr(c) && el('b', {}, jahr(c)), el('span', {}, c.x)].filter(Boolean)); t.hidden = false; u.replaceChildren(...[jahr(c) && el('b', {}, jahr(c) + '. '), c.x].filter(Boolean)); tT = setTimeout(() => { t.hidden = true; }, Math.max(7000, 3500 + c.x.length * 70)); }
  // Jahreszeit je Satz, als Monat: Die Tür geht in der längsten Nacht auf, danach wird es Frühling. Die Klage steht im Schnee
  const monat = (c, M) => { const spaet = c.t > M.t * .5; return c.mo !== undefined ? c.mo : M.no === 'I' ? 6 : M.no === 'II' ? c.nacht ? 11.9 : 3.5 : M.no === 'III' ? 9 : M.no === 'IV' ? c.lied || spaet || /Winter/.test(M.titel) ? .3 : 10.4 : spaet ? 6 : 3.6; };
  let mo = 6, ziel = 6, wo = '', dreht = .02, schnitt = false; // schnitt: Der nächste Satz beginnt mit einem neuen Bild
  function schuss(c, M) { // Kameraeinstellung zur Stelle: Dorf, Tür im Berg, offenes Meer oder die ganze Insel
    if (!view) return; const v = c.v && Sim.vill(K.w, c.v), spaet = c.t > M.t / 2, ort = c.ort || (v ? v.id : 'alles'), gleich = ort === wo; ziel = monat(c, M); wo = ort; dreht = ort === 'meer' ? .0035 : ort === 'tor' ? .008 : .02;
    view.treibgut(M.post && ort === 'meer'); const t = c.uhr !== undefined ? c.uhr : ort === 'meer' ? c.sturm ? .4 : spaet ? .785 : .26 : c.nacht ? .93 : ort === 'tor' ? .81 : /[Dd]ämmer/.test(c.x) || M.no === 'V' && M.cues.indexOf(c) > M.cues.length - 5 ? .785 : M.no === 'III' ? .7 : .46; view.zeit(t); if (c.sturm) view.storm(view.center.x, view.center.z);
    if (gleich) { if (ort !== 'meer' && ort !== 'tor' && !calm) view.dreh([34, 25, 44][K.n++ % 3], K.n % 2 ? .5 : -.35); } else { K.n = 0; if (ort === 'tor') view.door(25); else if (ort === 'meer') view.meer(spaet); else if (v) view.look(v, 35, .52); else view.fly(0, 0, 86, null, .6); }
    if (schnitt) { schnitt = false; mo = ziel; view.schnitt(ort === 'meer' && !spaet ? .235 : t); if (ort === 'meer' && !spaet) view.zeit(c.uhr || .26); }
    const q = M.tempo.filter(x => x.q && x.t <= c.t).pop(); view.sing(c.lied && v ? v.id : 0, q ? 60000 / q.q : 600);
  }
  function frame(dt) {
    const k = K; if (!k) return; const M = k.S && k.S.saetze[k.i], geht = k.st === 'spielt';
    if (view && szene.clientHeight > 40) { if (geht || k.st === 'ende') view.treib(dt * dreht, wo === 'meer' ? 1 : 1 - dt * .005); const d = (ziel - mo + 12) % 12, h = d > 9 ? d - 12 : d; mo = (mo + Math.sign(h) * Math.min(Math.abs(h), dt * 1.1) + 12) % 12; view.frame(k.w, dt, mo - k.w.t % 12, 0); }
    if (!M || M.fehlt) return; const P = plan(M), s = geht ? Math.min(P.len, buehne.jetzt()) : k.ab, t = P.tick(s);
    if (geht && snd.ctx.state !== 'running') { k.stockt = (k.stockt || 0) + dt; if (k.stockt > 1) { k.stockt = 0; return halt(); } } else k.stockt = 0;
    let q = -1, b = -1; if (geht || k.ab > 0) M.cues.forEach((c, i) => { if (c.t <= t + 1) { b = i; if (c.x) q = i; } }); if (b !== k.b) { k.b = b; if (b >= 0) schuss(M.cues[b], M); } if (q !== k.q) { k.q = q; hier(q); } if (q !== k.qt && (q < 0 || !geht || $('kk').hidden)) { k.qt = q; text(geht && q >= 0 ? M.cues[q] : null); } // erst der Titel, dann der Text
    if (sicht === 'noten' && pult) pult.folge(t);
    if ((k.ui = (k.ui || 0) - dt) < 0) { k.ui = .15; if (!zieht) leiste(s, P.musik); }
  }

  // ---------- Programmheft ----------
  const zeichen = svg => { const b = el('b', {}); b.innerHTML = svg; return b; };
  function heft() {
    const k = K; B.replaceChildren(); if (!k.S) { B.append(el('p', { class: 'none' }, 'Die Insel schreibt noch an den Noten.')); return; } const S = k.S, da = S.saetze.filter(M => !M.fehlt);
    S.saetze.forEach((M, i) => {
      const an = i === k.i && !M.fehlt; B.append(el('button', { class: 'satz' + (an ? ' an' : ''), disabled: M.fehlt ? '' : null, 'aria-current': an ? 'true' : null, onclick: () => los(i, 0) }, M.no ? el('b', {}, M.no) : zeichen(POST), el('span', {}, el('strong', {}, M.titel), el('small', {}, M.fehlt || tempo(M))), M.fehlt ? null : el('time', {}, mmss(plan(M).musik))));
      if (an) B.append(el('ol', { class: 'stellen' }, ...M.cues.map((c, n) => c.x ? el('li', { 'data-n': n }, el('button', { onclick: () => springe(Math.max(0, plan(M).ab(c.t) - .02), i) }, jahr(c) ? el('b', {}, jahr(c) + '. ') : null, c.x)) : null)));
    });
    B.append(el('div', { class: 'schluss' }, speicher ? el('button', { class: 'go', id: 'kSp', onclick: sichern }, 'Partitur für dein Notenprogramm speichern') : null, speicher ? el('p', {}, 'Eine ZIP-Datei mit MusicXML, für Sibelius, Dorico oder MuseScore: ' + (k.flasche ? 'die Partitur der Variationen und dazu das Original mit allen Fassungen, einstimmig.' : 'alle Sätze zusammen und jeder einzeln.')) : null,
      el('p', {}, `${mmss(da.reduce((s, M) => s + plan(M).musik, 0))} Minuten Musik in ${da.length} ${da.length === 1 ? 'Satz' : 'Sätzen'}. Solange das Konzert läuft, steht auf der Insel die Zeit still.`),
      el('p', {}, el('b', {}, 'Besetzung: '), 'Piccolo, 2 Flöten, 2 Oboen, Englischhorn, 2 Klarinetten, 2 Fagotte, 4 Hörner, 2 Trompeten, 3 Posaunen, Tuba, Pauken, Schlagzeug, Glockenspiel, Röhrenglocken, Celesta, Harfe, vierstimmiger Chor, Streicher.'),
      el('p', {}, 'Es spielen Aufnahmen aus dem SoundFont ', el('a', { href: 'https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/', target: '_blank', rel: 'noopener' }, 'MuseScore General'), ' (MIT-Lizenz, die Urheber stehen in klang/LIZENZ.txt). Die Noten setzt ', el('a', { href: 'https://www.verovio.org', target: '_blank', rel: 'noopener' }, 'Verovio'), ' (LGPL).')));
  }
  const aufschlagen = () => { const a = B.querySelector('.satz.an'); gerollt = -1e6; if (a) B.scrollTop += a.getBoundingClientRect().top - B.getBoundingClientRect().top - 10; };
  function hier(q) { // die laufende Stelle im Heft
    const li = [...B.querySelectorAll('.stellen li')]; for (const x of li) { const an = +x.dataset.n === q; if (x.classList.contains('an') !== an) { x.classList.toggle('an', an); x.firstChild.setAttribute('aria-current', an ? 'true' : 'false'); if (an && performance.now() - gerollt > 7000) { const a = x.getBoundingClientRect(), b = B.getBoundingClientRect(); if (a.top < b.top + 50 || a.bottom > b.bottom - 60) B.scrollTo({ top: B.scrollTop + a.top - b.top - b.height * .3, behavior: calm ? 'auto' : 'smooth' }); } } }
  }
  const stand = () => { if (K && K.st === 'laedt') $('kX').textContent = anteil < 1 ? `Das Orchester kommt, ${Math.round(anteil * 100)} %` : 'Das Orchester stimmt'; };
  const vorhang = x => $('kv').classList.toggle('zu', x); // Der Vorhang bleibt zu, solange gestimmt wird
  function zustand() { // Leiste und Knöpfe passend zu dem, was gerade geschieht
    const k = K; if (!k) return; const M = k.S && k.S.saetze[k.i], an = ['spielt', 'laedt', 'zwischen'].includes(k.st), b = $('kP'); b.innerHTML = an ? PAUSE : PLAY; b.setAttribute('aria-label', an ? 'Anhalten' : k.st === 'ende' ? 'Noch einmal von vorn' : 'Spielen'); b.disabled = !k.S;
    $('kX').textContent = k.st === 'leer' ? 'Die Insel hat das Blatt leer abgegeben. Versuch es in ein paar Jahren noch einmal.' : !k.S ? 'Die Insel schreibt noch' : k.st === 'fehler' ? 'Das Orchester ist nicht erschienen. Prüf deine Verbindung und tippe noch einmal auf Spielen.' : k.st === 'stumm' ? snd.able ? 'Der Browser gibt den Ton noch nicht frei. Tippe auf Spielen.' : 'Dieser Browser kann hier keine Musik spielen. Lesen geht trotzdem.' : M ? k.S.saetze.length > 1 ? Partitur.name(M) : k.S.titel : ''; stand();
    if (k.S) { $('kV').disabled = nachbar(-1) < 0 && !(k.ab > 3 || k.st === 'spielt'); $('kW').disabled = nachbar(1) < 0; const c = $('kM'); if (M && c.dataset.i !== k.key + k.i) { c.dataset.i = k.key + k.i; const L = plan(M); c.replaceChildren(...M.cues.filter(q => q.x && q.t).map(q => el('i', { style: `left:${L.ab(q.t) / L.musik * 100}%` }))); } if (M) leiste(k.st === 'spielt' ? buehne.jetzt() : k.ab, plan(M).musik); }
  }
  function leiste(s, l) { const r = $('kS'), x = Math.min(1, s / l) * 1000; r.value = x; r.style.setProperty('--p', x / 10 + '%'); r.setAttribute('aria-valuetext', `${mmss(s)} von ${mmss(l)}`); $('kZ').textContent = mmss(Math.min(s, l)); $('kE').textContent = mmss(l); }

  // ---------- Partitur ----------
  function noten() {
    const k = K; if (!k || !k.S) return; pult ||= createPult($('kNh'), { auf: t => springe(plan(K.S.saetze[K.i]).ab(t) + .001), melde: z => { $('kNs').hidden = !z.laedt && !z.fehler; $('kNs').textContent = z.fehler ? 'Die Partitur lässt sich hier gerade nicht zeichnen. Die Musik spielt trotzdem.' : 'Die Noten werden gestochen. Beim ersten Mal dauert das ein paar Sekunden.'; $('kNn').textContent = z.seite && !z.laedt ? `Seite ${z.seite} von ${z.seiten}` : ''; $('kNz').disabled = !z.seite || z.seite < 2; $('kNv').disabled = !z.seite || z.seite >= z.seiten; } });
    const M = k.S.saetze[k.i]; if (M && !M.fehlt) pult.zeige(k.S, k.i, plan(M).tick(k.st === 'spielt' ? buehne.jetzt() : k.ab));
  }
  function ansicht(x) { sicht = x; BODY.classList.toggle('noten', x === 'noten'); $('kRh').setAttribute('aria-selected', x === 'heft'); $('kRn').setAttribute('aria-selected', x === 'noten'); if (x === 'noten') requestAnimationFrame(noten); }
  const blaettere = d => { const t = pult && pult.seite(d); if (t !== null && t !== undefined) springe(plan(K.S.saetze[K.i]).ab(t) + .001); };

  // ---------- Speichern ----------
  // Eine kleine ZIP-Datei von Hand: Namen in UTF-8, Inhalt gepackt, wo der Browser es kann
  const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = u => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = TAB[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function zip(dateien) {
    const T = new TextEncoder(), d = new Date(), dos = [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()], teile = [], liste = []; let ort = 0;
    const kopf = (sig, n) => { const b = new DataView(new ArrayBuffer(n)); b.setUint32(0, sig, true); let p = 4; return { u2(...a) { for (const x of a) { b.setUint16(p, x, true); p += 2; } return this; }, u4(...a) { for (const x of a) { b.setUint32(p, x, true); p += 4; } return this; }, b }; };
    for (const [name, inhalt] of dateien) {
      const n = T.encode(name), u = T.encode(inhalt), c = crc(u); let z = u, art = 0; try { z = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); art = 8; } catch { z = u; art = 0; }
      teile.push(kopf(0x04034b50, 30).u2(20, 0x800, art, ...dos).u4(c, z.length, u.length).u2(n.length, 0).b, n, z); liste.push(kopf(0x02014b50, 46).u2(20, 20, 0x800, art, ...dos).u4(c, z.length, u.length).u2(n.length, 0, 0, 0, 0).u4(0, ort).b, n); ort += 30 + n.length + z.length; await luft();
    }
    const l = liste.reduce((s, x) => s + x.byteLength, 0); return new Blob([...teile, ...liste, kopf(0x06054b50, 22).u2(0, 0, dateien.length, dateien.length).u4(l, ort).u2(0).b], { type: 'application/zip' });
  }
  const datei = x => x.replace(/[\\/:*?"<>|]/g, '').trim() || 'Ohne Titel';
  const paket = S => [[datei(S.titel) + '.musicxml', Partitur.schreibe(S)], ...S.saetze.map((M, i) => M.fehlt ? null : [`Einzelne Sätze/${M.no || 'III b'} ${datei(M.titel)}.musicxml`, Partitur.schreibe(S, { satz: i, knapp: 1 })]).filter(Boolean)];
  // Flaschenpost zurück an den Absender: die Variationen in Partitur und ein Blatt mit allen Fassungen
  function flaschenpaket(w, f, S = Saetze.komponiere(w, { flasche: f.id })) {
    const b = Saetze.blatt(w, f.id), n = datei(f.n); return [[`${n}, Variationen für Orchester.musicxml`, Partitur.schreibe(S, { knapp: 1 })], [`${n}, Original und alle Fassungen.musicxml`, Partitur.schreibe(b.S, { teile: b.teile })], ['Lies mich.txt', [`Flaschenpost „${f.n}“`, `Insel ${w.name}, Jahr ${Sim.year(w.t)}`, '', `${n}, Variationen für Orchester: die ganze Partitur, transponierend notiert.`, `${n}, Original und alle Fassungen: eine Stimme. Oben steht, was in der Flasche lag, darunter jede Fassung mit Jahr und Dorf.`, '', 'In Sibelius: Datei > Öffnen. Zeigt Sibelius die Dateien nicht an, ändere die Endung .musicxml in .xml.', 'Dorico und MuseScore öffnen die Dateien direkt oder über Importieren.', 'Vorzeichen mit Pfeil stehen für reine Naturtöne aus dem Berg. Nicht jedes Programm übernimmt sie, sieh dort zuerst nach.', ''].join('\r\n')]];
  }
  // b: der Knopf, der dabei Bescheid sagt
  async function packe(b, name, was) {
    if (!speicher || b.disabled) return false; const alt = b.textContent; b.disabled = true; b.textContent = 'Die Noten werden gepackt'; let sagt = alt, ok = false;
    try { await luft(); const data = await zip(was()); b.textContent = 'Bestätige das Speichern im Fenster'; await speicher.save({ filename: datei(name) + '.zip', data }); sagt = 'Gespeichert'; ok = true; } catch (e) { if (!e || e.code !== 'declined') { console.warn('Speichern:', e && (e.code || e.message)); sagt = 'Speichern ging hier nicht'; } }
    b.textContent = sagt; b.disabled = false; if (sagt !== alt) setTimeout(() => { if (b.isConnected) b.textContent = alt; }, 5000); return ok;
  }
  const sichern = () => { const k = K; if (k && k.S) packe($('kSp'), k.flasche ? 'Flaschenpost ' + k.flasche.n : k.S.titel, () => k.flasche ? flaschenpaket(k.w, k.flasche, k.S) : paket(k.S)); };
  const heim = (w, f, b) => packe(b, 'Flaschenpost ' + f.n, () => flaschenpaket(w, f));

  // ---------- Türen auf, Türen zu ----------
  async function auf(w, probe = null) { // probe: { seed, jahre } einer anderen Insel, die dafür im Zeitraffer entsteht, oder { flasche } für die Variationen über ein Lied aus der Flasche
    if (K) return; snd.hush(true); const ton = snd.able ? snd.wake() : Promise.resolve(false); // sofort nach der Berührung, sonst bleibt der Ton gesperrt
    const post = probe && probe.flasche ? Saetze.welche(w, probe.flasche) : null; if (post) probe = null; const k = K = { w, probe: !!probe, flasche: post, key: '', S: null, i: 0, st: 'schreibt', ab: 0, q: -1, b: -1, qt: -1, n: 0, lauf: 0 }; wo = ''; BODY.classList.add('konzert'); $('kv').classList.add('zu'); $('kT').textContent = post ? `Variationen über „${post.n}“` : probe ? 'Sinfonie einer alten Insel' : 'Sinfonie der Insel ' + w.name; $('kU').textContent = ''; ansicht('heft'); heft(); zustand(); text(null);
    post ? karte('', 'Die Insel sucht deinen Zettel', 'Alle wissen, wie es geht. Jeder weiß es anders.') : karte('', 'Die Insel schreibt ihre Sinfonie', 'Alle reden mit. Das hört man.'); if (view) view.select(0); $('kP').focus({ preventScroll: true }); await warte(calm ? 60 : 900); if (K !== k) return; // erst fällt der Vorhang
    if (probe) { const q = Sim.begin(probe.seed); while (Sim.year(q.t) < probe.jahre) { for (let i = 0; i < 180 && Sim.year(q.t) < probe.jahre; i++) Sim.tick(q); await luft(); if (K !== k) return; } k.w = q; }
    k.key = [k.w.seed, k.w.t, k.w.nid, post ? 'f' + post.id : ''].join('/'); if (view) { if (probe) view.setWorld(k.w); view.regie = true; view.setTod(.235); view.meer(false); wo = 'meer'; mo = ziel = 6; }
    if (letzte && letzte.key === k.key) k.S = letzte.S; else {
      let S = null; for (let i = 0, n = post ? 1 : Saetze.anzahl(k.w); i < n; i++) { await luft(); if (K !== k) return; let x; try { x = Saetze.komponiere(k.w, post ? { flasche: post.id } : { nur: i }); } catch (e) { console.error(e); continue; } if (S) S.saetze.push(...x.saetze); else S = x; }
      if (!S || S.saetze.every(M => M.fehlt)) { k.st = 'leer'; karte(); vorhang(false); return zustand(); } letzte = { key: k.key, S }; k.S = S;
    }
    k.i = k.S.saetze.findIndex(M => !M.fehlt); k.st = 'pause'; $('kT').textContent = k.S.titel; $('kU').textContent = k.S.untertitel; heft(); zustand(); await ton; if (K !== k) return; if (!snd.able) { k.st = 'stumm'; karte(); vorhang(false); return zustand(); } los(k.i, 0);
  }
  function zu() {
    const k = K; if (!k) return; k.lauf++; clearTimeout(k.uhr); K = null; if (buehne) buehne.stop(); stimmt = 0; if (pult) pult.weg(); karte(); text(null); wach(false); BODY.classList.remove('konzert', 'noten'); if (view) { view.regie = false; view.treibgut(false); view.sing(0); view.home(); } snd.hush(false); ende(k);
  }
  $('kzu').onclick = zu; $('kP').onclick = () => { const k = K; if (!k || !k.S) return; if (['spielt', 'laedt', 'zwischen'].includes(k.st)) halt(); else los(k.i, k.ab); };
  $('kV').onclick = () => { const s = K.st === 'spielt' ? buehne.jetzt() : K.ab, j = nachbar(-1); if (s > 3 || j < 0) springe(0); else springe(0, j); }; $('kW').onclick = () => { const j = nachbar(1); if (j >= 0) springe(0, j); };
  $('kRh').onclick = () => ansicht('heft'); $('kRn').onclick = () => ansicht('noten'); $('kNz').onclick = () => blaettere(-1); $('kNv').onclick = () => blaettere(1); $('kNg').onclick = () => pult && pult.zoom(1.25); $('kNk').onclick = () => pult && pult.zoom(.8);
  const laenge = () => plan(K.S.saetze[K.i]).musik; $('kS').addEventListener('input', () => { if (!K || !K.S) return; zieht = true; const s = $('kS').value / 1000 * laenge(); $('kZ').textContent = mmss(s); $('kS').style.setProperty('--p', $('kS').value / 10 + '%'); }); $('kS').addEventListener('change', () => { zieht = false; if (K && K.S) springe(Math.min(laenge() - .5, $('kS').value / 1000 * laenge())); });
  for (const t of ['wheel', 'touchmove', 'pointerdown']) B.addEventListener(t, () => { gerollt = performance.now(); }, { passive: true });
  addEventListener('keydown', e => { if (!K || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; const z = e.target; if (e.key === 'Escape') { e.preventDefault(); return zu(); } if (e.key === ' ' && !/^(BUTTON|A|INPUT)$/.test(z.tagName)) { e.preventDefault(); $('kP').click(); } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/^(INPUT|CANVAS)$/.test(z.tagName)) { const d = e.key === 'ArrowRight' ? 1 : -1; e.preventDefault(); if (sicht === 'noten') blaettere(d); else if (K.S) springe(Math.max(0, Math.min(laenge() - .5, (K.st === 'spielt' ? buehne.jetzt() : K.ab) + d * 5))); } });
  (async () => { try { speicher = window.claude && claude.use ? await claude.use('downloads') : null; if (speicher && K && K.S) heft(); } catch { speicher = null; } })();
  return { auf, zu, frame, zip, paket, flaschenpaket, heim, get kann() { return !!speicher; }, get an() { return !!K; }, get K() { return K; }, get buehne() { return buehne; }, get pult() { return pult; } };
};
