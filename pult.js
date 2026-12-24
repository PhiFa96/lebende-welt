// Das Notenpult: setzt einen Satz der Sinfonie mit Verovio, blättert mit der Musik um und lässt die Noten aufleuchten, die gerade klingen.
// createPult(halter, { auf, melde }): halter bekommt das Notenblatt, auf(tick) meldet einen angetippten Takt, melde(zustand) alles, was die Leiste wissen muss
const createPult = (halter, { auf, melde }) => {
  const VEROVIO = 'https://cdn.jsdelivr.net/npm/verovio@6.4.1/dist/verovio-toolkit-wasm.js', HOCH = 3950; // so hoch ist ein System mit dem ganzen Orchester
  const OPT = { condense: 'auto', condenseFirstPage: true, header: 'none', footer: 'none', spacingStaff: 6, mnumInterval: 0, systemDivider: 'none', justifyVertically: true, pageMarginTop: 60, pageMarginBottom: 40, pageMarginLeft: 60, pageMarginRight: 60 };

  // Der Notensetzer. Er läuft in einem eigenen Faden, damit Musik und Bild nicht stocken. Geht das nicht, arbeitet er hier auf der Seite
  function setzer(OPT, post) {
    let tk = null, M = null; const bereit = new Promise(r => { if (verovio.module.calledRun) r(); else verovio.module.onRuntimeInitialized = r; });
    const lage = () => ({ seiten: tk.getPageCount(), wo: M.takte.map((_, i) => tk.getPageWithElement('m' + i)) });
    return async ({ k, nr, o, xml, satz, s }) => {
      try {
        await bereit; tk ||= new verovio.toolkit();
        if (k === 'satz') { M = satz; tk.setOptions({ ...OPT, ...o, breaks: 'none' }); if (!tk.loadData(xml)) throw new Error('Noten nicht lesbar'); const mei = Partitur.mei(tk.getMEI({}), M); tk.setOptions({ breaks: 'auto' }); tk.loadData(mei); post({ nr, ...lage() }); }
        else if (k === 'mass') { tk.setOptions(o); tk.redoLayout(); post({ nr, ...lage() }); }
        else if (k === 'seite') post({ nr, svg: Partitur.saeubern(tk.renderToSVG(s)) });
      } catch (e) { post({ nr, fehler: String(e && e.message || e) }); }
    };
  }
  let los = null, senden = null, nummer = 0; const offen = new Map();
  const antwort = d => { const o = offen.get(d.nr); if (!o) return; offen.delete(d.nr); d.fehler ? o[1](new Error(d.fehler)) : o[0](d); };
  const frage = (k, d) => new Promise((ja, nein) => { const nr = ++nummer; offen.set(nr, [ja, nein]); senden({ k, nr, ...d }); });
  function hintergrund() {
    return new Promise((ja, nein) => {
      const eigen = ['song.js', 'satz.js', 'sinfonie.js', 'partitur.js'].map(f => new URL(f, document.baseURI).href);
      const url = URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(VEROVIO)},...${JSON.stringify(eigen)});const h=(${setzer})(${JSON.stringify(OPT)},d=>postMessage(d));onmessage=e=>h(e.data);postMessage({da:1});`], { type: 'text/javascript' })), W = new Worker(url);
      W.onerror = e => { e.preventDefault && e.preventDefault(); W.terminate(); nein(new Error(e.message || 'Hintergrund nicht erlaubt')); for (const [, o] of offen) o[1](new Error('abgebrochen')); offen.clear(); los = null; };
      W.onmessage = e => { if (e.data.da) { senden = d => W.postMessage(d); W.onmessage = q => antwort(q.data); URL.revokeObjectURL(url); ja(); } else antwort(e.data); };
    });
  }
  const hier = () => new Promise((ja, nein) => { const s = document.createElement('script'); s.src = VEROVIO; s.onload = () => { const h = setzer(OPT, d => antwort(d)); senden = d => h(d); ja(); }; s.onerror = () => { s.remove(); nein(new Error('Verovio nicht erreichbar')); }; document.head.append(s); });
  const start = () => los ||= hintergrund().catch(e => { console.warn('Notensatz läuft auf der Seite selbst:', e.message); return hier(); }).catch(e => { los = null; throw e; });

  // ---------- Blatt ----------
  const blatt = document.createElement('div'), schein = document.createElement('i'); blatt.className = 'blatt'; schein.className = 'schein'; schein.hidden = true; halter.append(blatt);
  let S = null, i = -1, M = null, L = null, p = 0, soll = 0, tick = 0, gross = 1, lauf = 0, takte = [], noten = [], an = new Set(), takt = -1, lager = new Map(), breite = 0, hoehe = 0;
  try { gross = clampG(+localStorage.getItem('lebende-insel-noten') || 1); } catch { }
  function clampG(x) { return Math.max(.7, Math.min(2.6, x)); }
  // Ein ganzes Orchestersystem soll auf die Seite passen. Auf kleinen Bildschirmen bleiben die Noten lesbar, dafür lässt sich das Blatt schieben
  const mass = () => { breite = halter.clientWidth; hoehe = halter.clientHeight; const k = Math.floor(Math.max(breite > 600 ? .14 : .165, hoehe / HOCH) * gross * 100) / 100; return { scale: Math.round(k * 100), pageWidth: Math.floor(breite / k), pageHeight: Math.max(HOCH, Math.floor(hoehe / k)) }; };
  let gesetzt = ''; const gleich = o => { const a = JSON.stringify(o); if (a === gesetzt) return true; gesetzt = a; return false; }; // Gleiche Maße müssen nicht neu umbrochen werden
  const taktBei = t => { let a = 0, z = M.takte.length - 1; while (a < z) { const m = (a + z + 1) >> 1; if (M.takte[m].t <= t) a = m; else z = m - 1; } return a; };
  const hole = s => { if (!lager.has(s)) { const q = frage('seite', { s }); lager.set(s, q); q.catch(() => lager.delete(s)); if (lager.size > 7) lager.delete(lager.keys().next().value); } return lager.get(s); };
  const sag = (z = {}) => melde({ seite: p, seiten: L ? L.seiten : 0, satz: i, ...z });

  async function zeige(sinfonie, nr, t = 0) { // setzt einen Satz neu, falls er nicht schon auf dem Pult liegt
    tick = t; if (S === sinfonie && i === nr && L) return neu();
    const m = ++lauf; S = sinfonie; i = nr; M = S.saetze[nr]; L = null; p = 0; leer(); sag({ laedt: 1 });
    try {
      await start(); await new Promise(r => setTimeout(r, 160)); if (m !== lauf) return; // Wer schnell durch die Sätze springt, bekommt nur den letzten gesetzt
      const xml = Partitur.schreibe(S, { satz: nr, knapp: 1, bild: 1 }), satz = { takte: M.takte, marken: M.marken, tempo: M.tempo, naturhorn: M.naturhorn, spuren: Object.fromEntries(Object.entries(M.spuren).map(([k, v]) => [k, { length: v.length }])) };
      if (!halter.clientWidth) { S = null; i = -1; return; } // inzwischen zugeklappt: beim nächsten Öffnen von vorn
      const o = mass(); gleich(o); const l = await frage('satz', { xml, satz, o }); if (m !== lauf) return; L = l; lager.clear(); await blaettere(L.wo[taktBei(tick)] || 1);
    } catch (e) { if (m === lauf) { console.warn('Partitur:', e); S = null; sag({ fehler: 1 }); } }
  }
  async function neu() { // andere Größe: neu umbrechen
    if (!L || !halter.clientWidth) return; const o = mass(); if (gleich(o)) return folge(tick); const m = ++lauf; sag({ laedt: 1 }); try { const l = await frage('mass', { o }); if (m !== lauf) return; L = l; lager.clear(); await blaettere(L.wo[taktBei(tick)] || 1); } catch (e) { if (m === lauf) sag({ fehler: 1 }); }
  }
  function leer() { blatt.replaceChildren(); takte = []; noten = []; an.clear(); takt = -1; }
  async function blaettere(s) {
    if (!L || s < 1 || s > L.seiten) return; soll = s; const m = lauf, { svg } = await hole(s); if (m !== lauf || soll !== s) return;
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, bild = document.importNode(doc, true); leer(); blatt.append(schein, bild); p = s; const o = blatt.getBoundingClientRect();
    for (const g of bild.querySelectorAll('g.measure')) { const st = [...g.children].filter(x => x.classList.contains('staff')).map(x => x.querySelector('path')).filter(Boolean); if (!st.length) continue; const a = st[0].getBoundingClientRect(), z = st[st.length - 1].getBoundingClientRect(); takte.push({ i: +g.id.slice(1), x: a.left - o.left, w: a.width, y: a.top - o.top, h: z.bottom - a.top }); }
    for (const e of bild.querySelectorAll('g.note[id^=n]')) { const q = e.id.match(/^n(\d+)-(\d+)-/); if (q) noten.push({ e, t: +q[1], z: +q[1] + +q[2] }); }
    halter.scrollTop = 0; sag(); folge(tick); if (s < L.seiten) hole(s + 1).catch(() => { });
  }
  function folge(t) { // wird bei jedem Bild gerufen
    tick = t; if (!L || !p) return; const b = taktBei(t), s = L.wo[b]; if (s !== p && s !== soll) blaettere(s).catch(() => { }); if (s !== p) return;
    if (b !== takt) { takt = b; const q = takte.find(x => x.i === b); schein.hidden = !q; if (q) { schein.style.cssText = `left:${q.x}px;top:${q.y - 5}px;width:${q.w}px;height:${q.h + 10}px`; const y = q.y - 14, z = q.y + q.h + 14; if (halter.scrollHeight > halter.clientHeight + 4 && (y < halter.scrollTop && z - y < halter.clientHeight || z > halter.scrollTop + halter.clientHeight && z - y < halter.clientHeight || y > halter.scrollTop + halter.clientHeight || z < halter.scrollTop)) halter.scrollTop = Math.max(0, y); } }
    for (const n of an) if (t < n.t || t >= n.z) { n.e.classList.remove('an'); an.delete(n); }
    for (const n of noten) if (t >= n.t && t < n.z && !an.has(n)) { n.e.classList.add('an'); an.add(n); }
  }
  blatt.addEventListener('click', e => { if (!L) return; const o = blatt.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top, q = takte.find(k => x >= k.x && x < k.x + k.w && y >= k.y - 24 && y < k.y + k.h + 24); if (q) auf(M.takte[q.i].t); });
  let uhr = 0; new ResizeObserver(() => { if (!L || !halter.clientHeight) return; clearTimeout(uhr); uhr = setTimeout(neu, 350); }).observe(halter);
  return {
    zeige, folge, weg() { lauf++; S = null; L = null; leer(); },
    zoom(f) { const g = clampG(gross * f); if (g === gross) return; gross = g; try { localStorage.setItem('lebende-insel-noten', String(g)); } catch { } neu(); },
    // Tick, an dem die nächste oder vorige Seite beginnt
    seite(d) { if (!L) return null; const s = Math.max(1, Math.min(L.seiten, (p || 1) + d)), b = L.wo.indexOf(s); return b < 0 ? null : M.takte[b].t; }, get da() { return !!L; }, get blatt() { return blatt; }
  };
};
