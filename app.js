// Verbindet Simulation, 3D-Ansicht, Oberfläche und Speicherstand.
{
  const $ = id => document.getElementById(id), KEY = 'lebende-insel-1', TON = 'lebende-insel-ton', NEU = 'lebende-insel-neu', S = Sim;
  const HOUR = 3600e3, MONTH_AWAY = HOUR / 12, MAX_AWAY = 3600; // draußen eine Stunde = drinnen ein Jahr
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a)) n.startsWith('on') ? e.addEventListener(n.slice(2), v) : n === 'class' ? e.className = v : v !== null && v !== false && e.setAttribute(n, v); e.append(...k.filter(x => x !== null && x !== undefined && x !== '')); return e; };
  // Text mit {{id|Name}} wird zu Text mit anklickbaren Namen; alles bleibt reiner Text
  const rich = s => s.split(/(\{\{\d+\|[^}]*\}\})/).map(x => { const m = x.match(/^\{\{(\d+)\|([^}]*)\}\}$/); return m ? el('button', { class: 'nm', onclick: () => choose(+m[1], true) }, m[2]) : x; });

  const snd = createSound(), post = createPost({ el, snd, laut: async leise => snd.on || (leise && want === false ? false : await music(true, !leise)), werfen: (v, f, m) => {
    aim = v; if (!strike('flasche', { v, f, m })) return false; const q = S.vill(w, v); setTimeout(() => { const n = snd.now(); if (snd.on && !weg() && q.mu && !(n && n.manual)) snd.start({ id: v, mu: q.mu, ver: Song.cur(q.mu), pop: S.inV(w, q).length }); }, calm ? 4200 : 7600); return true; } }); let want = null; try { const q = localStorage.getItem(TON); want = q === null ? null : q === '1'; } catch { } // want: Musik gewünscht? null heißt noch nie gefragt
  let konzert = null, land = null, fahrt = null, rechnet = false, neu = false, alt2 = false; try { const q = localStorage.getItem(NEU); neu = q !== '3'; alt2 = q === '2'; } catch { } // neu: Vom Landgang weiß man hier noch nichts. alt2: Die Sinfonie kennt man schon
  const gelesen = () => { neu = false; try { localStorage.setItem(NEU, '3'); } catch { } }, weg = () => !!(konzert && konzert.an || land && land.an || weg0 || rechnet); // weg: im Konzert, an Land, auf See oder beim Nachrechnen, die Inselzeit steht
  // heim: die eigene Insel, sie lebt immer weiter. w: die Insel, die gerade zu sehen ist. ort: ihr Platz auf der Karte. see: das Meer dazwischen
  const HEIM = Meer.HEIM, fern = () => ort !== HEIM; let heim = null, see = null, ort = HEIM, weg0 = null; // weg0: gerade auf See
  let w = null, view = null, speed = 1, tab = 'chronik', sel = 0, aim = 0, acc = 0, lastLog = -1, bigOnly = true, query = '', wroteAt = 0;
  const RATE = [0, .1, .8, 5], SPN = [['Halt', 'Pause. Hält die Zeit auch an, solange du weg bist'], ['1×', 'Gemächlich, ein Jahr in zwei Minuten'], ['8×', 'Schnell, ein Jahr in 15 Sekunden'], ['50×', 'Rasend, ein Jahr in gut zwei Sekunden']];
  const SEASON = m => ['Winter', 'Winter', 'Frühling', 'Frühling', 'Frühling', 'Sommer', 'Sommer', 'Sommer', 'Herbst', 'Herbst', 'Herbst', 'Winter'][m];
  const POW = [
    ['sturm', 'Sturm', '<path d="M4 13a4 4 0 0 1 1-7.9A6 6 0 0 1 16.500 6 3.700 3.700 0 0 1 19 13M12 11l-3 5h5l-3 5"/>'],
    ['strandgut', 'Strandgut', '<path d="M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0M7 14l2-8 9 2-2 7zM12 7l-1 5"/>'],
    ['fremder', 'Fremder', '<circle cx="12" cy="6" r="3"/><path d="M6 17c0-4 2-6 6-6s6 2 6 6M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'],
    ['traum', 'Traum', '<path d="M19 14A8 8 0 1 1 10 4a6.500 6.500 0 0 0 9 10zM16 4h4l-4 4h4"/>'],
    ['ernte', 'Ernte', '<path d="M12 7c-9-3-11 12-4 13h8c7-1 5-16-4-13zM12 7c0 4 0 9 0 13M12 7c0-2 1-3 3-4"/>'],
    ['finsternis', 'Dunkelheit', '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1"/>']];
  const DREAM = [['fort', 'Geh fort und fang neu an'], ['friede', 'Beende den alten Streit'], ['bauen', 'Baue etwas Großes'], ['liebe', 'Da ist jemand für dich']];

  // ---------- Speichern: im Browser sofort, im Konto für andere Geräte ----------
  const pack = async s => { try { const b = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')), u = new Uint8Array(await new Response(b).arrayBuffer()); let o = ''; for (let i = 0; i < u.length; i += 8192) o += String.fromCharCode(...u.subarray(i, i + 8192)); return 'z' + btoa(o); } catch { return 'j' + s; } };
  const unpack = async s => { if (s[0] === 'j') return s.slice(1); const b = atob(s.slice(1)), u = Uint8Array.from(b, c => c.charCodeAt(0)); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); };
  const good = o => o && o.w && o.w.ver === 1 && Array.isArray(o.w.v) && o.w.p && Array.isArray(o.w.log);
  const ME = Math.random().toString(36).slice(2), wait = ms => new Promise(r => setTimeout(r, ms)), limit = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error('Zeit abgelaufen'); })]);
  let since = 0, waking = false; // since: Seitdem steht die Welt still, das Nachholen kommt noch. waking: Es wird gerade geklärt, welche Insel gilt
  let born = false, played = false, loadedAt = 0; // born: Diese Insel kennt das Konto noch nicht
  let ref = null, seen = 0, busy = false, again = false, tried = 0, touched = 0, cloudOk = false, localOk = false;
  const readLocal = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return good(o) ? o : null; } catch { return null; } };
  const lager = createLager({ pack, unpack, limit, klage: e => grumble(e) }); // hier schlafen alle anderen Inseln
  function saveLocal(eilig) {
    if (!w) return; wroteAt = since || Date.now(); if (fern()) see.k[ort].at = wroteAt; try { localStorage.setItem(KEY, JSON.stringify({ at: wroteAt, speed, born, played, w: heim, see, ort })); localOk = true; } catch { localOk = false; }
    if (fern()) eilig ? lager.sofort(ort, w, heim.seed) : lager.lege(ort, w, heim.seed); savedLine();
  }
  const savedLine = () => { $('saved').textContent = cloudOk ? 'In deinem Konto gespeichert' : localOk ? 'In diesem Browser gespeichert' : 'Speichern ist hier nicht möglich'; };
  const grumble = e => console.warn('Kontospeicher:', e && (e.code || e.message));

  async function connect() {
    try { if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user && await user.id(); if (id) { ref = db.doc('data/users/' + id + '/insel'); lager.verbinde(db, id); } } catch (e) { grumble(e); }
  }
  // Was im Konto liegt. null: bestätigt nichts. undefined: keine verlässliche Antwort, dann wird auch nichts überschrieben
  async function stored() { for (let i = 0; i < 3; i++) { if (i) await wait(1500); const s = await limit(ref.get(), 15000); if (!s.metadata || !s.metadata.fromCache) return s.exists ? s.data() : null; } }
  // Löst der Stand im Konto den hiesigen ab? Beim ersten Blick zählt der jüngere, danach jede fremde Änderung
  const theirs = c => !!c && c.by !== ME && (seen ? c.at !== seen : (born && c.seed !== heim.seed) || c.at > loadedAt + 2000);
  async function pick(c) { // entpackt die Insel aus dem Konto; fragt nach, wenn dafür eine liebgewonnene hiesige versinken müsste
    const o = { at: c.at, speed: c.speed, ort: c.ort, w: JSON.parse(await unpack(c.data)) }; if (!good(o)) throw new Error('Spielstand nicht lesbar'); if (c.see) try { o.see = JSON.parse(await unpack(c.see)); } catch (e) { grumble(e); }
    if (seen || !born || o.w.seed === heim.seed || !(played || heim.t > 530)) return o;
    const d = $('dTwo'), say = q => `(Jahr ${S.year(q.t)}, ${S.living(q).length} Leute)`;
    $('twoT').textContent = `In deinem Konto lebt schon die Insel ${o.w.name} ${say(o.w)}. Auf diesem Gerät ist inzwischen die Insel ${heim.name} entstanden ${say(heim)}. Nur eine kann weiterleben, die andere versinkt.`;
    $('twoA').textContent = `${o.w.name} behalten, Jahr\u00a0${S.year(o.w.t)}`; $('twoB').textContent = `${heim.name} behalten, Jahr\u00a0${S.year(heim.t)}`;
    closeAll(); d.returnValue = ''; open(d); await new Promise(r => d.addEventListener('close', r, { once: true }));
    if (d.returnValue === 'konto') return o; if (d.returnValue === 'hier') { born = false; loadedAt = Date.now(); } else ref = null; return null; // unentschieden: Konto bleibt unberührt, nächstes Mal wird wieder gefragt
  }
  // Erst nachsehen, dann speichern. Wurde anderswo weitergespielt, gilt das, außer hier hat eben noch jemand etwas getan
  async function gepackt() { // Insel und Meer teilen sich ein Dokument. Wird es zu dick, verliert zuerst das Meer sein Tagebuch
    const h = JSON.stringify(heim), t = JSON.stringify(see), data = await pack(h); let meer = await pack(t); if (data.length + meer.length > 24e4) { const q = JSON.parse(t); q.log = q.log.slice(-30); for (const id in q.k) delete q.k[id].x; meer = await pack(JSON.stringify(q)); } return [data, data.length + meer.length > 25e4 ? null : meer];
  }
  async function sync() {
    if (!ref || !w) return; if (busy) { again = true; return; } busy = true; again = false; const t0 = tried = Date.now();
    try {
      const c = seen && t0 - touched < 3e4 ? null : await stored(); if (c === undefined || Date.now() - t0 > 6e4) throw new Error('keine bestätigte Antwort');
      const other = theirs(c), o = other && !since && !weg() ? await pick(c) : null;
      if (o) { closeAll(); seen = c.at; await adopt(o); since = document.hidden ? Date.now() : 0; saveLocal(); }
      else if (ref && !(other && (since || weg()))) { const at = since || Date.now(), [data, meer] = await gepackt(); await limit(ref.set({ at, by: ME, seed: heim.seed, t: heim.t, speed, ort, data, ...(meer ? { see: meer } : {}) }), 20000); seen = at; born = false; lager.konto(); }
      cloudOk = !!ref;
    } catch (e) { cloudOk = false; if (/invalid|quota|revoked|not_granted|capability|transform/.test(e && e.code)) ref = null; grumble(e); }
    busy = false; savedLine(); if (again) sync(); if (since && !document.hidden) back();
  }
  const leave = () => { if (since || !w || weg()) return; since = Date.now(); saveLocal(true); sync(); };
  async function back(soon = wait(5000)) { // nach einer Abwesenheit: Lief die Insel anderswo weiter? Dann gilt das, sonst wird hier nachgeholt
    if (!since || waking || weg() || $('dTwo').open) return; waking = true; let o = null, c;
    try { const l = readLocal(); if (l && l.at > since + 2000) o = l; else if (ref && theirs(c = await Promise.race([stored(), soon]))) o = await pick(c); } catch (e) { grumble(e); }
    const h = since; since = 0; waking = false; $('caption').hidden = true;
    if (o) { closeAll(); seen = c ? c.at : 0; await adopt(o); } else { await away(h); draw(); }
    saveLocal(); if (document.hidden) leave(); else sync();
  }
  async function meet(soon) { // erster Besuch auf diesem Gerät: erst begrüßen, wenn klar ist, dass im Konto keine Insel wartet
    waking = true; const g = w; await Promise.race([sync(), soon]); waking = false; if (w === g) { $('caption').hidden = true; greet('ankommen'); } if (since && !document.hidden) back();
  }

  // ---------- Zeit ----------
  function show(o) {
    const same = !!heim && !fern() && heim.seed === o.w.seed, alt = see; heim = S.heal(o.w, o.speed === 0 ? 0 : Math.max(0, Math.min(MAX_AWAY, Math.floor((Date.now() - o.at) / MONTH_AWAY)))); w = heim; ort = HEIM; weg0 = null; see = Meer.gut(o.see) && o.see.seed === heim.seed ? o.see : alt && alt.seed === heim.seed ? alt : Meer.neu(heim); see.t = heim.t; if (!same) karte.neu(); loadedAt = o.at; born = !!o.born; played = !!o.played; speed = o.speed === 0 ? 0 : 1; lastLog = -1; if (!same) aim = sel = 0;
    if (view && !weg()) { view.setWorld(w, same); if (!same) view.select(0); } draw(); return same;
  }
  // Ein Monat vergeht: in der Heimat, auf See und auf der Insel, die man gerade sieht
  const welten = () => fern() ? { [HEIM]: heim, [ort]: w } : { [HEIM]: heim }, monat = () => { Meer.monat(see, welten()); S.use(w); };
  function wechsel(id, welt, singt) { // eine andere Insel kommt ins Bild. singt: Ihr Lied ist schon über dem Wasser zu hören
    ort = id; w = welt; S.use(w); sel = aim = openF = 0; openS = 0; verS = verF = null; alt = false; lastLog = -1; labSig = ''; query = ''; told.clear(); openL.clear(); if (!singt) snd.stop(); if (view) { view.setWorld(w); view.select(0); view.home(); } $('fresh').hidden = fern(); draw(); $('body').scrollTop = 0;
  }
  async function zuletzt(id) { // dort weitermachen, wo man aufgehört hat
    if (!id || id === HEIM || fern() || !see.k[id] || !see.k[id].s || see.k[id].leer) return; nebel(see.k[id].n, 'Einen Moment, die Insel taucht auf …'); const s = heim.seed, q = await lager.hole(id, s, see.k[id].at).catch(() => null);
    if (q && heim.seed === s && !fern() && !weg0 && !(land && land.an) && !(konzert && konzert.an)) { Meer.nachholen(see, id, q); wechsel(id, q); } nebel();
  }
  function nebel(t, x = '') { const n = $('nebel'); if (t) { $('nT').textContent = t; $('nX').textContent = x; } n.hidden = !t; }
  async function adopt(o) { const same = show(o); rechnet = true; try { await zuletzt(o.ort); } finally { rechnet = false; } if (heim !== o.w) return; await away(o.at); draw(); if (!same && !$('hello').open) caption({ x: `Da ist sie wieder: Insel ${w.name}, Jahr ${S.year(w.t)}.` }); }
  async function away(from) { // holt nach, was während der Abwesenheit geschah. Lange Zeiten in Häppchen, hinter dem Nebel laufen die Jahre
    const n = speed ? Math.min(MAX_AWAY, Math.floor((Date.now() - from) / MONTH_AWAY)) : 0; if (n < 1) return;
    const t0 = w.t, b0 = w.born, d0 = w.died, r0 = new Map(w.v.map(v => [v.id, rulerName(v)])), keep = [];
    const weiter = () => { const id = w.nid; monat(); for (let j = w.log.length - 1; j >= 0 && w.log[j].id >= id; j--) if (w.log[j].i === 3) keep.push(w.log[j]); };
    if (n < 240) for (let i = 0; i < n; i++) weiter();
    else { const q = w; rechnet = true; try { for (let i = 0; i < n;) { nebel(`Jahr ${S.year(w.t)}`, `${w.name} lebt weiter, bis du wieder zusiehst.`); await new Promise(f => setTimeout(f)); if (w !== q) return; const ende = performance.now() + (document.hidden ? 400 : 14); while (i < n && performance.now() < ende) { weiter(); i++; } } } finally { rechnet = false; nebel(); } }
    if (n < 12) return;
    const yrs = Math.floor((w.t - t0) / 12); $('helloT').textContent = yrs === 1 ? 'Ein Jahr ist vergangen' : yrs + ' Jahre sind vergangen';
    const B = $('helloB'); B.replaceChildren(el('p', {}, `${w.born - b0} ${w.born - b0 === 1 ? 'Kind kam' : 'Kinder kamen'} zur Welt, ${w.died - d0} ${w.died - d0 === 1 ? 'Mensch ist' : 'Menschen sind'} gestorben. Heute leben ${S.living(w).length} auf ${w.name}.`));
    const nr = w.v.filter(v => rulerName(v) && r0.has(v.id) && r0.get(v.id) !== rulerName(v)).slice(0, 3); if (nr.length) B.append(el('p', {}, 'Neue Oberhäupter: ' + nr.map(v => `${rulerName(v)} in ${v.n}`).join(', ') + '.'));
    const top = keep.sort((a, b) => a.t - b.t || a.id - b.id), show = top.length > 6 ? top.filter((_, i) => i % Math.ceil(top.length / 6) === 0) : top;
    show.forEach(e => B.append(el('div', { class: 'e i3' }, el('b', {}, `Jahr ${S.year(e.t)}. `), S.plain(e.x)))); if (fern()) B.append(el('p', {}, `Zu Hause auf ${heim.name} leben heute ${S.living(heim).length} Leute. Sie fragen schon, wo du bleibst.`));
    const f = S.feuds(w)[0]; if (f) B.append(el('p', {}, `${f.a} und ${f.b} reden seit Jahr ${f.y} nicht mehr miteinander, Grund: ${f.why}.`));
    if (want === null) B.append(...news(1)); if (neu) { B.append(...neues()); gelesen(); } greet('weiterleben lassen');
  }
  const rulerName = v => { const r = S.ruler(w, v); return r ? r.goat ? r.t + ' ' + r.goat : S.full(r.p) : ''; };
  // Begrüßung: Wer noch nie nach dem Ton gefragt wurde, darf hier wählen
  const greet = verb => { const ask = want === null && snd.able; $('helloGo').textContent = ask ? 'Mit Musik ' + verb : cap(verb); $('helloNo').textContent = 'Ohne Ton ' + verb; $('helloNo').hidden = !ask; open($('hello')); };
  const SINFONIE = 'Aus der Chronik ist eine Sinfonie geworden, für Orchester und Chor. Du findest sie unter „Musik“.';
  const LANDGANG = 'Du kannst jetzt selbst an Land gehen, durch die Dörfer laufen und mit den Leuten reden. Und unter „Musik“ wirfst du eine eigene Melodie als Flaschenpost ins Meer.', neues = () => [el('p', {}, el('b', {}, 'Neu: '), LANDGANG), ...(alt2 ? [] : [el('p', {}, SINFONIE)])];
  const news = tag => [el('p', {}, tag ? el('b', {}, 'Neu: ') : '', 'Jedes Dorf hat jetzt ein Lied. Es entsteht aus dem, was dort passiert, und jede Generation singt es ein wenig anders. Die Noten stehen unter „Musik“.'), w.vk ? null : el('p', {}, 'Außerdem ist im Berg eine Tür aufgetaucht. Sie hat keine Klinke. Von innen klopft jemand, sehr leise, um niemanden zu wecken.')].filter(Boolean);

  // ---------- Bedienung ----------
  const open = d => { if (!d.open) { d.showModal(); d.scrollTop = 0; } }, closeAll = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const aimed = () => S.vill(w, aim) || w.v[0];
  function choose(id, go) { karte.zu(); sel = id; tab = 'leute'; view && view.select(id, go && !!w.p[id]); const p = w.p[id]; if (p) aim = p.v; draw(); $('body').scrollTop = 0; }
  function setTab(t) { tab = t; if (t !== 'leute') { sel = 0; view && view.select(0); } draw(); $('body').scrollTop = 0; }
  const told = new Set();
  function visit(v) {
    karte.zu(); aim = v.id; labels(); dock(); if (!view) return; view.look(v); const k = v.k ? 1 : 0;
    if (view.voice[k] < .3 && !told.has(k)) { told.add(k); caption({ x: k ? `In ${v.n} schläft man gerade. Wach sind die Schummerlinge von der Abend- bis zur Morgendämmerung.` : `In ${v.n} schläft man gerade. ${fern() ? 'Auch hier' : 'Die Strandleute'} ${fern() ? 'steht man' : 'stehen'} mit der Sonne auf.` }, 6500); }
  }

  function strike(k, o = {}) {
    karte.zu();
    const v = aimed(); const r = S.fate(w, k, { v: v && v.id, ...o }); if (!r) return false;
    if (view) { view.fly(r.at.x, r.at.z, k === 'finsternis' ? 60 : 32); if (k === 'sturm') view.storm(r.at.x, r.at.z); if (k === 'finsternis') view.eclipse(); if (k === 'flasche') view.anspuelen(w.th[w.th.length - 1], S.vill(w, o.v)); } snd.accent(k, o);
    if (tab !== 'chronik') { tab = 'chronik'; sel = 0; view && view.select(0); } if (k === 'flasche' && view && !calm) { caption({ x: 'Die Flasche schaukelt hinaus. Dann überlegt es sich das Meer anders.' }, 7500); setTimeout(() => { if (!weg()) caption(r.e, 14000); }, 7000); } else caption(r.e, 14000); draw(); $('body').scrollTop = 0; played = true; touched = Date.now(); saveLocal(); sync(); return true;
  }
  function power(k) {
    if (waking) return; if (!S.ready(w, k)) { const m = w.cd[k] - w.t; caption({ x: `Das Schicksal muss sich noch ausruhen: ${m === 1 ? 'einen Monat' : m + ' Monate'} auf der Insel.` }, 3500); return; }
    if (k === 'strandgut') { $('mitPost').hidden = !S.ready(w, 'flasche'); $('things').replaceChildren(...S.THINGS.map(o => el('button', { onclick: () => { $('dThing').close(); strike(k, { o }); } }, cap(S.obj(o, 'n', false))))); open($('dThing')); }
    else if (k === 'traum') {
      const v = aimed(), ad = S.inV(w, v).filter(p => S.adult(w, p)).sort((a, b) => a.n.localeCompare(b.n)); if (!ad.length) return;
      $('who').replaceChildren(...ad.map(p => el('option', { value: p.id }, `${S.full(p)}, ${S.age(w, p)}, ${p.tr.map(t => S.TR[t]).join(' und ')}`))); $('who').value = ad.some(p => p.id === sel) ? sel : ad[Math.floor(Math.random() * ad.length)].id;
      $('dreams').replaceChildren(...DREAM.map(([d, t]) => el('button', { onclick: () => { $('dDream').close(); strike(k, { p: +$('who').value, d }); } }, `„${t}“`))); open($('dDream'));
    } else strike(k);
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  let capT = 0; function caption(e, ms = 8000) { if (land && land.an) return land.lies(S.plain(e.x), '', ms); const c = $('caption'); c.replaceChildren(...rich(e.x)); c.hidden = false; clearTimeout(capT); capT = setTimeout(() => c.hidden = true, ms); }

  // ---------- Darstellung der Seitenleiste ----------
  const face = p => { // kleines Porträt aus den Eigenschaften
    const h = S.hash(p.id, 7, 1), sk = ['#f3cfae', '#e8b78f', '#c98d63', '#9a6544', '#6f4630'][S.hash(p.f.length, p.f.charCodeAt(0), 3) * 5 | 0], a = S.age(w, p), hr = a > 60 ? '#d8d8d4' : ['#3b2a22', '#8a5a2f', '#d9b25a', '#b5482c', '#20201f'][p.id % 5], v = S.vill(w, p.v), cl = v ? createViewColors[v.c] : '#8a978f', t = p.tr[0], y = a < 14 ? 3 : 0;
    const mouth = { lustig: 'M24 42q8 9 16 0', guetig: 'M26 43q6 5 12 0', jaehzornig: 'M25 45q7-6 14 0', stur: 'M25 44h14', neidisch: 'M25 45q8-4 14 1', schwatzhaft: 'M27 41h10q-1 8-5 8t-5-8', gierig: 'M25 42q8 6 15-2', feige: 'M25 44l3-2 4 3 4-3 3 2' }[t] || 'M26 43q6 3 12 0', brow = { jaehzornig: 'M20 25l8 3M44 25l-8 3', misstrauisch: 'M20 27h8M44 24l-8 3', feige: 'M20 27l7-3M44 27l-7-3' }[t] || 'M20 26q4-3 8 0M36 26q4-3 8 0';
    const hair = p.s === 'f' ? `<path d="M14 ${36 + y}q-3 18 2 20h32q5-2 2-20z" fill="${hr}"/>` : '', top = h > .75 && a > 30 && p.s === 'm' ? '' : `<path d="M15 ${31 + y}q0-20 17-20t17 20q-6-9-${h > .4 ? 14 : 22}-9t-${h > .4 ? 20 : 12} 9z" fill="${hr}"/>`, beard = p.s === 'm' && a > 24 && h < .5 ? `<path d="M17 ${38 + y}q1 18 15 18t15-18q-6 3-15 3t-15-3z" fill="${hr}"/>` : '';
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('aria-hidden', 'true');
    if (p.k) { // Schummerling: Kapuze, blasses Gesicht, große Augen
      const m = ['#eef0f2', '#dbe0ea', '#cdd8d4', '#c3cadb'][S.hash(p.f.length, p.f.charCodeAt(0), 3) * 4 | 0]; s.innerHTML = `<rect width="64" height="64" rx="16" fill="#2a2540"/><path d="M8 64q2-15 24-15t24 15z" fill="${cl}"/><path d="M${h > .5 ? 25 : 40} 1Q${h > .5 ? 50 : 54} 13 52 ${40 + y}Q50 56 32 58T12 ${40 + y}Q9 15 ${h > .5 ? 25 : 40} 1z" fill="${cl}"/><path d="M32 13q17 4 16 ${24 + y}T32 55T16 ${37 + y}T32 13z" fill="#191627" opacity=".55"/><ellipse cx="32" cy="${37 + y}" rx="13.500" ry="${15 - y * .6}" fill="${m}"/>${beard && h < .3 ? `<path d="M21 ${43 + y}q2 13 11 13t11-13q-5 3-11 3t-11-3z" fill="${a > 60 ? '#d8d8d4' : '#5a5870'}"/>` : ''}<g transform="translate(0 ${y + 2})"><ellipse cx="26.500" cy="33" rx="3.300" ry="3.900" fill="#1d1a2c"/><ellipse cx="37.500" cy="33" rx="3.300" ry="3.900" fill="#1d1a2c"/><circle cx="27.600" cy="31.600" r="1.100" fill="#a4f7de"/><circle cx="38.600" cy="31.600" r="1.100" fill="#a4f7de"/><path d="${brow}" transform="translate(6.400 5.400) scale(.8)" stroke="#5a5870" stroke-width="1.800" fill="none"/><path d="${mouth}" transform="translate(6.400 7.400) scale(.8)" stroke="#7a3b55" stroke-width="2" fill="none" stroke-linecap="round"/></g>`; return s;
    }
    const hut = p.a > 1 ? HUT[p.a](cl, y) : ''; s.innerHTML = `<rect width="64" height="64" rx="16" fill="${cl}" opacity=".35"/>${hair}<path d="M10 64q2-14 22-14t22 14z" fill="${cl}"/><ellipse cx="32" cy="${34 + y}" rx="16" ry="${18 - y * .7}" fill="${sk}"/>${beard}${top}<g transform="translate(0 ${y})"><circle cx="25" cy="33" r="2.2" fill="#20302a"/><circle cx="39" cy="33" r="2.2" fill="#20302a"/><path d="${brow}" stroke="#20302a" stroke-width="1.800" fill="none"/><path d="${mouth}" stroke="#7a2b2b" stroke-width="2" fill="none" stroke-linecap="round"/></g>${hut}`; return s;
  };
  const gruppe = (y, x) => `<g transform="translate(0 ${y})">${x}</g>`, HUT = { // was man auf fernen Inseln auf dem Kopf trägt
    2: (c, y) => gruppe(y, '<path d="M13 21q2-9 19-9t19 9z" fill="#b8bec2"/><path d="M11 21h42" stroke="#7f878c" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="9" r="3.4" fill="#3f4448"/>'),
    3: (c, y) => gruppe(y, `<path d="M15 23Q14 6 32 6t17 17z" fill="${c}"/><path d="M13 23q19-6 38 0" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="32" cy="5" r="4.600" fill="#fff"/>`),
    4: (c, y) => gruppe(y, '<path d="M17 21Q18 7 32 7t15 14z" fill="#e3b341"/><path d="M8 25q8-6 24-6t24 6q-4 3-9 1-15-4-30 0-5 2-9-1z" fill="#d09a2c"/>'),
    5: (c, y) => gruppe(y, `<path d="M32 3l21 20q-21-5-42 0z" fill="${c}"/><path d="M11 23q21-5 42 0" stroke="#fff" stroke-width="2.600" fill="none"/>`),
    6: (c, y) => gruppe(y, `<path d="M32 21V7Q17 7 16 21z" fill="${c}"/><path d="M12 21h20" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M32 7v14" stroke="#fff" stroke-width="1.800" stroke-dasharray="3 2.500"/>`),
    7: (c, y) => gruppe(y, `<path d="M20 20V6h24v14z" fill="${c}"/><path d="M13 20h38" stroke="${c}" stroke-width="4.500" stroke-linecap="round"/><path d="M32 6v14" stroke="#fff" stroke-width="2.200"/>`) };
  const nm = id => { const p = S.any(w, id); return p ? el('button', { class: 'nm', onclick: () => choose(id, true) }, S.full(p)) : null; };
  const join = a => a.filter(Boolean).flatMap((x, i) => i ? [', ', x] : [x]);
  const traits = p => p.tr.map(t => S.TR[t]).join(' und ');

  const TABS = {
    chronik(B) {
      B.append(el('label', { class: 'sw' }, el('input', { type: 'checkbox', id: 'big', ...(bigOnly ? { checked: '' } : {}), onchange: e => { bigOnly = e.target.checked; draw(); } }), 'Nur Wichtiges zeigen'));
      let y = 0, n = 0; for (let i = w.log.length - 1; i >= 0 && n < 130; i--) { const e = w.log[i]; if (bigOnly && e.i < 2) continue; n++; const q = S.year(e.t); if (q !== y) B.append(el('p', { class: 'y' }, 'Jahr ' + q)); y = q; B.append(el('p', { class: 'e i' + e.i }, ...rich(e.x), ...(e.k === 'lied' && S.vill(w, e.v) ? [' ', el('button', { class: 'nm', onclick: () => songOf(e.v) }, 'Lied ansehen')] : []))); }
    },
    legenden(B) {
      if (w.cul.length) { B.append(el('h2', {}, 'Woran man glaubt')); for (const c of w.cul.slice().reverse()) { const v = w.v.filter(q => q.cult === c.id).map(q => q.n); B.append(el('div', { class: 'box' }, el('h3', {}, c.n), el('p', {}, `„${c.say}“`), el('p', { class: 'true' }, `Seit Jahr ${c.y}, verkündet von ${c.by}. ${v.length ? 'Heute in ' + v.join(', ') + '.' : 'Niemand glaubt mehr daran.'}`))); } }
      B.append(el('h2', {}, 'Was man sich erzählt'));
      const ls = w.leg.slice().sort((a, b) => b.dg - a.dg || b.pow - a.pow); if (!ls.length) B.append(el('p', { class: 'none' }, 'Noch keine Legenden. Lass etwas geschehen und warte zwei Generationen.'));
      for (const l of ls) { const v = S.vill(w, l.v), open = openL.has(l.id);
        const d = el('details', { ontoggle: e => e.target.open ? openL.add(l.id) : openL.delete(l.id) }, el('summary', {}, l.ver.length > 1 ? `Wie es dazu kam, ${l.ver.length} Fassungen` : 'Die erste Fassung'), el('ol', {}, ...l.ver.map(q => el('li', {}, el('small', {}, `Jahr ${q.y}${q.by ? ', erzählt von ' + q.by : ''}. ${q.c}`), q.x)))); d.open = open;
        B.append(el('div', { class: 'box' }, el('p', { class: 'say' }, `„${l.ver[l.ver.length - 1].x}“`), el('p', { class: 'true' }, el('b', {}, `Was wirklich geschah, Jahr ${S.year(l.t)}: `), l.truth), l.cu ? el('p', { class: 'true' }, el('b', {}, 'Daraus wurde ein Brauch: '), l.cu) : null, v ? el('p', { class: 'true' }, 'Erzählt in ' + v.n) : null, d)); }
    },
    doerfer(B) {
      const st = S.standing(w), peace = w.v.some(v => v.k); if (st) B.append(el('div', { class: 'box' }, el('h3', {}, st.t), el('p', {}, st.x), el('div', { class: 'mood', role: 'img', 'aria-label': `Stimmung zwischen den Völkern: ${Math.round((st.m + 100) / 2)} von 100` }, el('i', { style: `left:${(st.m + 100) / 2}%` })), el('p', { class: 'true' }, w.vk.n ? `${w.vk.n} ${w.vk.n === 1 ? 'Hochzeit' : 'Hochzeiten'} zwischen den Völkern bisher.${w.vk.mk && !w.vk.war ? ' In der Dämmerung ist Markt.' : ''}` : w.vk.mk && !w.vk.war ? 'In der Dämmerung ist Markt.' : 'Geheiratet wurde zwischen den Völkern noch nie.')));
      let people = -1; for (const v of w.v.slice().sort((a, b) => (a.k || 0) - (b.k || 0))) { const n = S.inV(w, v).length, r = S.ruler(w, v), c = S.cultOf(w, v); if ((peace || fern()) && people !== (v.k || 0)) { people = v.k || 0; B.append(el('h2', {}, w.a > 1 ? S.volk(w.a).volk : S.VOLK[people])); }
        B.append(el('div', { class: 'box' }, el('div', { class: 'head' }, el('span', { class: 'dot', style: 'background:' + createViewColors[v.c] }), el('h3', {}, v.n)),
          el('p', {}, `${n} ${n === 1 ? 'Mensch' : 'Menschen'}, gegründet im Jahr ${v.y}.`),
          el('p', {}, ...(r ? r.goat ? [`Regiert von ${r.t} ${r.goat}.`] : [r.t + ' ist ', nm(r.p.id), '.'] : ['Zurzeit regiert niemand. Es fällt kaum auf.'])),
          c ? el('p', {}, 'Glaube: ' + c.n) : null, ...v.cu.map(q => el('p', {}, el('b', {}, 'Brauch: '), q.x)), el('div', { class: 'links' }, el('button', { class: 'lk', onclick: () => visit(v) }, 'Dorf ansehen'), view ? el('button', { class: 'lk', onclick: () => anLand(v) }, 'An Land gehen') : null, v.mu ? el('button', { class: 'lk', onclick: () => songOf(v.id) }, 'Lied ansehen') : null))); }
      const f = S.feuds(w); B.append(el('h2', {}, 'Wer mit wem nicht redet')); if (!f.length) B.append(el('p', { class: 'none' }, 'Gerade herrscht Frieden. Das ist selten, genieß es.'));
      f.forEach(q => B.append(el('p', { class: 'e i2' }, el('b', {}, `${q.a} und ${q.b}`), `, seit Jahr ${q.y}. Grund: ${q.why}.`)));
      if (w.gone.length) { B.append(el('h2', {}, 'Verlassene Orte')); w.gone.forEach(g => B.append(el('p', { class: 'e' }, `${g.n}, leer seit Jahr ${g.y}`))); }
    },
    lieder(B) {
      sheets = []; plays.clear(); const jung = S.year(w.t) < 120;
      if (w.a > 1) B.append(el('div', { class: 'box saal' }, el('h3', {}, 'Was hier anders klingt'), el('p', {}, S.volk(w.a).ohr), el('p', { class: 'true' }, 'Ein Orchester gibt es nur zu Hause. Es hat die hiesigen Noten gesehen und um Bedenkzeit gebeten.')));
      else B.append(el('div', { class: 'box saal' }, el('h3', {}, 'Sinfonie der Insel ' + w.name), el('p', {}, `Für Orchester und Chor, geschrieben aus der Chronik der Jahre 1 bis ${S.year(w.t)}. Die Themen sind die Lieder der Dörfer.${Saetze.welche(w) ? ` Zwischen dem dritten und dem vierten Satz treibt „${Saetze.welche(w).n}“ vorbei.` : ''}${jung ? ' Die Insel ist noch jung, ihre Sinfonie auch. Mit jedem Jahr kommt etwas dazu.' : ''}`), el('div', { class: 'two' }, el('button', { class: 'go', onclick: () => auftritt() }, 'Konzert beginnen'), jung ? el('button', { class: 'lk', onclick: () => auftritt({ seed: 77, jahre: 239 }) }, 'Sinfonie einer alten Insel hören') : null)));
      flaschen(B); if (!snd.on) B.append(el('div', { class: 'box' }, el('p', {}, snd.able ? 'Gerade ist die Musik aus.' : 'Dieser Browser kann hier keine Musik spielen. Die Noten kannst du trotzdem lesen.'), snd.able ? el('button', { class: 'go', style: 'margin-top:9px', onclick: () => music(true, true) }, 'Musik einschalten') : null));
      const gone = w.gone.filter(g => g.mu).slice().reverse().map(g => ({ id: 'g' + g.n, n: g.n, mu: g.mu, k: g.k, y: g.y, gone: 1 })), all = [...w.v.filter(v => v.mu), ...gone]; if (!all.some(v => v.id === openS)) { openS = (aimed() || {}).id || 0; verS = null; }
      for (const k of [0, 1]) { const vs = w.v.filter(v => v.mu && (v.k || 0) === k); if (vs.length) B.append(el('h2', {}, w.a > 1 ? S.volk(w.a).volk : k ? 'Schummerlinge' : 'Strandleute')); vs.forEach(v => song(B, v)); }
      if (gone.length) { B.append(el('h2', {}, 'Verstummte Lieder')); gone.forEach(v => song(B, v)); }
      sheetW = B.clientWidth; songSig = sig(); marks();
    },
    meer(B) { seeSig = seh(); karte.tafel(B); },
    leute(B) {
      const p = sel && S.any(w, sel);
      if (p) {
        const dead = p.d !== undefined, fort = dead && p.weg, anfang = w.a > 1 ? 'vor dem ersten Haus' : 'vor dem Schiffbruch', v = S.vill(w, p.v), kids = [...S.living(w), ...w.dead].filter(q => q.mo === p.id || q.fa === p.id), f = face(p); f.classList.add('face');
        B.append(el('button', { class: 'lk', onclick: () => { sel = 0; view && view.select(0); draw(); } }, '‹ Alle Leute'), el('div', { class: 'head' }, f, el('div', {}, el('h2', {}, S.full(p)), el('p', {}, p.ep ? 'genannt ' + p.ep : S.job(p) || 'Kind'))));
        if (!dead) B.append(el('p', { class: 'say', id: 'think', style: 'margin-top:12px' }, `„${S.thought(w, p)}“`));
        const d = el('dl'), row = (k, ...x) => x.filter(Boolean).length && d.append(el('dt', {}, k), el('dd', {}, ...x));
        row(fort ? 'Geboren' : 'Alter', fort ? S.year(p.b) > 0 ? 'Jahr ' + S.year(p.b) : cap(anfang) : dead ? `Jahr ${S.year(p.b) > 0 ? S.year(p.b) : anfang} bis ${S.year(p.d)}, ${S.age(w, p)} Jahre` : S.age(w, p) + ' Jahre'); if (dead) row(fort ? 'Verbleib' : 'Ende', `${p.n} ${p.c}.`); if ((p.a || 0) > 1 && p.a !== w.a) row('Volk', S.volk(p.a).volk); if (S.job(p)) row('Beruf', S.job(p)); row('Wesen', traits(p)); row('Dorf', v ? v.n : p.vn || 'verlassen'); if (p.x) row('Herkunft', `${cap(S.pr(p).er)} ${p.x}.`);
        if (!dead && p.pa) row('Liebt', nm(p.pa)); row('Eltern', ...join([nm(p.mo), nm(p.fa)])); if (kids.length) row('Kinder', ...join(kids.map(k => nm(k.id))));
        if (!dead) { const r = Object.entries(p.r).filter(([i]) => w.p[i] && +i !== p.pa && !kids.some(k => k.id === +i) && +i !== p.mo && +i !== p.fa).sort((a, b) => b[1] - a[1]); row('Mag', ...join(r.filter(q => q[1] > 20).slice(0, 3).map(q => nm(+q[0])))); row('Meidet', ...join(r.filter(q => q[1] < -20).slice(-3).map(q => nm(+q[0])))); }
        B.append(d); if (p.m && p.m.length) B.append(el('h2', {}, 'Woran ' + S.pr(p).er + ' sich erinnert'.replace('erinnert', dead ? 'erinnerte' : 'erinnert')), ...p.m.slice().reverse().map(m => el('p', { class: 'e i2' }, el('b', {}, `Jahr ${m.y}. `), m.x)));
        if (!dead) B.append(el('div', { class: 'two', style: 'margin-top:14px' }, view ? el('button', { class: 'go', onclick: () => anLand(v, p.id) }, 'Vor Ort besuchen') : null, S.adult(w, p) ? el('button', { class: 'lk', onclick: () => power('traum') }, 'Einen Traum schicken') : null)); return;
      }
      const box = el('div'), fill = () => { const q = query.toLowerCase(), all = S.living(w).filter(p => !q || S.full(p).toLowerCase().includes(q)), sc = p => (w.v.some(v => v.lead === p.id) ? 50 : 0) + (p.ep ? 30 : 0) + (p.v === aim ? 8 : 0) + S.age(w, p) / 20; all.sort((a, b) => sc(b) - sc(a));
        box.replaceChildren(...all.slice(0, 60).map(p => el('button', { class: 'p', onclick: () => choose(p.id, true) }, face(p), el('span', {}, el('b', {}, S.full(p)), el('small', {}, `${p.ep ? p.ep + ', ' : ''}${S.age(w, p)} Jahre, ${traits(p)}, ${(S.vill(w, p.v) || {}).n || ''}`))))); if (!all.length) box.append(el('p', { class: 'none' }, 'Niemand mit diesem Namen lebt gerade.')); };
      B.append(el('input', { id: 'q', type: 'search', placeholder: 'Namen suchen', 'aria-label': 'Namen suchen', value: query, oninput: e => { query = e.target.value; fill(); } }), box); fill();
    }
  };
  // Ein Dorflied: zugeklappt eine Zeile, aufgeklappt Noten, Strophe und Geschichte
  const plays = new Map(), PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z" fill="currentColor"/></svg>';
  let openS = 0, verS = null, alt = false, sheets = [], sheetW = 0, songSig = '', openF = 0, verF = null, openW = false; // alt: das Lied von vor der Flasche. openF, verF: aufgeklappte Flasche und gezeigte Fassung
  const sig = () => w.v.map(v => v.id + '.' + (v.mu ? (v.mu.fl || 0) + '.' + v.mu.h.length + '.' + Song.cur(v.mu).y + Song.cur(v.mu).f : '')).join() + w.gone.length;
  const songOf = id => { openS = id; verS = null; alt = false; setTab('lieder'); const b = $('body').querySelector('.auf'); if (b) b.scrollIntoView({ block: 'start' }); };
  async function playSong(v, ver, mu = v.mu) { const q = snd.now(); if (q && q.manual && q.id === v.id && q.ver === ver) { snd.stop(); marks(); return; } if (!snd.on && !await music(true, true)) return; snd.start({ id: v.id, mu, ver, manual: true, pop: v.gone ? 9 : S.inV(w, v).length }); marks(); }
  function song(B, v) {
    const on = openS === v.id, frueh = on && alt && v.old, mu = frueh ? v.old : v.mu, k = mu.k, now = Song.cur(mu), ver = on && verS && mu.h.includes(verS) ? verS : now, b = el('button', { class: 'play', onclick: () => playSong(v, ver, mu) }), kind = `${Song.keyName(mu, ver)}, ${Song.zaehler(ver.b).join('/')}-Takt, ${Song.INS[k][mu.i]}`, fl = v.mu.fl && S.flasche(w, v.mu.fl);
    plays.set(v.id, { b, ver, n: v.n }); const box = el('div', { class: 'box song' + (on ? ' auf' : '') }, el('div', { class: 'sh' }, el('button', { class: 'st', 'aria-expanded': String(on), onclick: () => { openS = on ? -1 : v.id; verS = null; alt = false; const y = $('body').scrollTop; draw(); $('body').scrollTop = y; } }, el('span', { class: 'dot', style: 'background:' + (v.gone ? 'var(--mute)' : createViewColors[v.c]) }), el('span', {}, el('b', {}, v.n), el('small', {}, v.gone ? `Leer seit Jahr ${v.y}. ${kind}` : kind))), b)); B.append(box); if (!on) return;
    if (v.old) box.append(el('div', { class: 'um', role: 'group', 'aria-label': 'Welches Lied' }, ...[['Aus der Flasche', false], ['Das alte Lied', true]].map(([t, x]) => el('button', { 'aria-pressed': String(alt === x), onclick: () => { alt = x; verS = null; draw(); } }, t))));
    const host = el('div', { class: 'host' }); box.append(host); const s = createScore.make(mu, ver, Math.min(560, host.clientWidth || 300), { label: `Noten: Das Lied von ${v.n}, ${kind}. ${ver.t.replace(/\|/g, ' ')}` }); host.append(s); sheets.push({ el: s, id: v.id, ver });
    const f = ver.n.flat(), say = [f.some(x => x[2] === 't') ? '† Hier fehlt jemand, deshalb schweigt das Lied an dieser Stelle.' : '', f.some(x => x[2] === 'x') ? '× Klatschen.' : '', k > 1 ? Fern.stave(mu, ver).fuss : k ? `Notiert wie für ein Naturhorn in ${['G', 'A', 'F'][mu.r % 3]}, klingt also ${['eine Quarte', 'eine kleine Terz', 'eine Quinte'][mu.r % 3]} tiefer. ${ver.m ? 'Die Zahlen zählen Untertöne.' : 'Die Zahlen nennen den Teilton.'}` : ''].filter(Boolean);
    if (say.length) box.append(el('p', { class: 'fuss' }, say.join(' '))); box.append(el('p', { class: 'true' }, el('b', {}, `Jahr ${ver.y}: `), ver.c)); if (fl && !frueh) box.append(el('p', { class: 'true' }, 'Dieses Lied kam in einer Flasche: ', el('button', { class: 'nm', onclick: () => flascheAuf(fl.id) }, `„${fl.n}“ von ${fl.a}`), '.')); if (frueh) box.append(el('p', { class: 'true' }, 'So sang das Dorf, bevor die Flasche kam. Die Alten summen es noch, wenn niemand zuhört.')); if (mu.g && mu.g.o && ver === now) box.append(el('p', { class: 'true' }, `Die zweite Stimme stammt aus ${mu.g.o}.`));
    if (mu.h.length > 1) { const d = el('details', { ontoggle: e => { openV = e.target.open; } }, el('summary', {}, `Wie es sich verändert hat, ${mu.h.length} Fassungen`), el('ol', {}, ...mu.h.map(q => el('li', { class: q === ver ? 'da' : '' }, el('button', { class: 'ver', title: 'Diese Fassung zeigen und anhören', 'aria-pressed': String(q === ver), onclick: () => { verS = q; draw(); playSong(v, q, mu); } }, el('b', {}, `Jahr ${q.y}`), ' ', q.c))))); d.open = openV; box.append(d); }
  }
  let openV = false;
  function marks() { const q = snd.now(); for (const [id, { b, ver, n }] of plays) { const an = !!q && q.manual && q.id === id && q.ver === ver; if (b.dataset.an !== String(an)) { b.dataset.an = an; b.innerHTML = an ? STOP : PLAY; b.setAttribute('aria-label', an ? 'Anhalten' : (/^f/.test(id) ? n : `Das Lied von ${n}`) + ' spielen'); } } }
  // Flaschenpost: was du geschickt hast und was daraus geworden ist
  const flascheAuf = id => { openF = id; verF = null; setTab('lieder'); const b = $('body').querySelector('.flauf'); if (b) b.scrollIntoView({ block: 'start' }); }, fmu = h => ({ k: h.k, r: h.r, i: h.i, ...(h.g ? { g: h.g } : {}), fl: 1, h: [h] });
  function flaschen(B) {
    const F = (w.fl || []).slice().reverse(), wer = f => S.singt(w, f.id).map(v => v.n), liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
    if (!F.length) { B.append(el('div', { class: 'box see' }, el('h3', {}, 'Flaschenpost'), el('p', {}, 'Wirf eine eigene Melodie ins Meer. Ein Dorf macht sie zu seinem Lied, und in hundert Jahren erkennst du sie vielleicht nicht wieder.'), el('button', { class: 'go', onclick: fuelle }, 'Flasche füllen'))); return; }
    B.append(el('h2', {}, 'Flaschenpost')); for (const f of F) {
      const on = openF === f.id, id = 'f' + f.id, ver = on && verF && f.h.includes(verF) ? verF : f.o, orig = ver === f.o, da = wer(f), job = orig ? post.orig(f.o, id) : { id, mu: fmu(ver), ver, manual: true, pop: 12 }, spiel = async j => { const q = snd.now(); if (q && q.id === id && q.ver === j.ver) { snd.stop(); return marks(); } if (!snd.on && !await music(true, true)) return; snd.start(j); marks(); }, b = el('button', { class: 'play', onclick: () => spiel(job) });
      plays.set(id, { b, ver, n: f.n }); const box = el('div', { class: 'box song' + (on ? ' flauf' : '') }, el('div', { class: 'sh' }, el('button', { class: 'st', 'aria-expanded': String(on), onclick: () => { openF = on ? 0 : f.id; verF = null; const y = $('body').scrollTop; draw(); $('body').scrollTop = y; } }, el('span', { class: 'dot', style: 'background:#2a9aa0' }), el('span', {}, el('b', {}, f.n), el('small', {}, `Von ${f.a}, angespült im Jahr ${f.y}. ${da.length ? 'Heute ' + (da.length > 1 ? 'singen' : 'singt') + ' es ' + liste(da) + '.' : 'Zurzeit singt es niemand.'}`))), b)); B.append(box); if (!on) continue;
      const host = el('div', { class: 'host' }); box.append(host); const mu = orig ? { k: 0, r: f.o.r, i: 0, h: [f.o], fl: 1 } : fmu(ver), s = createScore.make(mu, ver, Math.min(560, host.clientWidth || 300), { ...(orig ? { hz: f.o.hz } : {}), label: `Noten: ${f.n}, ${orig ? 'das Original' : `Fassung aus ${ver.vn}, Jahr ${ver.y}`}` }); host.append(s); sheets.push({ el: s, id, ver });
      box.append(el('p', { class: 'true' }, el('b', {}, orig ? 'Das Original: ' : `Jahr ${ver.y}, ${ver.vn}: `), orig ? `${f.by} fand es am Strand ${f.k ? 'unter' : 'von'} ${f.vn}.` : ver.c)); const l = w.leg.find(l => l.fl === f.id); if (l) box.append(el('p', { class: 'true' }, el('b', {}, 'Was man sich dazu erzählt: '), `„${l.ver[l.ver.length - 1].x}“`));
      if (!(w.a > 1)) box.append(el('div', { class: 'links' }, el('button', { class: 'lk', onclick: () => auftritt({ flasche: f.id }) }, 'Variationen hören'), konzert && konzert.kann ? el('button', { class: 'lk', onclick: e => konzert.heim(w, f, e.currentTarget) }, 'Noten mitnehmen') : null));
      const d = el('details', { ontoggle: e => { openW = e.target.open; } }, el('summary', {}, `Was daraus wurde, ${f.h.length} ${f.h.length === 1 ? 'Fassung' : 'Fassungen'}`), el('ol', {}, ...[f.o, ...f.h].map(q => el('li', { class: q === ver ? 'da' : '' }, el('button', { class: 'ver', title: 'Diese Fassung zeigen und anhören', 'aria-pressed': String(q === ver), onclick: () => { verF = q; draw(); spiel(q === f.o ? post.orig(f.o, id) : { id, mu: fmu(q), ver: q, manual: true, pop: 12 }); } }, el('b', {}, q === f.o ? 'Das Original' : `Jahr ${q.y}, ${q.vn}`), ' ', q === f.o ? 'So lag es in der Flasche.' : q.c))))); d.open = openW; box.append(d);
    }
    B.append(el('button', { class: 'lk', onclick: fuelle }, 'Noch eine Flasche füllen'));
  }
  function fuelle() { if (waking) return; if (!S.ready(w, 'flasche')) { const m = w.cd.flasche - w.t; caption({ x: `Das Meer bringt gerade noch die letzte Flasche weg. Warte ${m === 1 ? 'einen Monat' : m + ' Monate'} auf der Insel.` }, 5000); return; } post.auf(w, aimed()); }
  const openL = new Set();
  function draw() { const B = $('body'), y = B.scrollTop; B.replaceChildren(); TABS[tab](B); B.scrollTop = y; head(); labels(); dock(); $('tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); lastLog = w.log.length ? w.log[w.log.length - 1].id : 0; }
  function head() { const n = S.living(w).length; $('name').textContent = 'Insel ' + w.name; $('when').textContent = `Jahr ${S.year(w.t)}, ${SEASON(w.t % 12)}, ${n} Leute`; $('speed').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === speed)); }
  const lab = new Map(); let labSig = '';
  function labels() { const sig = w.v.map(v => v.id + v.n).join() + aim; if (sig === labSig) return; labSig = sig; lab.clear(); $('labels').replaceChildren(...w.v.map(v => { const b = el('button', { 'aria-pressed': String(aimed() === v), class: v.k ? 'k1' : '', onclick: () => visit(v) }, v.n); lab.set(v.id, b); return b; })); sungIn = 0; }
  let sungIn = 0, sungLine = ''; // die gerade gesungene Zeile steht am Dorfnamen
  function lyric(q) { const id = q && !q.soft && lab.has(q.id) ? q.id : 0, t = id ? q.ver.t.split('|')[q.line] || '' : ''; if (id === sungIn && t === sungLine) return; const old = lab.get(sungIn); if (old && old.lastElementChild) old.lastElementChild.remove(); sungIn = id; sungLine = t; if (id) lab.get(id).append(el('small', {}, '♪ ' + t)); }
  const pb = {};
  function dock() { const v = aimed(); if (v && $('aim').dataset.n !== v.n) { $('aim').dataset.n = v.n; $('aim').replaceChildren(`Trifft ${v.n}.`, el('span', {}, ' Anderes Ziel? Dorfnamen antippen.')); } for (const [k] of POW) { const c = S.cool(w, k); pb[k].setAttribute('aria-disabled', c < 1); pb[k].lastChild.style.width = c < 1 ? c * 100 + '%' : '0'; } }

  // ---------- Hauptschleife ----------
  let solid = [], camH = 0; const solids = () => { camH = $('cam').offsetHeight + 24; solid = ['dock', 'caption'].map($).filter(e => !e.hidden).map(e => { const r = e.getBoundingClientRect(), s = $('scene').getBoundingClientRect(); return { x: (r.left + r.right) / 2 - s.left, y: (r.top + r.bottom) / 2 - s.top, w: r.width, h: r.height }; }); }; // was den Dorfnamen im Weg steht
  const mond = () => { if (!view) return; const n = view.lit > .5; if ($('nacht').dataset.n !== String(n)) { $('nacht').dataset.n = n; $('nacht').setAttribute('aria-label', n ? 'Tag werden lassen' : 'Nacht werden lassen'); } };
  let druck = false, seeSig = '', pflT = 15; const seh = () => [see.log.length && see.log[see.log.length - 1].t, see.s.length, Object.keys(see.k).length, Math.floor(see.t / (speed === 3 ? 24 : 4))].join(); addEventListener('pointerdown', () => { druck = true; }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { druck = false; }, 120), true); // Knöpfe nicht unter dem Finger austauschen
  let prev = 0, wall = 0, uiT = 0, bubT = 4, bubP = 0, bubble = $('bubble');
  function loop(now) {
    requestAnimationFrame(loop); if (!w) return; const dt = Math.min(.1, (now - prev) / 1000 || 0), clock = Date.now(); prev = now; if (konzert.an) { wall = clock; konzert.frame(dt); return; } // im Konzert steht die Zeit still, an Land auch
    if (land.an) { wall = clock; land.frame(dt); mond(); return; } if (weg0 || rechnet) { wall = clock; if (fahrt && fahrt.an) fahrt.frame(dt); return; }
    if (wall && clock - wall > 6e4 && !since && !waking) { since = wall; back(); } wall = clock; // das Gerät hat geschlafen
    const rate = since || document.querySelector('dialog[open]') ? 0 : RATE[speed]; acc += dt * rate; let n = 0; const id0 = w.nid, shut = !w.vk; while (acc >= 1 && n++ < 8) { acc--; monat(); }
    if (n && speed < 3) { const e = w.log.filter(e => e.id >= id0 && e.i === 3).pop(); if (e) caption(e, speed === 1 ? 9000 : 5000); }
    if (shut && w.vk && !fern()) arrival(); hear(dt); if (karte.an) karte.frame(dt);
    if (view && !karte.an) {
      view.frame(w, dt, rate ? Math.min(1, acc) : 0, rate); const taken = solid.slice(), sw = $('scene').clientWidth;
      for (const v of w.v.slice().sort((a, b) => (b.id === sungIn) - (a.id === sungIn) || (b === aimed()) - (a === aimed()))) { const b = lab.get(v.id); if (!b) continue; const q = view.project(v.x, S.height(w.seed, v.x, v.z) + 5.2, v.z), sung = v.id === sungIn, bw = sung ? Math.max(v.n.length * 9 + 26, Math.min(sw < 500 ? 172 : 230, sungLine.length * 6.6 + 40)) : v.n.length * 9 + 26, bh = sung ? 56 : 30, inside = q.ok && q.x > 0 && q.x < sw && q.y > 4; q.x = Math.max(bw / 2 + 6, Math.min(q.x, sw - bw / 2 - (q.y - bh / 2 < camH ? 64 : 6))); const ok = inside && !taken.some(t => Math.abs(t.x - q.x) < (t.w + bw) / 2 && Math.abs(t.y - q.y) < (t.h + bh) / 2); b.style.visibility = ok ? '' : 'hidden'; if (ok) { taken.push({ x: q.x, y: q.y, w: bw, h: bh }); b.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`; } }
      if (rate && speed === 1 && (bubT -= dt) < 0) { const near = [...view.folk].filter(([id, f]) => f.on && w.p[id]).map(([id, f]) => [id, view.project(f.x, f.y + 1.5, f.z)]).filter(([, q]) => q.ok && q.x > 120 && q.x < $('scene').clientWidth - 130 && q.y > 130 && q.y < $('scene').clientHeight - 150 && !taken.some(t => Math.abs(t.x - q.x) < t.w / 2 + 110 && Math.abs(t.y - q.y + 24) < t.h / 2 + 24)); if (bubP) { bubP = 0; bubT = 3 + Math.random() * 5; } else if (near.length) { bubP = near[Math.floor(Math.random() * near.length)][0]; bubble.textContent = S.thought(w, w.p[bubP]); bubT = 5; } else bubT = 3; }
      const f = bubP && speed === 1 && view.folk.get(bubP); if (f && f.on && w.p[bubP]) { const q = view.project(f.x, f.y + 1.6 * f.s, f.z); bubble.hidden = false; bubble.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-115%)`; } else bubble.hidden = true;
    }
    if ((uiT -= dt) < 0) {
      uiT = speed === 3 ? .5 : .35; head(); labels(); dock(); solids(); const id = w.log.length ? w.log[w.log.length - 1].id : 0;
      if (tab === 'chronik' && id !== lastLog && $('body').scrollTop < 30) draw(); if (tab === 'lieder' && (sheetW !== $('body').clientWidth || songSig !== sig())) draw(); marks(); mond(); if (tab === 'meer' && !druck && seeSig !== seh() && $('body').scrollTop < 60) draw(); if ((pflT -= uiT) < 0) { pflT = 20; pflege(); }
      if (speed && !since && !waking) { if (clock - wroteAt > 12000) saveLocal(); if (ref && clock - tried > 6e4) sync(); }
    }
  }

  // ---------- Musik ----------
  let hearT = 0;
  const ton = () => { const on = !!want && snd.on, b = $('ton'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Musik ausschalten' : 'Musik einschalten'); };
  async function music(x, loud) { // loud: ausdrücklich verlangt, dann sagen wir auch, wenn es nicht klappt
    want = x; try { localStorage.setItem(TON, x ? '1' : '0'); } catch { } let ok = false; if (x) ok = await snd.wake(); else snd.mute(); ton();
    if (x && !ok && loud) caption({ x: snd.able ? 'Der Browser gibt den Ton noch nicht frei. Tippe noch einmal auf den Lautsprecher.' : 'Dieser Browser kann hier keine Musik spielen. Die Noten stehen unter „Musik“.' }, 6000); if (tab === 'lieder') draw(); return ok;
  }
  function hear(dt) { // Ohren der Insel: Welches Dorf ist nah, wer ist wach, wie klingt die Luft
    const q = snd.on ? snd.now() : null; lyric(q); if (view) view.sing(q && !q.soft && lab.has(q.id) && !(q.manual && q.ver !== Song.cur((S.vill(w, q.id) || {}).mu || { h: [null] })) ? q.id : 0, q ? q.ver.s * (q.ver.b === '6/8' ? 3 : 2) : 500);
    for (const s of sheets) if (q && q.id === s.id && q.ver === s.ver) s.el.mark(q.b, q.j, q.line); else s.el.mark(null, 0, -1); post.frame();
    if (post.offen) { if (q && !q.manual) snd.stop(); return; } if (!snd.on || (hearT -= dt) > 0) return; hearT = .25; if (view) snd.air({ night: view.lit, close: Math.max(0, Math.min(1, (95 - view.dist) / 75)), storm: view.storming });
    snd.listen(w.v.filter(v => v.mu).map(v => ({ id: v.id, mu: v.mu, ver: Song.cur(v.mu), pop: S.inV(w, v).length, near: view ? view.near(v) : v === aimed() ? .8 : .3, awake: view ? view.voice[v.k ? 1 : 0] : 1 })), .25);
  }
  function arrival() { // die Tür geht auf: Das sieht man nur einmal, also langsam
    const e = w.log.filter(e => e.k === 'tor').pop(), v = w.v.find(v => v.k); if (speed > 1) { speed = 1; acc = 0; } const free = view && !document.querySelector('dialog[open]') && !view.touching; if (free) film(17000); if (e) caption(e, 17000); snd.accent('tor', { r: v && v.mu ? v.mu.r : 0 });
    if (free) { if (sel) { sel = 0; tab = 'chronik'; } view.select(0); view.door(); } draw();
  }

  // ---------- Übers Meer ----------
  const karte = createKarte({ el, calm, stand: () => ({ m: see, ort, heim, w, f: Math.min(1, acc) }), segeln: (id, direkt) => segeln(id, direkt), ansehen: auf => { if (auf && tab !== 'meer') setTab('meer'); else if (tab === 'meer') draw(); } });
  const zurKarte = id => { if (waking || since || weg()) return; clearTimeout(filmT); film(0); if (sel) { sel = 0; view && view.select(0); } karte.auf(id); };
  // Holt eine Insel aus dem Schlaf oder lässt sie entstehen. Gerechnet wird in Häppchen, damit das Bild nicht stehen bleibt
  async function holen(id) { if (id === HEIM) return heim; const k = see.k[id], q = k && k.s ? await lager.hole(id, heim.seed, k.at || 0) : null; if (q === undefined) throw new Error('Insel gerade nicht erreichbar'); return q || Meer.geburt(see, id); }
  function segeln(id, direkt = false, name = gastName()) {
    if (waking || since || weg() || id === ort || Meer.weit(see, ort, id) > karte.WEIT) return; const z = Meer.zelle(see.seed, ...Meer.ort(id));
    if (!name && z.a !== null && !direkt) { hin = { ziel: id }; $('landT').textContent = 'Unter Segel'; $('landX').textContent = 'Wer irgendwo ankommt, braucht einen Namen. Die Leute merken ihn sich und erzählen ihn weiter, mit jeder Generation ein wenig falscher.'; $('landN').value = ''; return open($('dLand')); }
    clearTimeout(filmT); film(0); const q = snd.on && snd.now(); if (q && q.manual) snd.stop(); if (neu) gelesen(); if (fern()) Meer.schlafe(see, ort, w); saveLocal(); karte.zu(); $('caption').hidden = true;
    const f = weg0 = { von: ort, nach: id, z, dau: Meer.dauer(Meer.weit(see, ort, id)), um: 0, welt: null, da: false, fehl: null, leer: z.a === null, neu: !see.k[id] || !see.k[id].s, blau: !see.k[id] }; if (!f.leer) holen(id).then(x => { f.welt = x; }, e => { grumble(e); f.fehl = e; });
    if (!direkt && fahrt && fahrt.kann) fahrt.auf(f); else ohneFahrt(f);
  }
  // Rechnet die Reise mit: p Anteil des Wegs, ms Rechenzeit. true: Drüben ist alles bereit
  function unterwegs(f, p, ms = 6) {
    const ziel = Math.floor(p * f.dau + 1e-6); while (f.um < ziel) { f.um++; Meer.monat(see, { [HEIM]: heim }); } if (f.fehl) return true; const id = f.leer ? f.von : f.nach, q = f.leer ? w : f.welt; if (!q) return false; f.da = id === HEIM || Meer.nachholen(see, id, q, ms); return f.da && f.um >= f.dau;
  }
  function ankunft(f, landen) { // gibt zurück, was im Logbuch steht
    weg0 = null; wall = Date.now(); acc = 0; const id0 = see.log.length ? see.log[see.log.length - 1] : null; let erst = false;
    if (f.fehl) { Meer.nachholen(see, f.von, w); wechsel(f.von, w); caption({ x: 'Der Wind hat gedreht, du bist wieder da, wo du losgefahren bist. Versuch es später noch einmal.' }, 9000); }
    else if (f.leer) { Meer.wasser(see, f.nach); if (f.von !== HEIM) Meer.nachholen(see, f.von, w); wechsel(f.von, w); caption({ x: `Du bist zurück auf ${see.k[f.von].n}. Gefunden: ${f.z.n}. ${f.z.t}` }, 12000); }
    else { erst = Meer.entdecke(see, f.nach, f.welt); wechsel(f.nach, f.welt, !!landen); }
    played = true; touched = Date.now(); saveLocal(); sync(); karte.hier(); if (landen && !f.fehl && !f.leer) landen(erst); else if (!f.leer && !f.fehl) caption({ x: erst ? `Du hast ${w.name} gefunden. ${S.volk(w.a) ? S.volk(w.a).kurz : Voelker[0].kurz}` : f.nach === HEIM ? `Wieder zu Hause. Auf ${w.name} schreibt man das Jahr ${S.year(w.t)}.` : `Wieder auf ${w.name}. Hier schreibt man das Jahr ${S.year(w.t)}.` }, 12000); return see.log[see.log.length - 1] !== id0;
  }
  function ohneFahrt(f) { nebel(f.leer ? f.z.n : see.k[f.nach] ? see.k[f.nach].n : 'Unbekanntes Wasser', f.leer ? f.z.t : `Du verschläfst die Überfahrt. ${f.dau} Monate vergehen.`); let n = 0; const t0 = Date.now(), los = () => { if (weg0 !== f) return; const da = unterwegs(f, Math.min(1, ++n / 12), 30); if (da && Date.now() - t0 > (f.leer ? 2600 : 1300)) { ankunft(f); nebel(); } else setTimeout(los, 24); }; setTimeout(los, 60); }
  // Inseln mit Handel schlafen nie sehr tief: Alle zehn Jahre rechnet eine von ihnen im Hintergrund nach
  let pfl = false; async function pflege() {
    if (pfl || !see || weg() || since || waking || document.hidden) return; const m = see, seed = heim.seed, id = Object.keys(m.k).filter(i => i !== HEIM && i !== ort && m.k[i].x && m.t - m.k[i].lt > 120).sort((a, b) => m.k[a].lt - m.k[b].lt)[0]; if (!id) return; pfl = true; const q = await lager.hole(id, seed, m.k[id].at || 0).catch(() => null); if (!q) { m.k[id].lt = m.t; pfl = false; return; }
    const los = () => { if (see !== m || ort === id || weg()) { pfl = false; return; } const da = Meer.nachholen(m, id, q, 4); S.use(w); if (da) { Meer.schlafe(m, id, q); m.k[id].at = Date.now(); lager.lege(id, q, seed); pfl = false; } else setTimeout(los, 50); }; los();
  }

  // An Land: beim ersten Mal fragt das Boot nach einem Namen
  let hin = null, name1 = ''; const gastName = () => { if (w.gast) return w.gast.n; if (heim.gast) return heim.gast.n; try { return localStorage.getItem('lebende-insel-gast') || ''; } catch { return ''; } };
  function anLand(v = aimed(), pid = 0) { if (!view || waking || since || weg()) return; hin = [v && v.id, pid]; if (w.gast) return losfahren(); $('landT').textContent = 'An Land gehen'; $('landX').textContent = 'Zusehen ändert nichts. Wer aussteigt, kommt in der Geschichte vor: Die Leute merken sich deinen Besuch und erzählen ihn weiter, mit jeder Generation ein wenig falscher.'; $('landN').value = gastName(); open($('dLand')); }
  function losfahren() { clearTimeout(filmT); film(0); karte.zu(); if (sel) { sel = 0; view.select(0); } const v = S.vill(w, hin[0]) || aimed(); aim = v.id; const q = snd.on && snd.now(); if (q && q.manual) snd.stop(); if (neu) gelesen(); saveLocal(); land.auf(w, v, hin[1]); }
  function merke(k, a, b) {
    if (k === 'besuch') { S.besuch(w, a, { n: name1 || gastName() || 'Niemand', f: b }); played = true; touched = Date.now(); saveLocal(); sync(); }
    else if (k === 'ton') music(true, true).then(ok => { if (ok && land.an) land.bitte(a); }); else if (k === 'flasche' && snd.on) snd.start(post.orig(a.o, 'f' + a.id));
  }
  function auftritt(probe) { if (waking || since || weg()) return; karte.zu(); clearTimeout(filmT); film(0); if (sel) { sel = 0; view && view.select(0); } if (neu) gelesen(); saveLocal(); konzert.auf(w, probe); }

  let filmT = 0; const film = ms => { clearTimeout(filmT); document.body.classList.toggle('film', ms > 0); if (ms) filmT = setTimeout(film, ms, 0); };

  // ---------- Start ----------
  const createViewColors = createView.COLORS;
  $('speed').append(...SPN.map(([t, l], i) => el('button', { 'aria-label': l, title: l, onclick: () => { if (waking) return; const halt = !speed !== !i; speed = i; head(); saveLocal(); if (halt) sync(); } }, t)));
  $('tabs').append(...[['chronik', 'Chronik'], ['legenden', 'Legenden'], ['lieder', 'Musik'], ['doerfer', 'Dörfer'], ['leute', 'Leute'], ['meer', 'Meer']].map(([t, n]) => el('button', { role: 'tab', 'data-t': t, onclick: () => setTab(t) }, n)));
  for (const [k, n, i] of POW) { const b = el('button', { onclick: () => power(k) }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><span>${n}</span><i></i>`; pb[k] = b; $('powers').append(b); }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  $('helloGo').onclick = () => { $('hello').close(); if (want === null && snd.able) music(true, true); }; $('helloNo').onclick = () => { $('hello').close(); music(false); };
  addEventListener('pointerdown', () => document.body.classList.contains('film') && film(0), true); // wer eingreift, bekommt die Leiste zurück
  $('ton').onclick = () => music(!(want && snd.on), true); $('nacht').onclick = () => view && view.skip();
  for (const t of ['click', 'touchend', 'keydown']) addEventListener(t, e => { if (want && !(e.target.closest && e.target.closest('#ton')) && (!snd.on || snd.ctx.state !== 'running')) snd.wake().then(ton); }, true); // Töne gibt der Browser erst nach einer Berührung frei
  $('own').addEventListener('submit', e => { e.preventDefault(); const n = $('ownN').value.replace(/[{}|<>]/g, '').trim(); if (!n) { $('ownN').focus(); return; } $('ownN').value = ''; $('dThing').close(); strike('strandgut', { o: { g: $('ownG').value, n } }); });
  $('mitPost').onclick = () => { $('dThing').close(); fuelle(); };
  $('seek').onclick = () => zurKarte(); $('mzu').onclick = () => { karte.zu(); $('seek').focus({ preventScroll: true }); };
  $('landen').onclick = () => anLand(); $('landF').addEventListener('submit', e => { e.preventDefault(); const n = $('landN').value.replace(/[{}|<>„“"]/g, '').trim().slice(0, 18) || 'Niemand'; try { localStorage.setItem('lebende-insel-gast', n); } catch { } name1 = n; $('dLand').close(); if (hin && hin.ziel) segeln(hin.ziel, false, n); else losfahren(); });
  $('fresh').onclick = () => { if (!waking) open($('dNew')); };
  $('newF').addEventListener('submit', e => { e.preventDefault(); $('dNew').close(); const b = born; genesis($('newN').value.replace(/[{}|<>]/g, '').trim()); $('newN').value = ''; born = b; played = true; loadedAt = touched = Date.now(); greet('ankommen'); saveLocal(); sync(); });
  $('zin').onclick = () => karte.an ? karte.zoom(1.35) : view && view.zoom(.75); $('zout').onclick = () => karte.an ? karte.zoom(.74) : view && view.zoom(1.33); $('zall').onclick = () => { if (karte.an) karte.alles(); else if (view) { view.select(0); view.home(); } };
  addEventListener('visibilitychange', () => { if (konzert.an) return; snd.sleep(document.hidden); if (land.an) return; document.hidden ? leave() : back(); }); addEventListener('pagehide', leave); addEventListener('pageshow', e => { if (e.persisted) back(); });
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = Date.now(); }, true);
  if (window.claude && claude.hot && claude.hot.snapshot) claude.hot.snapshot(() => { saveLocal(); return {}; });

  function genesis(name) {
    heim = w = S.begin((Math.random() * 2 ** 31) | 0, name); see = Meer.neu(heim); ort = HEIM; lager.vergiss(); karte.zu(); karte.neu(); $('fresh').hidden = false; born = true; played = false; loadedAt = 0; speed = 1; sel = 0; aim = 0; tab = 'chronik'; if (view) view.setWorld(w);
    $('helloT').textContent = 'Insel ' + w.name;
    $('helloB').replaceChildren(el('p', {}, `Vor ${S.year(w.t) - 1} Jahren sank hier ein Schiff. Heute leben ${S.living(w).length} Menschen auf der Insel, und niemand sagt ihnen, was sie tun sollen. Im Berg ist eine Tür. Sie hat keine Klinke.`), el('p', {}, 'Du bist das Schicksal. Schick einen Sturm, einen Fremden oder etwas Seltsames an den Strand und sieh zu, was sie daraus machen. Oder geh selbst an Land und rede mit ihnen.'), el('p', {}, 'Jedes Dorf hat ein Lied, das sich mit seiner Geschichte verändert. Unter „Musik“ spielt ein ganzes Orchester die Chronik der Insel, und du kannst eine eigene Melodie als Flaschenpost ins Meer werfen.'), el('p', {}, 'Wenn du gehst, leben sie weiter: Eine Stunde bei dir ist ein Jahr bei ihnen.'));
    if (neu) gelesen(); draw();
  }

  try { view = createView($('c'), calm); view.onFund = t => { if (weg()) return; const f = t.fl && S.flasche(w, t.fl), v = S.vill(w, t.v); if (f) return flascheAuf(f.id); caption({ x: t.fl ? 'Eine leere Flasche. Was darin war, singt niemand mehr.' : `${cap(S.obj(t, 'n', false))}. Angespült im Jahr ${t.y}${v ? ' bei ' + v.n : ''}.` }, 6000); }; view.onPick = id => { if (weg()) return; id ? choose(id, false) : (sel && setTab('chronik')); }; }
  catch (e) { view = null; console.error(e); $('labels').textContent = ''; $('bubble').hidden = false; $('bubble').textContent = 'Dieses Gerät kann die 3D-Insel nicht zeichnen. Chronik, Legenden und Schicksal funktionieren trotzdem.'; }
  fahrt = view ? createFahrt({ el, snd, view, calm, unterwegs, ankunft, nebel, stand: () => ({ m: see, w, v: aimed() }), landen: (v, erst) => { aim = v.id; view.schnitt(.33); land.auf(w, v, 0, { boot: 1, kennt: !!heim.gast, ...(erst ? { kopf: w.name, text: S.volk(w.a) ? S.volk(w.a).kurz : Voelker[0].kurz } : {}) }); } }) : { kann: false, an: false };
  konzert = createKonzert({ el, snd, view, calm, ende: k => { wall = Date.now(); if (view && k.w !== w) view.setWorld(w); if (!want) snd.mute(); ton(); draw(); saveLocal(); sync(); } });
  land = view ? createLandgang({ el, snd, view, calm, face, merke, ende: (k, l) => { wall = Date.now(); name1 = ''; if (l.karte) setTimeout(zurKarte, 0); labSig = ''; draw(); saveLocal(); sync(); if (l.geredet && !l.karte) caption({ x: l.geredet === 1 ? 'Du bist wieder oben. Unten redet man schon darüber.' : 'Du bist wieder oben. Unten vergleicht man gerade, was du wen gefragt hast.' }, 6000); } }) : { an: false }; if (!view) $('landen').hidden = true;
  const own = readLocal(), soon = wait(7000); if (own) { localOk = true; show(own); since = own.at; } else genesis(''); const dort = own ? zuletzt(own.ort) : null;
  savedLine(); if (window.claude) caption({ x: 'Einen Moment, das Schicksal sucht deine Insel …' }, 7000); requestAnimationFrame(loop);
  const online = connect(); Promise.race([online, soon]).then(() => dort).then(() => own ? back(soon) : meet(soon)).then(() => { if (own && want === null && !$('hello').open && !$('dTwo').open) { $('helloT').textContent = 'Neu auf der Insel'; $('helloB').replaceChildren(...news()); greet('weiterleben lassen'); } if (own && neu && !$('dTwo').open) { if ($('hello').open) $('helloB').append(...neues()); else caption({ x: 'Neu: ' + LANDGANG }, 14000); gelesen(); } }).then(() => online).then(() => { if (!tried) sync(); });
  ton(); if (document.fonts) document.fonts.ready.then(() => { if (tab === 'lieder') draw(); });
  window.insel = { get w() { return w; }, get heim() { return heim; }, get see() { return see; }, get ort() { return ort; }, get lager() { return lager; }, wechsel, segeln, get weg0() { return weg0; }, get karte() { return karte; }, get view() { return view; }, get snd() { return snd; }, get konzert() { return konzert; }, get land() { return land; }, get fahrt() { return fahrt; } };
}
