// Bilder von der offenen See, ohne Regie: hochsee PORT BREITE HÖHE [TEIL]
// TEIL 0 Einstellungen mit Boot und Inseln, 1 und 2 die Zeichen im leeren Wasser, 3 alle Inseln der Völker, 4 Frachter
module.exports = async ({ mk, O, port, args }) => {
  const [B, H, teil] = [+(args[0] || 1100), +(args[1] || 640), +(args[2] || 0)], p = await mk({ viewport: { width: B, height: H }, deviceScaleFactor: 1 }); await p.goto(`http://localhost:${port}/`); await p.waitForFunction(() => window.insel && insel.w && insel.view, null, { timeout: 30000 });
  await p.addStyleTag({ content: 'aside,#dock,#labels,#cam,dialog,#caption,#bubble{display:none!important}main{display:block!important}#scene{height:100vh}' });
  await p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); window.requestAnimationFrame = () => 0; window.hs = insel.view.hochsee(); });
  const bild = async (name, vor, n = 3) => { const t = Date.now(); const url = await p.evaluate(([f, n]) => { const g = eval('(' + f + ')')(window.hs), c = document.getElementById('c'); for (let i = 0; i < n; i++) window.hs.bild(i ? .05 : 3, g); return c.toDataURL('image/png'); }, [vor.toString(), n]); require('fs').writeFileSync(O + `hs-${B}-${name}.png`, Buffer.from(url.split(',')[1], 'base64')); console.log(name, Date.now() - t, 'ms'); };
  if (teil === 0) {
    await p.evaluate(() => { const w = insel.w, V = createView.COLORS; hs.neu({ tuch: w.v.map(v => V[v.c]), mit: 'ziege' }); const v = w.v[0]; window.L1 = hs.insel(w, v); window.L2 = null; L1.az = Math.PI; L1.d = 62; });
    await bild('1ab', hs => { hs.st.tod = .32; hs.st.az = -.5; hs.st.hoehe = .5; hs.st.moewen = 1; return { wo: [-2.9, 1.6, -4.7, .7, 1.7, 5] }; });
    await bild('2see', hs => { L1.d = 330; hs.st.tod = .6; hs.st.az = -.9; hs.st.hoehe = .8; hs.st.fische = 1; hs.st.moewen = 0; return { wo: [-10, 2.0, 1.0, 0, 1.8, -.5] }; });
    await bild('3abend', hs => { L1.d = 330; hs.st.tod = .755; hs.st.az = .35; hs.st.hoehe = .1; return { wo: [-2.2, 2.6, 7, 1.6, 1.8, -6] }; });
    await bild('4nacht', hs => { hs.st.tod = .95; hs.st.az = -.3; hs.st.hoehe = .26; return { wo: [3.6, 1.7, 7.4, -.5, 2.6, -5] }; });
    await bild('5sturm', hs => { hs.st.tod = .5; hs.st.az = .8; hs.st.hoehe = .5; hs.st.sturm = 1; return { wo: [-8, 2.4, 4, 0, 1.8, -1] }; }, 40);
    await bild('6land', hs => { hs.st.sturm = 0; hs.st.tod = .315; hs.st.az = .8; hs.st.hoehe = .24; L1.az = -.06; L1.d = 118; return { wo: [2.3, 2.7, 8.6, -.6, 2.4, -10] }; }, 40);
    await bild('7nah', hs => { L1.d = 66; hs.st.tod = .34; return { wo: [2.3, 2.7, 8.6, -.6, 2.4, -10] }; });
  }
  if (teil === 1 || teil === 2) {
    await p.evaluate(() => hs.neu({ tuch: ['#d92b3a', '#2f6fb0'], mit: '' })); const Z = await p.evaluate(() => Object.keys(hs.DINGE)); const A = teil === 1 ? Z.slice(0, 7) : Z.slice(7);
    for (const z of A) await bild('z-' + z, eval(`(hs => { if (window.Q) hs.weg(Q); hs.ort.v = 0; hs.st.tod = '${z}' === 'geist' ? .9 : '${z}' === 'leucht' ? .79 : .69; hs.st.az = .5; hs.st.hoehe = .36; hs.st.ruhe = '${z}' === 'still' ? 1 : 0; window.Q = hs.ding('${z}', -4, -6); const r = Q.g.ruhig || 8, b = innerWidth > innerHeight; Q.x = hs.ort.x - r * .5; Q.z = hs.ort.z - r * .8; Q.a = .25; return b ? { wo: [-r * .78, 2 + r * .1, r * .42, -r * .12, 1 + r * .1, -r * .52] } : { wo: [-2.4, 3.4, 7, -r * .42, .9 + r * .12, -r * .8] }; })`), 4);
  }
  if (teil === 3) {
    await p.evaluate(() => { hs.neu({ tuch: ['#d92b3a', '#2f6fb0'], mit: '' }); window.W = [2, 3, 4, 5, 6, 7].map(a => { const w = Sim.create(900 + a * 13, 'Test', a); for (let i = 0; i < 480; i++) Sim.tick(w); return w; }); Sim.use(insel.w); });
    for (const a of [2, 3, 4, 5, 6, 7]) await bild('i-' + a, eval(`(hs => { if (window.LL) LL.da = false; const w = W[${a - 2}]; window.LL = hs.insel(w, w.v[0]); Sim.use(insel.w); LL.d = 74; LL.az = .05; hs.ort.v = 0; hs.st.see.copy(LL.g.meer); hs.st.tod = ${a === 2 ? .775 : a === 4 ? .8 : .34}; hs.st.dunst = ${a === 4 ? .5 : 0}; hs.st.az = -.9; hs.st.hoehe = ${a === 2 || a === 4 ? .12 : .45}; return { wo: [-3.0, 2.8, 7.8, -2.2, 2.7, -10] }; })`));
  }
  if (teil === 4) {
    await p.evaluate(() => { const V = createView.COLORS; hs.neu({ tuch: V.slice(0, 7), mit: 'moewe' }); [0, 2, 3, 4, 5, 6, 7].forEach((a, i) => { const q = hs.schiff(a, a > 1 ? V.slice(1 + a * 5, 6 + a * 5) : V.slice(0, 2), -11 + i % 4 * 7.4, -5 - Math.floor(i / 4) * 9, 0); q.a = 2.4; q.g.winkt(9); }); hs.ort.v = 0; });
    await bild('frachter', hs => { hs.st.tod = .66; hs.st.az = -.6; hs.st.hoehe = .5; return { wo: [0, 7.5, 13, 0, 1.2, -6] }; }, 20);
  }
  console.log(p.fehler.length ? p.fehler.join('\n').slice(0, 1500) : 'keine Fehler');
};
