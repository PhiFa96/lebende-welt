// Was man nur aus der Nähe sieht: Gesichter, Arme, Handwerkszeug, Gras, Blumen, Schornsteinrauch, Glühwürmchen.
// Läuft nur beim Landgang. Von oben sieht die Insel aus wie immer.
const createNah = ({ T, scene, Many, Glow, merge, box, cone, cyl, ico, lam, C, vc }) => {
  const N = 72, kugel = (r, a = 8, b = 6, ...q) => new T.SphereGeometry(r, a, b, ...q), farbig = () => lam({ vertexColors: true }), beid = o => lam({ side: T.DoubleSide, ...o }), PI = Math.PI;
  const bogen = (r, d, w) => { const g = new T.TorusGeometry(r, d, 4, 8, w); g.rotateZ((PI - w) / 2); return g; }; // nach oben offener Bogen wird mit rz gedreht
  const auge = (r, off, glanz, hoch = 1) => merge([...[-1, 1].map(s => [kugel(r, 8, 6).scale(1, hoch, .55), '#1b2621', s * off, 0, 0]), ...[-1, 1].map(s => [ico(r * .3), glanz, s * off + r * .32, r * .36 * hoch, r * .5])]);
  const braue = (dreh, off = .083) => merge([-1, 1].map(s => [box(.085, .017, .014), '#fff', s * off, 0, 0, 0, s * .32, s * dreh]));
  const haar = lam({ side: T.DoubleSide, vertexColors: true });
  // Schummerlinge tragen ihre Kapuze vorn offen
  const kapuze = (() => { const g = [[kugel(.315, 12, 7, PI / 2 + .92, 2 * PI - 1.84, .55, 1.95), '#fff', 0, -.01, -.045], [kugel(.315, 12, 3, 0, 2 * PI, 0, .62), '#fff', 0, -.01, -.045], [cone(.19, .5, 7), '#fff', 0, .3, -.17, -.6, 0, 0]]; return merge(g); })();
  const M = {
    auge0: new Many(auge(.03, .082, '#ffffff', 1.15), vc, N, false), auge1: new Many(auge(.05, .088, '#a4f7de', 1.18), new T.MeshBasicMaterial({ vertexColors: true }), N, false),
    brau0: new Many(braue(.06), farbig(), N, false, true), brau1: new Many(braue(.42), farbig(), N, false, true), brau2: new Many(braue(-.36), farbig(), N, false, true),
    nase: new Many(merge([[kugel(.034, 6, 5).scale(.85, 1, 1.1), '#fff', 0, 0, 0]]), farbig(), N, false, true),
    mund: new Many(merge([[kugel(.036, 8, 5).scale(1, .42, .4), '#6e2530', 0, 0, 0]]), vc, N, false),
    froh: new Many(merge([[bogen(.05, .0085, 1.9).rotateZ(PI).translate(0, .03, 0), '#6e2530', 0, 0, 0]]), vc, N, false), truebe: new Many(merge([[bogen(.05, .0085, 1.7).translate(0, -.04, 0), '#6e2530', 0, 0, 0]]), vc, N, false),
    wange: new Many(merge([-1, 1].map(s => [new T.CircleGeometry(.034, 9), '#fff', s * .137, 0, 0, 0, s * .66, 0])), farbig(), N, false, true),
    arm: new Many(merge([[cyl(.05, .068, .33, 6), '#fff', 0, -.165, 0]]), farbig(), N * 2, true, true), hand: new Many(merge([[ico(.055, 1), '#fff', 0, -.365, .005]]), farbig(), N * 2, false, true),
    fuss: new Many(merge([[box(.105, .07, .19), '#3b2c26', 0, .035, .03]]), vc, N * 2, false),
    kragen: new Many(merge([[new T.TorusGeometry(.15, .035, 5, 10).rotateX(PI / 2), '#fff', 0, 0, 0]]), farbig(), N, false, true), schuerze: new Many(merge([[new T.CylinderGeometry(.215, .335, .46, 7, 1, true, -.62, 1.24), '#fff', 0, 0, .012]]), beid({ vertexColors: true }), N, false, true),
    lang: new Many(merge([[kugel(.272, 10, 6, PI * .9, PI * 1.2, 0, 2.3), '#fff', 0, .02, -.005], [box(.3, .2, .1), '#f0f0f0', 0, -.2, -.16, .16, 0, 0]]), haar, N, false, true), dutt: new Many(merge([[ico(.105, 1), '#fff', 0, .2, -.18], [kugel(.27, 10, 5, PI * .95, PI * 1.1, 0, 1.95), '#f4f4f4', 0, .02, -.005]]), haar, N, false, true),
    zopf: new Many(merge([[kugel(.27, 10, 5, PI * .95, PI * 1.1, 0, 1.9), '#f4f4f4', 0, .02, -.005], ...[-1, 1].flatMap(s => [0, 1, 2].map(i => [ico(.062 - i * .009), i % 2 ? '#ececec' : '#fff', s * (.235 + i * .012), -.12 - i * .1, -.02 + i * .01])), ...[-1, 1].map(s => [ico(.032), '#d92b3a', s * .262, -.4, .005])]), haar, N, false, true),
    bart: new Many(merge([[kugel(.232, 9, 5, 0, 2 * PI, 1.86, .95).scale(1, 1.12, 1), '#fff', 0, .03, .012], [cone(.12, .2, 6), '#f4f4f4', 0, -.26, .06, PI, 0, 0]]), haar, N, false, true), schnauz: new Many(merge([-1, 1].map(s => [box(.075, .026, .03), '#fff', s * .034, 0, 0, 0, s * .2, s * -.28])), haar, N, false, true),
    hut: new Many(merge([[cyl(.42, .44, .03, 12), '#fff', 0, 0, 0], [cyl(.2, .26, .2, 9), '#f2f2f2', 0, .1, 0], [cyl(.268, .272, .05, 9), '#a5534a', 0, .035, 0]]), farbig(), N, true, true),
    kapuze: new Many(kapuze, haar, N, true, true),
    // Handwerkszeug, senkrecht in der rechten Hand oder am Arm
    stab: new Many(merge([[cyl(.017, .022, 1.35, 5), '#7a5638', 0, .66, 0], [new T.TorusGeometry(.085, .017, 5, 9, 4.2).rotateZ(-.5), '#7a5638', -.075, 1.37, 0]]), vc, N, false), hacke: new Many(merge([[cyl(.017, .02, 1.15, 5), '#8a6a4a', 0, .57, 0], [box(.2, .035, .09), '#6b7378', .07, 1.13, 0, 0, 0, -.3]]), vc, N, false),
    angel: new Many(merge([[cyl(.006, .02, 1.9, 5), '#8a6a4a', 0, .85, .26, .3, 0, 0], [cyl(.0025, .0025, .95, 3), '#e8ecea', 0, 1.29, .53], [ico(.022), '#d92b3a', 0, .81, .53]]), vc, N, false), hammer: new Many(merge([[cyl(.017, .017, .36, 5), '#8a6a4a', 0, .42, .02], [box(.085, .09, .17), '#5b6368', 0, .6, .02]]), vc, N, false),
    korb: new Many(merge([[cyl(.15, .11, .13, 9), '#b98a52', 0, .3, .02], [new T.TorusGeometry(.135, .012, 4, 10, PI), '#a67742', 0, .36, .02], ...[[-.06, .02], [.06, 0], [0, .08], [.02, -.06]].map(([x, z], i) => [ico(.055, 1), ['#d9a25a', '#c78a46', '#e3b26a', '#d1964e'][i], x, .375, z + .02])]), vc, N, false), pilzkorb: new Many(merge([[cyl(.15, .11, .13, 9), '#6a5f52', 0, .3, .02], [new T.TorusGeometry(.135, .012, 4, 10, PI), '#5a5044', 0, .36, .02], ...[[-.06, .02], [.06, 0], [0, .08]].map(([x, z]) => [kugel(.055, 7, 4, 0, 6.3, 0, 1.6), '#a4f7de', x, .37, z + .02])]), vc, N, false),
    buch: new Many(merge([[box(.2, .03, .15), '#7d2a35', 0, .46, .06, .5, 0, 0], [box(.18, .02, .135), '#f6ead0', 0, .478, .07, .5, 0, 0]]), vc, N, false), kerze: new Many(merge([[cyl(.022, .026, .2, 7), '#f6ead0', 0, .5, .04], [cone(.017, .055, 5), '#ffd27a', 0, .63, .04]]), new T.MeshBasicMaterial({ vertexColors: true }), N, false),
    halm: new Many((() => { const p = [], n = [], c = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + (i % 2) * .4, r = .035 + (i % 3) * .022, h = .2 + (i * 37 % 10) * .014, x = Math.cos(a) * r, z = Math.sin(a) * r, b = .017, lx = Math.cos(a) * .07, lz = Math.sin(a) * .07, px = -Math.sin(a) * b, pz = Math.cos(a) * b; p.push(x + px, -.03, z + pz, x - px, -.03, z - pz, x + lx, h, z + lz); for (let j = 0; j < 3; j++) { n.push(0, 1, 0); const k = j === 2 ? 1.18 : .72; c.push(k, k, k); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; })(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 2600, false, true),
    blume: new Many(merge([[cyl(.006, .008, .2, 3), '#5f8a3c', 0, .08, 0], ...[0, 1, 2, 3, 4].map(i => [ico(.027), '#ffffff', Math.cos(i * 1.257) * .034, .19, Math.sin(i * 1.257) * .034])]), farbig(), 260, false, true), dotter: new Many(merge([[ico(.022), '#ffc93c', 0, .203, 0]]), vc, 260, false),
    kiesel: new Many(merge([[ico(.05).scale(1.2, .6, 1), '#fff', 0, .008, 0]]), farbig(), 420, false, true), muschel: new Many(merge([[new T.SphereGeometry(.05, 7, 3, 0, 6.3, 0, 1.4).scale(1, .55, .8), '#fff', 0, 0, 0], [box(.03, .02, .03), '#f0e0d4', 0, .004, -.04]]), farbig(), 120, false, true)
  };
  const alle = Object.values(M), glimm = new Glow(.17, 70), rauch = new Glow(1.35, 150), licht = new T.PointLight(C('#ffdcae'), 0, 8, 1.5), GRAU = C('#d9d6cf'), MINT = C('#b9ffe0'), WEISS = C('#ffffff'), SCHNEE = C('#e3edf2'), ROT = C('#d77d68'), KRAGEN = ['#f1ead8', '#d9b25a', '#a81c2c', '#6fa09a', '#8d7fb0'].map(C), STROH = C('#dcb968'), FILZ = C('#5b6a4a'), BLAU = C('#48637a'), SCHURZ = C('#efe6d2'), BLUEMEN = ['#ffffff', '#f7d95b', '#e88aa6', '#9b8ae0', '#e0574a', '#8ec7f0'].map(C), KIES = ['#a79f92', '#8e8a83', '#c9bda8', '#77736e'].map(C), MUSCH = ['#f8e7dc', '#f1c9bb', '#e8dfd2'].map(C), tmp = new T.Color();
  alle.forEach(m => { m.m.visible = false; }); rauch.m.material.blending = T.NormalBlending; rauch.m.material.opacity = .4; rauch.m.material.fog = true;
  // Was wer in der Hand hält. Erste Zeile Strandleute, zweite Schummerlinge, nach Beruf
  const ZEUG = [['angel', 'angel', 'hacke', 'hacke', 'stab', 'korb', 'hacke', 'hammer', 'stab', 'korb', 'korb', 'angel', 'korb', 'hammer', 'stab', 'buch'], ['kerze', 'kerze', 'pilzkorb', 'pilzkorb', 'stab', 'pilzkorb', 'stab', 'buch', '', 'buch', 'buch', 'buch', 'hammer', 'stab', 'buch', '']];
  function person(p, f, t) {
    const { x, y, z, a, s, k, alter, geht, singt, cl, haut, laune, redet, weit } = f, c = Math.cos(a), d = Math.sin(a), h = Sim.hash(p.id, 7, 1), h2 = Sim.hash(p.id, 8, 2), kopf = y + .97 * s;
    const setz = (m, lx, ly, lz, sc = 1, sy = sc, col = null, rx = 0, rz = 0) => m.put(x + (c * lx + d * lz) * s, ly, z + (c * lz - d * lx) * s, a, s * sc, s * sy, col, rx, rz);
    // Beine und Arme. geht: Phase des Schritts
    const g = geht === null ? 0 : Math.sin(geht * .5), r = f.bob || 0; for (const e of [-1, 1]) setz(M.fuss, e * .1, y - .005 * s + Math.max(0, g * e) * .05 * s, g * e * .13);
    if (weit > 15) return; const zeug = alter < 14 ? '' : f.zeug ?? (ZEUG[k][p.j] || ''), trag = !!zeug && !f.licht, rede = redet > .05 ? Math.sin(t * 4.3 + p.id) * .4 : 0, jubel = singt ? Math.sin(t * 2.1 + p.id) * .25 : 0;
    for (const e of [-1, 1]) { const rx = e > 0 && (trag || f.licht) ? -.72 : singt ? -.9 + jubel * e : redet > .05 ? -.62 + rede * e : -g * e * .75, rz = e * (singt ? .5 : .2) + r, ox = e * .165; setz(M.arm, ox, y + .74 * s, 0, 1, 1, cl, rx, rz); setz(M.hand, ox, y + .74 * s, 0, 1, 1, haut, rx, rz); }
    if (trag) setz(M[zeug], .27, y, .2);
    if (!k) { setz(M.kragen, 0, y + .775 * s, 0, 1, 1, KRAGEN[Math.floor(h2 * 5)], r); if (alter > 14 && (p.s === 'f' ? h2 > .35 : [5, 7, 12, 13].includes(p.j))) setz(M.schuerze, 0, y + .36 * s, 0, 1, 1, p.j === 7 ? BLAU : SCHURZ, r); } else setz(M.kapuze, 0, y + 1.0 * s, 0, 1, 1, f.kapuze);
    if (weit > 11) return;
    // Gesicht
    const zu = Math.sin(t * .9 + p.id * 2.7) > .985 || singt && Math.sin(t * .7 + p.id) > .3, wut = laune === 'wütend' || !laune && p.tr[0] === 'jaehzornig', bang = laune === 'traurig' || laune === 'ängstlich' || !laune && p.tr[0] === 'feige', heiter = laune === 'froh' || !laune && ['lustig', 'guetig', 'vertraeumt', 'treu'].includes(p.tr[0]), bart = p.s === 'm' && alter > 24 && h < (k ? .3 : .5), kind = alter < 14 ? .01 : 0;
    setz(k ? M.auge1 : M.auge0, 0, kopf + (.03 - kind) * s, .212, 1, zu ? .12 : laune === 'staunend' ? 1.3 : 1); tmp.copy(f.haar); if (k) tmp.lerp(C('#4b4964'), .6);
    setz(wut ? M.brau1 : bang ? M.brau2 : M.brau0, 0, kopf + (laune === 'staunend' ? .125 : .1) * s, .214, 1, 1, tmp); setz(M.nase, 0, kopf - .02 * s, .243, k ? .8 : 1, k ? .8 : 1, tmp.copy(haut).multiplyScalar(.93));
    if (heiter || kind || h2 > .7) setz(M.wange, 0, kopf - .045 * s, .197, 1, 1, tmp.copy(haut).lerp(ROT, k ? .16 : .3));
    const vor = bart ? .247 : .216, offen = Math.max(redet, singt ? .35 + Math.abs(Math.sin(t * 3.1 + p.id * .3)) * .5 : 0); if (offen > .06) setz(M.mund, 0, kopf - .098 * s, vor, .8 + offen * .12, .6 + offen * 2.4); else setz(heiter ? M.froh : wut || bang ? M.truebe : M.mund, 0, kopf - .098 * s, vor, heiter || wut || bang ? 1 : .8, heiter || wut || bang ? 1 : .32);
    // Haare
    if (bart) { setz(M.bart, 0, kopf, 0, 1, 1, f.haar); setz(M.schnauz, 0, kopf - .062 * s, .24, 1, 1, f.haar); }
    if (!k) { if (p.s === 'f') setz(alter < 15 || h > .72 ? M.zopf : h > .36 || alter > 58 ? M.dutt : M.lang, 0, kopf + .03 * s, 0, 1, 1, f.haar); if (!f.king && alter > 15 && h2 < .34 && !(p.a > 1)) setz(M.hut, 0, y + 1.17 * s, -.035, 1, 1, h2 < .17 ? STROH : FILZ, -.16); }
  }

  // --- Boden rund um die Füße. Nur neu gesetzt, wenn man ein Stück gegangen ist ---
  let ox = 1e9, oz = 1e9, stand = -1; const R = 13;
  function boden({ x, z, H, zeit, frei, seed }) {
    if (Math.hypot(x - ox, z - oz) < .4 && stand === zeit.neu) return; ox = x; oz = z; stand = zeit.neu; for (const k of ['halm', 'blume', 'dotter', 'kiesel', 'muschel']) M[k].start(); const gras = tmp.clone(), g = new T.Color();
    for (let i = Math.floor((x - R) * 2); i <= (x + R) * 2; i++) for (let j = Math.floor((z - R) * 2); j <= (z + R) * 2; j++) {
      const u = Sim.hash(i, j, seed + 71), v = Sim.hash(i, j, seed + 72), px = (i + u) / 2, pz = (j + v) / 2, d = Math.hypot(px - x, pz - z); if (d > R) continue; const e = Math.min(1, (R - d) / 4), y = H(px, pz), q = Sim.hash(i, j, seed + 73); if (y < -.12) continue;
      if (y < .5) { if (q < .11) M.kiesel.put(px, y, pz, u * 6, (.4 + v) * e, (.4 + v) * e, KIES[Math.floor(u * 4)]); else if (q < .135 && y > .02) M.muschel.put(px, y + .012, pz, v * 6, (.6 + u * .5) * e, (.6 + u * .5) * e, MUSCH[Math.floor(v * 3)]); continue; }
      const sl = Math.hypot(H(px + .5, pz) - H(px - .5, pz), H(px, pz + .5) - H(px, pz - .5)), fels = Math.max(0, (sl - .62) * 3 + (y - 6) * .25); if (fels > .45 || y > 8) { if (q < .2) M.kiesel.put(px, y, pz, u * 6, (.6 + v * 1.4) * e, (.6 + v * 1.4) * e, KIES[Math.floor(u * 4)]); continue; }
      if (q > (d < 7 ? .74 : .5) || !frei(px, pz)) continue; const w = Sim.fleck ? Sim.fleck(px * .22, pz * .22, seed + 74) : .5, gr = (.3 + v * .3 + w * .34) * e * Math.min(1, .25 + d * .6); if (w < .28 && q > .2) continue;
      M.halm.put(px, y, pz, u * 6, gr, gr * (.8 + w * .5) * (1 - zeit.win * .45), g.copy(zeit.gras).multiplyScalar(.86 + u * .3).lerp(SCHNEE, Math.min(.85, zeit.win * (.35 + v * .6))));
      if (q < .1 * zeit.blueht && w > .42) { const b = BLUEMEN[Math.floor(Sim.hash(Math.floor(px / 3), Math.floor(pz / 3), seed + 75) * 6)], n = (.55 + v * .45) * e; M.blume.put(px + .1, y, pz - .06, v * 6, n, n, b); M.dotter.put(px + .1, y, pz - .06, v * 6, n, n); }
    }
    for (const k of ['halm', 'blume', 'dotter', 'kiesel', 'muschel']) M[k].end();
  }
  // --- Das eigene Boot: Bank, Ruder, eine Laterne am Bug ---
  const kahn = new T.Group(); { const m = new T.Mesh(merge([[box(.62, .05, 1.7), '#7a4a30', 0, .03, 0], ...[-1, 1].flatMap(s => [[box(.05, .3, 1.75), '#8a5638', s * .36, .16, 0, 0, 0, s * -.24], [box(.07, .035, 1.8), '#a9744c', s * .4, .32, 0, 0, 0, s * -.24], [box(.045, .28, .62), '#8a5638', s * .2, .18, -1.06, 0, s * .72, s * -.12], [box(.065, .035, .64), '#a9744c', s * .22, .335, -1.08, 0, s * .72, 0]]), [box(.72, .3, .05), '#8a5638', 0, .17, .87], [box(.7, .05, .24), '#a9744c', 0, .24, .34], [box(.62, .05, .2), '#a9744c', 0, .24, -.5], [cyl(.02, .024, .3, 5), '#5e3a28', 0, .42, -1.22, .12, 0, 0]]), vc), l = new T.Mesh(merge([[box(.13, .17, .13), '#ffd98a', 0, 0, 0], [cone(.12, .1, 4), '#4a3a2c', 0, .13, 0, 0, .785, 0]]), new T.MeshBasicMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; l.position.set(0, .53, -1.25); kahn.add(m, l); kahn.visible = false; kahn.rotation.order = 'YXZ'; scene.add(kahn); }
  const FEST = new Set([M.halm, M.blume, M.dotter, M.kiesel, M.muschel]);
  const wurm = Array.from({ length: 34 }, (_, i) => ({ a: i * 2.4, r: 2 + (i * 7 % 10), h: .3 + (i * 3 % 7) * .16 }));
  return {
    zeig(an) { alle.forEach(m => { m.m.visible = an; }); kahn.visible = an; if (an) scene.add(licht); else { scene.remove(licht); glimm.i = rauch.i = 0; glimm.end(); rauch.end(); } ox = 1e9; }, person, kahn,
    start() { for (const m of alle) if (!FEST.has(m)) m.start(); },
    end(w, dt, t, u) {
      if (u.lit > .35 && u.storm < 1) wurm.forEach((q, i) => { const a = q.a + (u.calm ? 0 : t * (.05 + i % 5 * .013) * (i % 2 ? 1 : -1)), bx = Math.floor(u.x / 6) * 6 + Math.cos(a) * q.r, bz = Math.floor(u.z / 6) * 6 + Math.sin(a) * q.r, y = u.H(bx, bz); if (y > .4) glimm.put(bx, y + q.h + (u.calm ? 0 : Math.sin(t * .8 + i) * .14), bz, MINT, u.lit * Math.max(0, .25 + .75 * Math.sin(t * 1.3 + i * 1.9))); }); glimm.end();
      if (u.storm < 1) { let n = 0; for (const q of u.tueren) { if (q.lk || n > 24 || Sim.hash(q.q.x * 10 | 0, q.q.z * 10 | 0, 6) > .6 || Math.hypot(q.q.x - u.x, q.q.z - u.z) > 26) continue; n++; const c = Math.cos(q.a), d = Math.sin(q.a), [sx, sy, sz] = q.s || [-.45, 2.16, -.5], cx = q.q.x + (sx * c + sz * d) * q.k, cz = q.q.z + (-sx * d + sz * c) * q.k, cy = u.H(q.q.x, q.q.z) + sy * q.k; for (let i = 0; i < 6; i++) { const e = ((u.calm ? 0 : t * .11) + i / 6 + q.q.x) % 1; rauch.put(cx + e * e * .9 + Math.sin(e * 7 + i) * .05, cy + e * 1.9, cz + e * .3, tmp.copy(GRAU).multiplyScalar(1 - u.lit * .72).lerp(u.himmel, e * e * .9)); } } } rauch.end(); licht.position.set(u.x, u.y + .3, u.z); licht.intensity = (.42 + u.lit * .75) * u.auf;
      for (const m of alle) if (!FEST.has(m)) m.end(); boden(u);
    }
  };
};
