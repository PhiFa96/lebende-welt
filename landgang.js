// Landgang: Wer sonst von oben zusieht, steigt ins Boot, läuft selbst über die Insel, hört die Lieder näher kommen und redet mit den Leuten.
// Die Zeit steht derweil still, nur Sonne und Mond gehen langsam weiter.
const createLandgang = ({ el, snd, view, calm, face, merke, ende }) => {
  const $ = id => document.getElementById(id), S = Sim, BODY = document.body, AUGE = .68, GEHEN = 2.5, LAUFEN = 4.4;
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u), dreh = d => { d %= 6.2832; return d > Math.PI ? d - 6.2832 : d < -Math.PI ? d + 6.2832 : d; }, zu1 = (dt, k) => 1 - Math.exp(-dt * k), gross = s => s[0].toUpperCase() + s.slice(1);
  let L = null; const feld = $('lf'), taste = new Set(), finger = new Map(), grob = matchMedia('(pointer: coarse)').matches;
  const rede = createRede({ el, snd, calm, face, merke: (...a) => merke(...a), zu: () => { if (L) { L.f.rede = 0; L.f.mund = 0; L.f.laune = ''; L.ruhe = 1.2; feld.focus({ preventScroll: true }); } } });

  // ---------- Hinunter und wieder hinauf ----------
  // Ein Stück Strand mit freiem Blick aufs Dorf. a zeigt vom Dorf zum Meer
  function anleger(v) {
    const b = view.spots[v.id] ? view.spots[v.id].beach : S.beach(L.w, v.x, v.z); let best = null;
    for (let i = -14; i <= 14; i++) {
      const a = b.a + i * .11, c = Math.cos(a), s = Math.sin(a); let r = Math.max(1, b.r - 3), h = 1; while (r < 52 && (h = view.boden(v.x + c * r, v.z + s * r)) > .2) r += .25; if (r >= 52) continue;
      const x = v.x + c * r, z = v.z + s * r; if (view.stoss(x, z, .5)) continue; let eng = 0, frei = 0; for (let q = .8; q < Math.min(r, 16); q += .4) { const e = view.stoss(x - c * q, z - s * q, .35); if (e) eng += q < 5 ? 3 : 1; else if (!eng) frei = q; }
      let nass = 0; for (let q = 1; q < 10; q += .8) if (view.boden(x + c * q, z + s * q) > -.12 || view.stoss(x + c * q, z + s * q, .7)) nass += 1; for (const o of view.spots[v.id] ? view.spots[v.id].boats : []) { const q = (o.x - x) * c + (o.z - z) * s; if (q > -1 && Math.hypot(o.x - x - c * q, o.z - z - s * q) < 1.5) nass += 2; }
      const wert = eng * .8 + nass * 1.6 + Math.abs(i) * .16 + Math.max(0, r - 14) * .12 + (r < 7 ? (7 - r) * .9 : 0) - Math.min(6, frei) * .25; if (!best || wert < best.wert) best = { x, z, a, wert };
    }
    return best || { x: b.x, z: b.z, a: b.a };
  }
  const blickAuf = (x, z, tx, tz) => Math.atan2(x - tx, z - tz);
  function auf(w, v, pid = 0, o = {}) { // o.boot: Man kommt übers Meer und sitzt schon im Boot
    if (L || !view || !v) return; const p = pid && w.p[pid]; if (p) v = S.vill(w, p.v) || v; const f = { x: 0, y: 30, z: 0, h: 0, yaw: 0, pitch: 0, wank: 0, rede: 0, mund: 0, laune: '', auf: 0, vx: 0, vz: 0, geh: 0 }, von = view.lage; Object.assign(f, von);
    L = { w, v, f, von, ph: 'flug', t: 0, u: 0, neu: !w.gast && !o.kennt, ort: 0, da: null, dinge: null, gelesen: {}, bub: 2, rt: 0, st: 0, lt: 0, wart: 0, ruhe: 0, schwung: 0 }; BODY.classList.add('land'); $('land').hidden = false; view.select(0); view.geh(f); view.frame(w, 0, 0, .5);
    const a = L.steg = anleger(v), c = Math.cos(a.a), s = Math.sin(a.a); L.kahn = { x: a.x + c * 1.15, z: a.z + s * 1.15, a: blickAuf(a.x + c * 2, a.z + s * 2, a.x, a.z), y: 0 }; L.meer = { x: a.x + c * 15, z: a.z + s * 15 }; L.tags = [...w.v.map(v => ({ v, x: v.x, z: v.z, y: view.boden(v.x, v.z) + 3.1, n: v.n, k: v.k })), { x: L.kahn.x, z: L.kahn.z, y: 1.5, n: 'Dein Boot', boot: 1 }]; $('lo').replaceChildren(...L.tags.map(t => { t.e = el('span', { class: t.boot ? 'boot' : t.k ? 'k1' : '' }, el('b', {}, t.n), el('small')); return t.e; }));
    if (p) { L.ph = 'direkt'; L.pid = p.id; const q = vor(p); L.zielort = { x: q.x, z: q.z, yaw: q.yaw, pitch: -.03 }; stelle(); }
    else { L.zielort = { x: L.meer.x, z: L.meer.z, yaw: L.kahn.a, pitch: -.02, boot: 1 }; setzKahn(0); }
    $('ls').hidden = true; $('la').hidden = true; $('lx').hidden = true; $('lb').hidden = true; $('ll').hidden = true; $('lt').classList.remove('da'); $('lk').hidden = !grob; finger.clear(); taste.clear(); feld.focus({ preventScroll: true }); if (calm) { L.t = 9; }
    if (o.boot && !p) { L.ph = 'boot'; L.gier = 0; Object.assign(f, { x: L.sitz.x, y: L.sitz.y, z: L.sitz.z, yaw: L.kahn.a, pitch: -.02, auf: 1 }); $('ls').hidden = false; const l = L; if (o.text) setTimeout(() => L === l && l.ph === 'boot' && lies(o.text, o.kopf, 9000), 1100); }
  }
  // Wo steht man vor jemandem? Wer schläft, wird herausgeklopft
  function vor(p) {
    let q = view.folk.get(p.id); if (!q || !q.on) { q = anDieTuer(p); L.klopf = 1; } const fx = q ? q.x : L.v.x, fz = q ? q.z : L.v.z; let best = null;
    for (let i = 0; i < 16; i++) { const a = (q ? q.a : 0) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .39, x = fx + Math.sin(a) * 1.5, z = fz + Math.cos(a) * 1.5; if (view.stoss(x, z, .22) || view.boden(x, z) < 0 || Math.abs(view.boden(x, z) - view.boden(fx, fz)) > 1) continue; best = { x, z }; break; } best = best || { x: fx + 1.2, z: fz + .6 }; return { ...best, yaw: blickAuf(best.x, best.z, fx, fz) };
  }
  function anDieTuer(p) { const h = view.heim(S.vill(L.w, p.v), p), t = view.tueren.find(t => t.q.x === h.x && t.q.z === h.z); if (!t) return null; const c = Math.sin(t.a), s = Math.cos(t.a); return view.weck(p.id, t.x + c * .32, t.z + s * .32, t.a); }
  function stelle() { const o = L.kahn; view.kahn.position.set(o.x, .02, o.z); view.kahn.rotation.set(.07, o.a, .05); L.gelandet = 1; }
  function setzKahn(u) { const m = L.meer, k = L.kahn, e = u < 1 ? u * (2 - u) : 1, x = m.x + (k.x - m.x) * e, z = m.z + (k.z - m.z) * e, wieg = calm ? 0 : (1 - .7 * e); view.kahn.position.set(x, .03 + Math.sin(L.u * 1.7) * .035 * wieg, z); view.kahn.rotation.set(Math.sin(L.u * 1.3) * .03 * wieg, k.a, Math.sin(L.u * .9) * .05 * wieg); L.sitz = { x: x + Math.sin(k.a) * .42, z: z + Math.cos(k.a) * .42, y: view.kahn.position.y + .74, wank: Math.sin(L.u * .9) * .022 * wieg }; }
  function zu(sofort, karte) {
    if (!L || L.ph === 'heim') return; if (rede.an) rede.zu(); const { f, v } = L; lies(null); $('lt').classList.remove('da'); L.ph = 'heim'; L.t = 0; L.karte = !!karte; L.von = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch }; const da = ort() || v; view.stell(da.x, da.z, f.yaw, .62, 36); snd.himmel(); if (sofort || calm) schluss();
  }
  function schluss() { const l = L; L = null; view.geh(null); BODY.classList.remove('land'); $('land').hidden = true; view.sing(0); ende(l.w, l); }
  const ort = () => { const f = L.f; let b = null, d = 1e9; for (const v of L.w.v) { const e = Math.hypot(v.x - f.x, v.z - f.z); if (e < d) { d = e; b = v; } } return b; };

  // ---------- Jedes Bild ----------
  function frame(dt) {
    const l = L; if (!l) return; const { f, w } = l; l.t += dt; l.u += dt;
    f.platz = l.ph === 'land' ? Math.max(1.05, (f.platz || 1.05) - dt * .35) : l.ph === 'boot' || l.ph === 'aus' ? 3 : 1.05;
    if (l.ph === 'flug' || l.ph === 'direkt' || l.ph === 'heim') {
      const heim = l.ph === 'heim', D = heim ? 1.7 : l.ph === 'direkt' ? 2.6 : 2.4, u = Math.min(1, l.t / D), e = weich(u), a = l.von, b = heim ? view.lage : l.zielort; let y = heim ? b.y : view.boden(b.x, b.z) + AUGE; if (b.boot) { setzKahn(0); y = l.sitz.y; } const bx = b.boot ? l.sitz.x : b.x, bz = b.boot ? l.sitz.z : b.z;
      f.x = a.x + (bx - a.x) * e; f.z = a.z + (bz - a.z) * e; f.y = Math.max(a.y + (y - a.y) * (heim ? e : 1 - (1 - e) ** 1.35), view.boden(f.x, f.z) + .5); f.yaw = a.yaw + dreh(b.yaw - a.yaw) * e; f.pitch = a.pitch + (b.pitch - a.pitch) * e; f.auf = heim ? 1 - e : e;
      if (u >= 1) { if (heim) return schluss(); f.auf = 1; f.yaw = dreh(f.yaw); if (l.ph === 'direkt') { l.ph = 'land'; f.h = view.boden(f.x, f.z); l.vh = f.h; l.ort = l.v.id; const p = w.p[l.pid]; if (p) sprich(p, l.klopf); } else { l.ph = 'boot'; l.t = 0; l.gier = 0; $('ls').hidden = false; if (calm) { l.t = 99; } } }
    } else if (l.ph === 'boot') {
      const D = 7.5, u = Math.min(1, l.t / D); setzKahn(u); Object.assign(f, { x: l.sitz.x, y: l.sitz.y, z: l.sitz.z, wank: l.sitz.wank }); if (l.t > l.wart) { l.wart = l.t + 1.5 + Math.random(); snd.ruder(.5 + .5 * (1 - u)); if (Math.random() < .5) snd.knarr(); }
      if (u >= 1) { stelle(); snd.schritt('sand', 1); l.ph = 'aus'; l.t = 0; l.von = { x: f.x, y: f.y, z: f.z }; $('ls').hidden = true; f.wank = 0; }
    } else if (l.ph === 'aus') { // über den Bug an den Strand
      const u = Math.min(1, l.t / (calm ? .01 : 1.1)), e = weich(u), b = l.steg, c = Math.cos(b.a), s = Math.sin(b.a), x = b.x - c * .55, z = b.z - s * .55, y = view.boden(x, z) + AUGE; f.x = l.von.x + (x - l.von.x) * e; f.z = l.von.z + (z - l.von.z) * e; f.y = l.von.y + (y - l.von.y) * e + Math.sin(u * Math.PI) * .16;
      if (u >= 1) { l.ph = 'land'; f.h = l.vh = y - AUGE; snd.schritt('sand', 1); betritt(l.v, true); if (l.neu) { l.neu = false; setTimeout(() => L === l && lies(grob ? 'Links läufst du, rechts schaust du dich um. Tippe jemanden an, um zu reden.' : 'Laufen mit W A S D oder den Pfeiltasten, umsehen durch Ziehen mit der Maus. Klicke jemanden an, um zu reden.', '', 11000), calm ? 200 : 3600); } else if (view.voice[l.v.k ? 1 : 0] < .3) setTimeout(() => L === l && lies(schlaf(l.v), '', 9000), 3600); }
    } else lauf(dt);
    if (!L) return; view.frame(w, dt, 0, .5); oben(dt); klang(dt);
  }
  const schlaf = v => v.k ? `In ${v.n} schläft man am Tag. Klopf an, wenn du dich traust, oder lass es mit dem Mond oben rechts Nacht werden.` : `In ${v.n} schläft gerade alles. Klopf an, wenn du dich traust, oder lass es mit der Sonne oben rechts Tag werden.`;

  function setz(x, z) { // ein Schritt: ausweichen, nicht ertrinken, nicht klettern
    const f = L.f; let q = view.stoss(x, z, .2); if (q) { x = q.x; z = q.z; q = view.stoss(x, z, .2); if (q && Math.hypot(q.x - x, q.z - z) > .03) return false; }
    const h = view.boden(x, z), d = Math.hypot(x - f.x, z - f.z); if (h < -.3) { L.tief = 1; return false; } if (d > .0005 && (h - f.h) / d > 2.1 && h - f.h > .03) return false; f.x = x; f.z = z; f.h = h; return true;
  }
  function lauf(dt) {
    const l = L, f = l.f; let ix = 0, iy = 0, v = 0, eigen = false; l.ruhe -= dt;
    if (!rede.an) {
      const t = c => taste.has(c), seite = (t('KeyD') ? 1 : 0) - (t('KeyA') ? 1 : 0), vor = (t('KeyW') || t('ArrowUp') ? 1 : 0) - (t('KeyS') || t('ArrowDown') ? 1 : 0), um = (t('ArrowLeft') ? 1 : 0) - (t('ArrowRight') ? 1 : 0); f.yaw += um * dt * 2;
      if (seite || vor) { const n = Math.hypot(seite, vor); ix = seite / n; iy = vor / n; v = t('ShiftLeft') || t('ShiftRight') ? LAUFEN : GEHEN; eigen = true; } const s = [...finger.values()].find(q => q.stab); if (s) { const n = Math.hypot(s.dx, s.dy); if (n > .12) { ix = s.dx / n; iy = -s.dy / n; v = Math.min(1, n) * (n > .93 ? 3.6 : 2.9); eigen = true; } }
      if (eigen) l.ziel = null; else if (l.ziel) [ix, iy, v] = folge(dt);
    } else blicke(dt);
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw); let wx = (c * ix - s * iy) * v, wz = (-s * ix - c * iy) * v; if (v) { const n = Math.hypot(wx, wz) || 1, g = (view.boden(f.x + wx / n * .4, f.z + wz / n * .4) - f.h) / .4, k = (g > 0 ? 1 / (1 + 1.3 * g) : 1) * (f.h < -.02 ? .6 : 1); wx *= k; wz *= k; }
    const e = zu1(dt, 10); f.vx += (wx - f.vx) * e; f.vz += (wz - f.vz) * e; const x0 = f.x, z0 = f.z; l.tief = 0;
    if (Math.hypot(f.vx, f.vz) > .02) setz(f.x + f.vx * dt, f.z + f.vz * dt) || setz(f.x + f.vx * dt, f.z) || setz(f.x, f.z + f.vz * dt);
    if (l.tief && eigen && !(l.meerT > l.u)) { l.meerT = l.u + 20; lies('Weiter draußen wird das Meer persönlich.', '', 4200); }
    for (const [id, q] of view.folk) if (q.on && id !== f.rede) { const dx = f.x - q.x, dz = f.z - q.z, d = Math.hypot(dx, dz); if (d < .6 && d > .001) setz(q.x + dx / d * .6, q.z + dz / d * .6); }
    const weg = Math.hypot(f.x - x0, f.z - z0), sp = weg / Math.max(dt, .001), n0 = Math.floor(f.geh); if (l.ziel) { l.steck = sp < v * .22 ? (l.steck || 0) + dt : 0; if (l.steck > .9) { l.ziel = null; l.steck = 0; } }
    f.geh += weg / (sp > 3.2 ? .86 : .68); if (Math.floor(f.geh) !== n0 && sp > .3) snd.schritt(grund(), Math.min(1, .45 + sp * .16)); l.vh = l.vh === undefined ? f.h : l.vh + (f.h - l.vh) * zu1(dt, 14); l.schwung += ((sp > .4 ? 1 : 0) - l.schwung) * zu1(dt, 8);
    const b = calm ? 0 : l.schwung; f.y = l.vh + AUGE + Math.abs(Math.sin(f.geh * Math.PI)) * .024 * b + (calm ? 0 : Math.sin(l.u * 1.1) * .003); f.wank = Math.sin(f.geh * Math.PI) * .0045 * b;
    // Wo bin ich?
    const o = ort(), d = o ? Math.hypot(o.x - f.x, o.z - f.z) : 99; if (o && d < 8.2 && l.ort !== o.id && !rede.an) betritt(o); if (d > 13) l.ort = 0;
  }
  const grund = () => { const { f, w } = L, h = f.h, m = w.t % 12, G = view.gate; if (h < .03) return 'wasser'; if (h < .46) return 'sand'; if (G && Math.hypot(G.fx - f.x, G.fz - f.z) < 3.2) return 'fels'; if (w.a === 3 || m === 0 || m === 1 || m === 11) return w.a === 6 ? 'sand' : 'schnee'; if (w.a === 6) return 'sand'; return h > 7 || S.slope(w.seed, f.x, f.z) > .9 ? 'fels' : 'gras'; };
  function folge(dt) { // von allein zu dem Punkt gehen, den man angetippt hat
    const l = L, f = l.f, z = l.ziel, q = z.p ? view.folk.get(z.p) : z; if (!q || z.p && !q.on) { l.ziel = null; return [0, 0, 0]; } const dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz), r = z.p ? 1.45 : z.r || .3;
    if (d < r) { l.ziel = null; if (z.p) sprich(l.w.p[z.p]); else if (z.f) z.f(); return [0, 0, 0]; } const a = blickAuf(f.x, f.z, q.x, q.z); if (![...finger.values()].some(q => !q.stab && q.weg > 8)) f.yaw += dreh(a - f.yaw) * zu1(dt, 4); const s = Math.sin(f.yaw), c = Math.cos(f.yaw); return [(dx * c - dz * s) / d, (-dx * s - dz * c) / d, Math.min(d > 9 ? 3.4 : GEHEN, 1 + d * 1.6)];
  }
  function blicke(dt) { // im Gespräch: Das Gesicht gehört in den freien Teil des Bildes
    const l = L, f = l.f, q = view.folk.get(f.rede); if (!q) return; const dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz), W = feld.clientWidth, H = feld.clientHeight, r = $('lr').getBoundingClientRect(), quer = r.width > W * .7, fov = view.kamera.fov * Math.PI / 360, th = Math.tan(fov), fx = quer ? 0 : (r.width + 16) / W, fy = quer ? r.height / H : 0, kopf = q.y + (quer ? .86 : .8) * q.s;
    const yaw = blickAuf(f.x, f.z, q.x, q.z) - Math.atan(fx * th * W / H), pitch = Math.atan2(kopf - f.y, d) - Math.atan(fy * th * (quer ? .92 : 1)); f.yaw += dreh(yaw - f.yaw) * zu1(dt, 5); f.pitch += (pitch - f.pitch) * zu1(dt, 5);
    const soll = quer ? 1.12 : 1.3; if (Math.abs(d - soll) > .06 && d > .2) { const u = klemm(d - soll, -1.3 * dt, 1.3 * dt); setz(f.x + dx / d * u, f.z + dz / d * u); }
  }

  // ---------- Was man tun kann ----------
  function sammle() { // alles, woran man nicht einfach vorbeiläuft
    const { w } = L, A = [], y = S.year, dazu = (x, z, r, t, f) => A.push({ x, z, r, t, f }), leg = (q, ty) => w.leg.filter(l => ty.includes(l.ty) && l.v === q.v).sort((a, b) => b.pow - a.pow)[0], sagt = l => l ? ` In der Gegend erzählt man: „${l.ver[l.ver.length - 1].x}“` : '';
    for (const v of w.v) {
      const s = view.spots[v.id]; if (!s) continue; const tot = w.dead.filter(d => d.v === v.id && !d.weg).slice(-28);
      if (s.gy) tot.forEach((d, i) => dazu(s.gy.x + (i % 7) * .62 - 1.9, s.gy.z + Math.floor(i / 7) * .8 - 1.2, 1.1, 'Grabstein lesen', () => lies(`${d.n} ${d.c}.${d.ep ? ` Genannt wurde ${S.pr(d).er} ${d.ep}.` : ''}`, `${S.full(d)}, ${y(d.b) > 0 ? 'Jahr ' + y(d.b) : w.a > 1 ? 'vor dem ersten Haus' : 'vor dem Schiffbruch'} bis ${y(d.d)}`)));
      dazu(v.x, v.z, v.k ? 2.5 : 2.1, v.mu ? 'Um das Lied bitten' : v.k ? 'In den Brunnen schauen' : 'Ans Feuer setzen', () => bitte(v));
      const c = S.cultOf(w, v); if (s.shrine) dazu(s.shrine.x, s.shrine.z, 2.1, 'Schrein ansehen', () => lies(c ? `„${c.say}“ So verkündet von ${c.by} im Jahr ${c.y}. In der Mitte schwebt etwas. Man wird gebeten, nicht zu fragen, woran es hängt.` : 'Hier wurde einmal etwas verehrt. Was es war, weiß niemand mehr. Es schwebt trotzdem weiter.', c ? c.n : 'Ein alter Schrein'));
    }
    for (const t of w.th) { const f = t.fl && S.flasche(w, t.fl); if (t.fl) dazu(t.x, t.z, 1.7, 'Flasche ansehen', () => { lies(f ? `Fünf Linien und viele Punkte. ${f.by} hat das Blatt im Jahr ${f.y} herausgezogen und vorgesungen. Es war von ${f.a}.` : 'Eine leere Flasche. Was darin war, singt niemand mehr.', f ? `„${f.n}“` : 'Flaschenpost'); if (f) merke('flasche', f); }); else dazu(t.x, t.z, 1.7, `${gross(S.obj(t, 'a', true))} ansehen`, () => { const l = w.leg.find(l => l.ty === 'objekt' && l.s.o && l.s.o.n === t.n); lies(`Lag im Jahr ${t.y} am Strand${S.vill(w, t.v) ? ' von ' + S.vill(w, t.v).n : ''}. Jemand hat einen Sockel darunter gebaut, vorsichtshalber.${sagt(l)}`, gross(S.obj(t, 'n', false))); }); }
    for (const m of w.mon) dazu(m.x, m.z, 2.4, [`Turm ansehen`, 'Tor ansehen', 'Stuhl ansehen'][m.k], () => lies([`${m.by} hat ihn im Jahr ${m.y} gebaut. Er steht schief, seit jemand gesagt hat, er stehe schief.`, `${m.by} hat es im Jahr ${m.y} gebaut. Es führt von hier nach dort. Man kann auch außen herum gehen.`, `${m.by} hat ihn im Jahr ${m.y} gebaut. Er ist für jemanden, der noch nicht gekommen ist. Du passt nicht hinein.`][m.k], ['Ein schiefer Turm', 'Ein Tor ohne Zaun', 'Ein sehr großer Stuhl'][m.k]));
    const V = S.volk(w.a), M = { m: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'][w.t % 12] }; if (V) (w.a === 2 ? [S.peak(w.seed)] : view.mal).forEach(q => dazu(q.x, q.z, w.a === 2 ? 9 : (view.stil.mal.r || 1) + 1.6, V.mal[1], () => lies(V.mal[2].replace('{m}', M.m), V.mal[0])));
    const G = view.gate; if (G && !V) dazu(G.fx + Math.cos(G.a) * 1.2, G.fz + Math.sin(G.a) * 1.2, 2.2, w.vk ? 'In den Berg schauen' : 'An die Tür klopfen', () => { if (!w.vk) { [0, 260, 620].forEach(t => setTimeout(() => snd.laut('klopf', 46, .7), t)); lies('Keine Klinke. Du klopfst. Lange passiert nichts. Dann klopft es von innen zurück, etwas leiser, wie zur Verbesserung.', 'Die Tür im Berg'); } else lies(view.lit > .5 ? 'Warme Luft, Laternenlicht, sehr viele Treppen. Von unten kommt ein Flüstern, das du fast verstehst.' : 'Die Tür ist zu. Dahinter atmen sehr viele Leute sehr gleichmäßig.', 'Die Tür im Berg'); });
    if (!V) dazu(w.wreck.x + Math.cos(w.wreck.a) * 2.4, w.wreck.z + Math.sin(w.wreck.a) * 2.4, 4.4, 'Wrack ansehen', () => lies(`Hier liegt die „${w.sf || 'Zuversicht'}“ seit ${y(w.t) - 1} Jahren. Alle Strandleute stammen von ihr ab. Am Bug steht: „Bitte Abstand halten.“`, 'Das Wrack'));
    if (w.vk && w.vk.mk && !w.vk.war) dazu(w.vk.mk.x, w.vk.mk.z, 3.4, 'Markt ansehen', () => lies(view.fair ? 'Hier tauscht man Honig gegen Kerzen, Heringe gegen Pilze und Gerüchte gegen Gerüchte. Beide Seiten halten sich für gerissen.' : `Die Stände sind leer. Gehandelt wird nur in der Dämmerung, wenn beide Völker gleich müde sind.`, 'Der Dämmerungsmarkt'));
    const P = S.peak(w.seed); if (w.a !== 2 && w.a !== 4) dazu(P.x, P.z, 2.6, 'Umsehen', () => lies('Von hier oben sieht alles klein aus und gut verstanden. Das Gefühl kennst du.', 'Der Gipfel'));
    dazu(L.kahn.x, L.kahn.z, 2, 'Ablegen', () => zu(false, true)); return A;
  }
  function bitte(v) { // Das ganze Dorf singt für einen
    const { w } = L, n = S.inV(w, v).length; if (!v.mu) return lies('Es knistert. Mehr ist nicht.', v.n); if (!snd.on) return merke('ton', v); snd.start({ id: v.id, mu: v.mu, ver: Song.cur(v.mu), pop: n, ort: 1, level: .72, seite: 0, bitte: 1 }); lies(view.voice[v.k ? 1 : 0] > .4 ? 'Erst will keiner anfangen. Dann fangen alle gleichzeitig an.' : 'Alle schlafen. Einer singt trotzdem, sehr leise, im Liegen.', `Das Lied von ${v.n}`, 5200);
  }
  function nahes() { // das Naheliegendste vor der Nase
    const l = L, f = l.f, s = Math.sin(f.yaw), c = Math.cos(f.yaw); let best = null, bw = 1e9; const pruef = (x, z, r, o, bonus = 0) => { const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz); if (d > r) return; const k = d < .3 ? 1 : (-dx * s - dz * c) / d; if (k < .5) return; const wert = d + (1 - k) * 2.4 - bonus; if (wert < bw) { bw = wert; best = o; } };
    for (const [id, q] of view.folk) if (q.on && l.w.p[id]) pruef(q.x, q.z, 2.5, { p: id, t: `Mit ${l.w.p[id].n} reden`, f: () => { l.ziel = { p: id }; } }, .7); if (!l.dinge) l.dinge = sammle(); for (const o of l.dinge) pruef(o.x, o.z, o.r, o);
    for (const t of view.tueren) pruef(t.x + Math.sin(t.a) * .2, t.z + Math.cos(t.a) * .2, 1.7, { tuer: t, t: 'Anklopfen', f: () => klopfe(t) }, .1); return best;
  }
  function klopfe(t) {
    const l = L, v = S.vill(l.w, t.v); [0, 230, 460].forEach(ms => setTimeout(() => L === l && snd.laut('klopf', 44, .8), ms)); const da = S.inV(l.w, v).filter(p => { const h = view.heim(v, p), q = view.folk.get(p.id); return h.x === t.q.x && h.z === t.q.z && S.age(l.w, p) > 4 && q && !q.on; }), p = da[Math.floor(Math.random() * da.length)];
    lies('Du klopfst.', '', 1500); setTimeout(() => { if (L !== l || rede.an) return; if (!p) return lies('Niemand zu Hause. Oder jemand, der gut darin ist.', '', 4000); anDieTuer(p); l.geweckt = p.id; setTimeout(() => L === l && !rede.an && sprich(p, 1), 700); }, 1300);
  }
  function sprich(p, geweckt = 0) {
    if (!L || rede.an || !p) return; const l = L, v = S.vill(l.w, p.v), k = p.k ? 1 : 0; l.ziel = null; lies(null); $('la').hidden = true; $('lb').hidden = true; $('lt').classList.remove('da'); l.f.rede = p.id; taste.clear(); finger.clear(); stab(null);
    l.geredet = (l.geredet || 0) + 1; rede.auf(l.w, p, { geweckt: !!geweckt, f: l.f, ort: v, tod: view.tod, dunkel: view.lit > .5, sturm: view.storming > .3 });
  }

  // ---------- Schrift über dem Bild ----------
  let liesT = 0; function lies(x, kopf = '', ms) { const e = $('lx'); clearTimeout(liesT); if (!x) { e.hidden = true; return; } e.replaceChildren(...[kopf && el('b', {}, kopf), el('span', {}, x)].filter(Boolean)); e.hidden = false; if (L) L.lesen = { x: L.f.x, z: L.f.z }; liesT = setTimeout(() => { e.hidden = true; }, ms || 3200 + x.length * 62); }
  let titelT = 0; function betritt(v, erst) {
    const l = L; l.ort = v.id; if (!erst && l.titel === v.id && l.u - l.titelU < 60) return; l.titel = v.id; l.titelU = l.u; const w = l.w, n = S.inV(w, v).length, r = S.ruler(w, v), q = v.cu.length ? v.cu[Math.floor(Math.random() * v.cu.length)].x : '', e = $('lt'); clearTimeout(titelT);
    e.replaceChildren(el('strong', {}, v.n), el('span', {}, `${n} Leute${r ? r.goat ? `, regiert von ${S.tier(w, v, 'd')} ${r.goat}` : `, ${r.t === 'Oberhaupt' ? 'es entscheidet' : 'es regiert ' + r.t} ${S.full(r.p)}` : ', und niemand entscheidet etwas'}.`), ...(q ? [el('em', {}, q)] : [])); void e.offsetWidth; e.classList.add('da'); titelT = setTimeout(() => e.classList.remove('da'), 5600);
  }
  function oben(dt) {
    const l = L; if (!l) return; const f = l.f, W = feld.clientWidth, H = feld.clientHeight, frei = l.ph === 'land' && !rede.an;
    // Schilder am Horizont
    const taken = []; for (const t of l.tags) { const d = Math.hypot(t.x - f.x, t.z - f.z); let ok = (l.ph === 'land' || l.ph === 'boot' && !t.boot) && !rede.an && d > (t.boot ? 7 : 12); if (ok) { const q = view.project(t.x, t.y + Math.max(0, d - 14) * .03, t.z), y = klemm(q.y, 74, H * .62); ok = q.ok && q.x > 40 && q.x < W - 70 && !taken.some(o => Math.abs(o[0] - q.x) < 112 && Math.abs(o[1] - y) < 44); if (ok) { taken.push([q.x, y]); t.e.style.transform = `translate(${q.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; const n = Math.round(d / .68 / 5) * 5; if (t.zahl !== n) { t.zahl = n; t.e.lastChild.textContent = n + ' Schritte'; } } } if (t.an !== ok) { t.an = ok; t.e.classList.toggle('an', ok); } }
    // Knopf für das Nächstliegende
    if ((l.st -= dt) < 0) { l.st = .12; const n = frei && l.ruhe < 0 && !l.ziel ? nahes() : null, b = $('la'); l.da = n; if (n) { if (b.dataset.t !== n.t) { b.dataset.t = n.t; b.firstChild.textContent = n.t; } b.hidden = false; } else b.hidden = true; if (l.lesen && Math.hypot(l.lesen.x - f.x, l.lesen.z - f.z) > 3.4 && !$('lx').hidden && l.ph === 'land') { l.lesen = null; $('lx').hidden = true; } }
    // Gedanken der Vorübergehenden
    const b = $('lb'); l.bub -= dt; if (!frei) { b.hidden = true; l.denkt = 0; } else { if (l.denkt && l.bub < 0) { l.denkt = 0; l.bub = 1.2 + Math.random() * 3; } if (!l.denkt && l.bub < 0) { l.bub = .6; const c = [...view.folk].filter(([id, q]) => q.on && l.w.p[id] && id !== l.letzt && Math.hypot(q.x - f.x, q.z - f.z) < 6.5).map(([id, q]) => [id, view.project(q.x, q.y + 1.3 * q.s, q.z)]).filter(([, q]) => q.ok && q.x > 90 && q.x < W - 90 && q.y > 130 && q.y < H * .7); if (c.length) { const id = c[Math.floor(Math.random() * c.length)][0]; l.denkt = l.letzt = id; b.textContent = S.thought(l.w, l.w.p[id]); l.bub = 2.4 + b.textContent.length * .05; } }
      const q = l.denkt && view.folk.get(l.denkt); if (q && q.on) { const o = view.project(q.x, q.y + 1.42 * q.s, q.z); if (o.ok && o.x > -40 && o.x < W + 40) { b.hidden = false; const x = klemm(o.x, 122, W - 122), y = klemm(o.y, 120, H - 120); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } else b.hidden = true; } else b.hidden = true; }
    rede.frame(dt);
  }

  // ---------- Hören ----------
  function klang(dt) {
    const l = L; if (!l) return; const { f, w } = l, s = Math.sin(f.yaw), c = Math.cos(f.yaw), q = snd.on ? snd.now() : null; view.sing(q && !q.soft && S.vill(w, q.id) ? q.id : 0, q ? q.ver.s * (q.ver.b === '6/8' ? 3 : 2) : 500); const an = $('ll'), z = q && !q.soft && l.ph === 'land' && !rede.an && (l.laut || 0) > .13 ? q.ver.t.split('|')[q.line] || '' : ''; if (an.dataset.t !== z) { an.dataset.t = z; an.textContent = z ? '♪ ' + z : ''; an.hidden = !z; }
    const lage = (x, z) => { const dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz) || .01; return { d, seite: klemm((dx * c - dz * s) / d * Math.min(1, d / 3.5), -1, 1) * .85, hinten: Math.max(0, (dx * s + dz * c) / d) }; };
    if ((l.lt -= dt) < 0) {
      l.lt = .1; const im = l.ph === 'land' || l.ph === 'boot' || l.ph === 'aus', leise = rede.an ? .3 : 1, list = w.v.filter(v => v.mu).map(v => { const o = lage(v.x, v.z); return { id: v.id, mu: v.mu, ver: Song.cur(v.mu), pop: S.inV(w, v).length, lv: im ? klemm(1.06 - o.d / 36, 0, 1) ** 2.1 * .6 * leise : 0, nah: klemm(1.06 - o.d / 36, 0, 1) ** 2.1, seite: o.seite, hinten: o.hinten, wach: view.voice[v.k ? 1 : 0] }; }); snd.umher(list); l.laut = q ? (list.find(v => v.id === q.id) || { lv: 0 }).lv : 0;
      let best = 1e9, bx = 0, bz = 0; for (let i = 0; i < 12; i++) { const a = i * .5236; for (let r = 1.5; r < 26; r += 2.5) if (view.boden(f.x + Math.cos(a) * r, f.z + Math.sin(a) * r) < 0) { if (r < best) best = r; bx += Math.cos(a) / r; bz += Math.sin(a) / r; break; } } const o = lage(f.x + bx * 9, f.z + bz * 9);
      snd.luft({ meer: best > 25 ? .02 : .34 * Math.min(1, 3.4 / (1.4 + best)), seite: best < 3 ? 0 : o.seite, wind: .012 + klemm(f.h / 9, 0, 1) * .075 + view.storming * .14, nacht: view.lit * .05 * (f.h > .5 ? 1 : .4), regen: view.storming * .22 });
    }
    let fl = 0, fs = 0; for (const v of w.v) if (!v.k && (!view.stil || view.stil.feuer)) { const o = lage(v.x, v.z), k = klemm(1 - o.d / 7.5, 0, 1) ** 1.6; if (k > fl) { fl = k; fs = o.seite; } } if (view.storming < .3) snd.feuer(dt, fl * .8, fs);
  }

  // ---------- Hände ----------
  const STAB = 58; function stab(q) { const e = $('lk'); e.classList.toggle('an', !!q); e.style.left = q ? q.ox + 'px' : ''; e.style.top = q ? q.oy + 'px' : ''; e.firstChild.style.transform = q ? `translate(${(q.dx * STAB).toFixed(1)}px,${(q.dy * STAB).toFixed(1)}px)` : ''; }
  feld.addEventListener('pointerdown', e => {
    if (!L || e.button > 0) return; try { feld.setPointerCapture(e.pointerId); } catch { } feld.focus({ preventScroll: true }); const r = feld.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, links = e.pointerType !== 'mouse' && x < r.width * .46 && y > r.height * .42 && ![...finger.values()].some(q => q.stab);
    finger.set(e.pointerId, { x, y, x0: x, y0: y, t: performance.now(), weg: 0, stab: false, kann: links && L.ph === 'land' && !rede.an, dx: 0, dy: 0, ox: x, oy: y });
  });
  feld.addEventListener('pointermove', e => {
    const q = finger.get(e.pointerId); if (!q || !L) return; const r = feld.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; q.weg += Math.abs(dx) + Math.abs(dy); if (q.weg < 7) return;
    if (q.kann) { q.stab = true; let a = (x - q.ox) / STAB, b = (y - q.oy) / STAB; const n = Math.hypot(a, b); if (n > 1) { q.ox += (a - a / n) * STAB * .5; q.oy += (b - b / n) * STAB * .5; a /= n; b /= n; } q.dx = a; q.dy = b; stab(q); return; }
    if (rede.an || L.ph === 'flug' || L.ph === 'direkt' || L.ph === 'heim') return; const k = e.pointerType === 'mouse' ? .0042 : .0062; L.f.yaw -= dx * k; L.f.pitch = klemm(L.f.pitch - dy * k * .8, -1.25, 1.1);
  });
  const los = e => {
    const q = finger.get(e.pointerId); if (!q) return; finger.delete(e.pointerId); if (q.stab) return stab(null); if (e.type !== 'pointerup' || !L || q.weg > 9 || performance.now() - q.t > 450) return; if (L.ph !== 'land' || rede.an) return;
    let id = 0, bd = 1e9; for (const [i, f] of view.folk) { if (!f.on || !L.w.p[i]) continue; const d = Math.hypot(f.x - L.f.x, f.z - L.f.z); if (d > 24) continue; const o = view.project(f.x, f.y + .62 * f.s, f.z), u = view.project(f.x, f.y, f.z), h = Math.max(26, Math.abs(u.y - o.y) * 1.5), k = Math.hypot((o.x - q.x) * 1.4, o.y - q.y); if (o.ok && k < h && d < bd) { bd = d; id = i; } }
    if (id) { L.ziel = { p: id }; if (view.folk.get(id)) view.folk.get(id).gc = -1; return; } const p = view.wohin(q.x, q.y); if (p && p.d < 34) { const n = (L.dinge || []).filter(o => Math.hypot(o.x - p.x, o.z - p.z) < .7 && o.r < 3).sort((a, b) => a.r - b.r)[0]; L.ziel = n ? { x: n.x, z: n.z, r: Math.max(.7, n.r * .8), f: n.f } : { x: p.x, z: p.z }; ringe(q); }
  };
  feld.addEventListener('pointerup', los); feld.addEventListener('pointercancel', los); feld.addEventListener('contextmenu', e => e.preventDefault());
  const ringe = q => { const e = el('i', { class: 'lz' }); e.style.left = q.x + 'px'; e.style.top = q.y + 'px'; $('land').append(e); setTimeout(() => e.remove(), 620); };
  const tippt = e => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox';
  addEventListener('keydown', e => {
    if (!L || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; if (e.code === 'Escape') { if (rede.an) rede.zu(); else if (!$('lx').hidden) lies(null); return; } if (tippt(e) || rede.an) return;
    if (/^(Arrow(Up|Down|Left|Right)|Key[WASD]|Shift(Left|Right))$/.test(e.code)) { taste.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } else if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && !(e.target.closest && e.target.closest('button')) && L.ph === 'land' && L.da && !e.repeat) { e.preventDefault(); L.da.f(); }
  });
  addEventListener('keyup', e => taste.delete(e.code)); addEventListener('blur', () => taste.clear());
  $('la').addEventListener('click', () => { if (L && L.da) { L.da.f(); feld.focus({ preventScroll: true }); } }); $('lzu').addEventListener('click', () => zu()); $('ls').addEventListener('click', () => { if (L && L.ph === 'boot') { L.t = 99; $('ls').hidden = true; } });

  return { auf, zu, frame, rede, lies, bitte, get an() { return !!L; }, get L() { return L; } };
};
