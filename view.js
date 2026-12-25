// 3D-Ansicht der Insel (three.js). Liest die Welt, verändert sie nie.
function createView(canvas, calm) {
  const T = THREE, C = h => new T.Color(h).convertSRGBToLinear();
  const R = new T.WebGLRenderer({ canvas, antialias: true });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 1, 600);
  scene.fog = new T.Fog(0xffffff, 95, 330); scene.background = new T.Color();
  const hemi = new T.HemisphereLight(0xffffff, 0x445544, .7), sun = new T.DirectionalLight(0xffffff, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 46, bottom: -46, near: 10, far: 220 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
  scene.add(hemi, sun, sun.target);

  const VC = createView.COLORS;
  const lam = (o = {}) => new T.MeshLambertMaterial({ flatShading: true, ...o });

  // --- kleine Baukastenhilfe: Teile mit Farbe zu einer Geometrie verschmelzen ---
  function merge(parts) {
    const pos = [], nor = [], col = [];
    for (const [g0, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))); g.computeVertexNormals();
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); const c = C(color); for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return G;
  }
  const box = (a, b, c) => new T.BoxGeometry(a, b, c), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), cyl = (a, b, h, n = 6) => new T.CylinderGeometry(a, b, h, n), ico = (r, d = 0) => new T.IcosahedronGeometry(r, d);
  const dummy = new T.Object3D();
  class Many { // InstancedMesh mit bequemem Neubefüllen
    constructor(geo, mat, max, shadow = true, tint = false) { this.m = new T.InstancedMesh(geo, mat, max); this.m.castShadow = shadow; this.m.receiveShadow = shadow; this.m.frustumCulled = false; this.max = max; this.i = 0; this.m.count = 0; if (tint) this.m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); scene.add(this.m); }
    start() { this.i = 0; return this; }
    put(x, y, z, ry = 0, s = 1, sy = s, color = null, rx = 0, rz = 0) { if (this.i >= this.max) return; dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz, 'YXZ'); dummy.scale.set(s, sy, s); dummy.updateMatrix(); this.m.setMatrixAt(this.i, dummy.matrix); if (color) this.m.setColorAt(this.i, color); this.i++; }
    end() { this.m.count = this.i; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
  }
  const vc = lam({ vertexColors: true });
  const roofGeo = (() => { const w = 1.0, d = 1.18, h = 1.05, g = new T.BufferGeometry(), a = [-w, 0, d], b = [w, 0, d], c = [0, h, d], e = [-w, 0, -d], f = [w, 0, -d], i = [0, h, -d]; g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, f, e, i, a, c, i, a, i, e, b, f, i, b, i, c, a, e, f, a, f, b].flat(), 3)); g.computeVertexNormals(); return g; })();
  const glowMat = new T.MeshBasicMaterial({ color: C('#33413c') }), mint = new T.MeshBasicMaterial({ color: C('#4a6a68') }); // Fenster der einen, Laternen der anderen
  const six = (f, o = .5236) => [0, 1, 2, 3, 4, 5].map(i => f(Math.sin(o + i * 1.0472), Math.cos(o + i * 1.0472), o + i * 1.0472, i));
  const M = {
    wall: new Many(merge([[box(1.6, 1.1, 2), '#f1ead8', 0, .45, 0], [box(.42, .72, .06), '#6b4330', .3, .3, 1.02], [box(.3, .8, .3), '#8d8276', -.45, 1.75, -.5], [box(1.68, .14, 2.08), '#8d8276', 0, -.02, 0]]), vc, 150),
    roof: new Many(roofGeo, lam({ side: T.DoubleSide }), 150, true, true),
    win: new Many(merge([[box(.36, .36, .05), '#fff', -.36, .55, 1.02], [box(.05, .36, .4), '#fff', .82, .55, .35], [box(.05, .36, .4), '#fff', -.82, .55, -.35], [box(.4, .36, .05), '#fff', 0, .55, -1.02]]), glowMat, 150, false),
    body: new Many(cyl(.13, .34, .82, 7), lam(), 420, true, true),
    head: new Many(ico(.24, 1), lam(), 420, true, true),
    hat: new Many(new T.SphereGeometry(.265, 7, 4, 0, 6.3, 0, 1.5), lam(), 420, false, true),
    hood: new Many(merge([[new T.SphereGeometry(.31, 8, 5, 0, 6.3, 0, 1.85), '#fff', 0, .02, -.07, -.28, 0, 0], [cone(.2, .5, 6), '#fff', 0, .3, -.16, -.55, 0, 0]]), lam({ vertexColors: true }), 180, true, true),
    lamp: new Many(merge([[box(.17, .22, .17), '#fff', 0, 0, 0], [cone(.15, .12, 4), '#cfcfcf', 0, .16, 0, 0, .785, 0]]), new T.MeshBasicMaterial({ vertexColors: true }), 260, false, true),
    // Laternenhaus: sechseckiger Rahmen, leuchtendes Glas, spitzes Dach
    lframe: new Many(merge([[cyl(1.0, 1.1, .24, 6), '#4a4256', 0, 0, 0, 0, .5236, 0], ...six((x, z, a) => [box(.13, 1.36, .13), '#2f2839', x * .84, .74, z * .84, 0, a, 0]), [cyl(.98, .92, .13, 6), '#2f2839', 0, 1.42, 0, 0, .5236, 0], [box(.44, .84, .07), '#241f2d', 0, .5, .73], ...six((x, z, a) => [box(.86, .06, .06), '#2f2839', x * .735, .98, z * .735, 0, a, 0], 0)]), vc, 150),
    lglass: new Many(cyl(.79, .79, 1.26, 6).rotateY(.5236).translate(0, .75, 0), mint, 150, false),
    lroof: new Many(merge([[cone(1.3, .62, 6), '#f2f2f2', 0, 1.78, 0, 0, .5236, 0], [cone(.74, 1.25, 6), '#fff', 0, 2.36, 0, 0, .5236, 0]]), lam({ vertexColors: true }), 150, true, true),
    ltip: new Many(new T.OctahedronGeometry(.13).translate(0, 3.05, 0), mint, 150, false),
    well: new Many(merge([[cyl(.85, .98, .42, 9), '#5d586b', 0, .14, 0], ...[0, 1, 2, 3, 4, 5, 6].map(i => [box(.34, .55 + i * .15, .17), i % 2 ? '#77728a' : '#6a6579', Math.sin(i * .62 - 1.86) * 1.75, .2 + i * .075, Math.cos(i * .62 - 1.86) * -1.75, 0, -(i * .62 - 1.86), (i % 3 - 1) * .06])]), vc, 6), // Brunnen mit Klangsteinen, der Größe nach
    step: new Many(merge([[box(1, 3, .86), '#8b8794', 0, -1.5, 0]]), vc, 4),
    base: new Many(cyl(.94, 1.1, 1, 6).rotateY(.5236).translate(0, -.5, 0), lam({ color: C('#5d586b') }), 90),
    pool: new Many(cyl(.7, .7, .05, 9).translate(0, .35, 0), mint, 6, false),
    glim: new Many(merge([[cyl(.07, .11, .42, 5), '#fff', 0, .2, 0], [new T.SphereGeometry(.3, 7, 4, 0, 6.3, 0, 1.6), '#fff', 0, .36, 0]]), mint, 70, false),
    bat: new Many(merge([[ico(.12), '#2b2534', 0, 0, 0], [box(.55, .03, .26), '#3a3247', .3, .04, 0, 0, .2, .35], [box(.55, .03, .26), '#3a3247', -.3, .04, 0, 0, -.2, -.35]]), vc, 14, false),
    stall: new Many(merge([[box(1.7, .5, .7), '#8a6a50', 0, .3, 0], ...[[-.8, .5], [.8, .5], [-.8, -.4], [.8, -.4]].map(q => [box(.08, 1.7, .08), '#6f5644', q[0], .8, q[1]]), ...[0, 1, 2, 3, 4].map(i => [box(.38, .07, 1.35), i % 2 ? '#6f6f6f' : '#fff', i * .38 - .76, 1.68, .08, .22, 0, 0])]), lam({ vertexColors: true }), 5, true, true),
    pine: new Many(merge([[cyl(.12, .17, 1.7, 5), '#6b4a34', 0, -.1, 0], [cone(.95, 1.5, 7), '#2f6b4a', 0, 1.3, 0], [cone(.72, 1.3, 7), '#37784f', 0, 2.05, 0], [cone(.45, 1.05, 7), '#418657', 0, 2.75, 0]]), vc, 420),
    trunk: new Many(cyl(.1, .17, 1.3, 5), lam({ color: C('#6b4a34') }), 260),
    leaf: new Many(merge([[ico(.8), '#fff', 0, 1.85, 0], [ico(.55), '#e8e8e8', .5, 1.5, .2], [ico(.5), '#f4f4f4', -.45, 1.55, -.2]]), lam({ vertexColors: true }), 260, true, true),
    shroom: new Many(merge([[cyl(.2, .3, 1.1, 7), '#f6efe0', 0, .5, 0], [new T.SphereGeometry(.85, 9, 5, 0, 6.3, 0, 1.6), '#d92b3a', 0, .95, 0], ...[[0, 1.8, 0], [.5, 1.6, .2], [-.4, 1.62, .4], [.1, 1.55, -.62], [-.5, 1.5, -.35], [.62, 1.35, -.35], [.2, 1.4, .68]].map(p => [ico(.12), '#fff8ee', ...p])]), vc, 26),
    rock: new Many(ico(.8), lam({ color: C('#8f8a80') }), 90),
    sheep: new Many(merge([[ico(.36, 1), '#f7f3e8', 0, .42, 0], [ico(.17), '#3a3530', 0, .5, .38], ...[[-.15, .2], [.15, .2], [-.15, -.2], [.15, -.2]].map(q => [box(.07, .25, .07), '#3a3530', q[0], .1, q[1]])]), vc, 26),
    boat: new Many(merge([[cyl(.42, .2, .4, 6), '#8a4f34', 0, .1, 0, 0, 0, 0], [box(.5, .34, 1.7), '#8a4f34', 0, .1, 0], [cone(.25, .6, 4), '#8a4f34', 0, .1, 1.1, 1.57, .785, 0], [cyl(.04, .04, 1.7, 5), '#5e3a28', 0, 1, 0], [cone(.62, 1.2, 3), '#f3e6cb', 0, 1.15, .1]]), vc, 24),
    grave: new Many(merge([[box(.3, .5, .1), '#a7aaa2', 0, .2, 0], [cyl(.15, .15, .1, 8), '#a7aaa2', 0, .45, 0, 1.57, 0, 0]]), vc, 200),
    field: new Many(merge([0, 1, 2, 3, 4].map(i => [box(.32, .3, 2.5), i % 2 ? '#fff' : '#e2e2e2', i * .55 - 1.1, 0, 0])), lam({ vertexColors: true }), 24, true, true),
    fire: new Many(merge([[cyl(.6, .7, .2, 8), '#8d8276', 0, 0, 0], [cyl(.07, .07, .8, 4), '#5e3a28', 0, .15, 0, 1.3, 0, 0], [cyl(.07, .07, .8, 4), '#5e3a28', 0, .15, 0, 1.3, 1.6, 0]]), vc, 8),
    flame: new Many(merge([[cone(.17, 1.05, 5), '#ffd65e', 0, .1, 0, .04, 0, .05], ...[0, 1, 2, 3, 4].map(i => { const a = i * 1.257, h = [.62, .8, .5, .72, .56][i]; return [cone(.15, h, 4), ['#ff8a2e', '#ffa53c', '#f96a24', '#ffb347', '#ff8a2e'][i], Math.cos(a) * .17, h / 2 - .42, Math.sin(a) * .17, Math.sin(a) * .16, a, -Math.cos(a) * .16]; })]), new T.MeshBasicMaterial({ vertexColors: true }), 16, false),
    shrine: new Many(merge([...[0, 1, 2, 3, 4, 5].map(i => [box(.45, 1.5 + (i % 2) * .4, .32), '#c9cbc2', Math.cos(i * 1.047) * 1.35, .6, Math.sin(i * 1.047) * 1.35, 0, -i * 1.047, 0]), [cyl(.5, .6, .5, 8), '#aeb0a6', 0, .1, 0]]), vc, 8),
    gem: new Many(new T.OctahedronGeometry(.36), new T.MeshBasicMaterial({ color: C('#ffd84d') }), 24, false),
    bottle: new Many(merge([[cyl(.24, .24, .62, 9), '#5fae8c', 0, 0, 0], [cyl(.25, .25, .34, 9), '#f6ead0', 0, -.04, 0], [cyl(.09, .24, .2, 9), '#5fae8c', 0, .41, 0], [cyl(.085, .09, .24, 8), '#6fc09c', 0, .62, 0], [cyl(.11, .11, .05, 8), '#8fd6b5', 0, .73, 0], [cyl(.06, .075, .15, 7), '#b9824e', 0, .81, 0]]), vc, 12),
    plinth: new Many(cyl(.35, .5, .6, 7), lam({ color: C('#b9bab0') }), 14),
    gull: new Many(merge([[box(.12, .1, .5), '#fff', 0, 0, 0], [box(.9, .04, .22), '#fff', .45, .1, 0, 0, 0, .3], [box(.9, .04, .22), '#fff', -.45, .1, 0, 0, 0, -.3]]), vc, 12, false),
    cloud: new Many(merge([[ico(2.2, 1), '#fff', 0, 0, 0], [ico(1.7, 1), '#fff', 2.1, -.3, .3], [ico(1.5, 1), '#fff', -2.1, -.35, -.2], [ico(1.2, 1), '#fff', .6, .9, .6]]), lam({ vertexColors: true, transparent: true, opacity: .88 }), 9, false)
  };
  const stone = '#b9b2a4', mons = [
    merge([[cyl(.75, 1.05, 4.6, 8), stone, .1, 2, 0, 0, 0, -.07], [cyl(1, .85, .5, 8), '#a29b8d', .28, 4.5, 0, 0, 0, -.07], [cone(.95, 1.5, 8), '#d92b3a', .38, 5.4, 0, 0, 0, -.07]]),
    merge([[box(.7, 3.2, .8), stone, -1.3, 1.4, 0], [box(.7, 3.2, .8), stone, 1.3, 1.4, 0], [box(3.7, .7, .95), '#a29b8d', 0, 3.3, 0, 0, 0, .04]]),
    merge([[box(1.8, .3, 1.8), '#8a5a3c', 0, 1.8, 0], [box(1.8, 2.8, .28), '#8a5a3c', 0, 3.1, -.78], ...[[-.75, .75], [.75, .75], [-.75, -.75], [.75, -.75]].map(q => [box(.26, 2, .26), '#6f452d', q[0], .85, q[1]])])
  ].map(g => new Many(g, vc, 5));
  // Ferne Inseln: ST ist der Stil des Volks, dessen Insel gerade zu sehen ist, zu Hause null
  const FR = createFremd({ T, scene, Many, merge, box, cone, cyl, ico, lam, C, vc, glowMat }), FEUER = C('#ff8a3c'), HUTF = { 2: [C('#c98a4a'), .6], 4: [C('#f2c531'), .7] }; let ST = null, mal = [], vulk = null;

  // --- Lichtschein: weiche Punkte, die sich mit der Nacht addieren ---
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(.22, 'rgba(255,255,255,.34)'); r.addColorStop(.55, 'rgba(255,255,255,.09)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  class Glow {
    constructor(size, max) { this.max = max; this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 3); const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('color', new T.BufferAttribute(this.c, 3)); this.m = new T.Points(g, new T.PointsMaterial({ size, map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); this.m.frustumCulled = false; this.i = 0; scene.add(this.m); }
    put(x, y, z, c, k = 1) { if (this.i >= this.max || k < .02) return; const j = this.i++ * 3; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.c[j] = c.r * k; this.c[j + 1] = c.g * k; this.c[j + 2] = c.b * k; }
    end() { this.g.setDrawRange(0, this.i); this.m.visible = this.i > 0; this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; this.i = 0; }
  }
  const small = new Glow(2.6, 420), big = new Glow(9, 170), MINT = C('#8ff2d6'), WARM = C('#ffc266');

  // --- Die Tür im Berg: zwei Flügel, keine Klinke ---
  const gate = new T.Group(); scene.add(gate); let G = null, ajar = 0;
  const arch = (sx, y0 = 2.35, r = 1.2) => { const p = [[0, 0], [r, 0]]; for (let i = 0; i <= 7; i++) { const x = r * (1 - i / 7); p.push([x, y0 + Math.sqrt(Math.max(0, r * r - (r - x) ** 2))]); } const s = new T.Shape(p.map(q => new T.Vector2(q[0] * sx, q[1]))); return new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }); };
  const glowIn = new T.MeshBasicMaterial({ color: C('#0a0912') }), keyMat = new T.MeshBasicMaterial({ color: C('#4a6a68') });
  {
    const st = ['#8b8794', '#7b7785', '#97929f'], parts = [];
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) parts.push([box(.78, .66, 1.05), st[(i + (x > 0 ? 1 : 0)) % 3], x * 1.62, .2 + i * .66, 0, 0, (i % 2 - .5) * .08, 0]);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (i + .5) / 7; parts.push([box(.66, .78, 1.05 + (i === 3 ? .25 : 0)), st[i % 3], Math.cos(a) * 1.62, 2.45 + Math.sin(a) * 1.62, 0, 0, 0, a - Math.PI / 2]); }
    for (const x of [-1, 1]) parts.push([box(.84, 3, 1.1), '#74707e', x * 1.62, -1.6, 0]); parts.push([box(2.6, 3, 1), '#7b7785', 0, -1.52, -.1], ...[[-2.7, .3, .1, 1.1], [2.75, .1, .2, 1.25], [-2.2, 3.3, -.5, 1.0], [2.1, 3.7, -.6, 1.15], [0, 4.75, -.8, 1.35], [-3.3, 1.7, -.9, 1.5], [3.4, 1.8, -.9, 1.5]].map(([x, y, z, r], i) => [ico(r), i % 2 ? '#7f7a76' : '#8c867c', x, y, z, i, i * 2, 0]));
    const m = new T.Mesh(merge(parts), vc); m.castShadow = m.receiveShadow = true; gate.add(m);
    const inn = new T.Mesh(new T.CircleGeometry(1.22, 14, 0, Math.PI).translate(0, 2.35, 0), glowIn), inn2 = new T.Mesh(new T.PlaneGeometry(2.44, 2.4).translate(0, 1.16, 0), glowIn); inn.position.z = inn2.position.z = -.34; gate.add(inn, inn2);
    const kst = new T.Mesh(new T.OctahedronGeometry(.24), keyMat); kst.position.set(0, 4.08, .66); gate.add(kst);
  }
  const leaves = [1, -1].map(sx => { const band = y => [box(.95, .13, .05), '#23202b', sx * .52, y, .19], m = new T.Mesh(merge([[arch(sx), '#46585f'], band(.45), band(1.35), band(2.25), ...[.45, 1.35, 2.25].map(y => [ico(.07), '#b9b4a4', sx * .92, y, .22])]), lam({ vertexColors: true, side: T.DoubleSide })), h = new T.Group(); m.castShadow = true; h.add(m); h.position.set(-sx * 1.21, 0, -.12); gate.add(h); return h; });

  // --- Meer, Himmel, Wetter ---
  const sea = new T.Mesh(new T.RingGeometry(.1, 66, 84, 30).rotateX(-1.5708), new T.MeshPhongMaterial({ color: C('#1d8a90'), transparent: true, opacity: .8, flatShading: true, shininess: 50, specular: C('#557777') })); sea.position.y = .02; scene.add(sea);
  const far = new T.Mesh(new T.RingGeometry(65.6, 620, 84).rotateX(-1.5708), sea.material); far.position.y = 0; scene.add(far);
  const bed = new T.Mesh(new T.CircleGeometry(620, 60).rotateX(-1.5708), lam({ color: C('#1f7178') })); bed.position.y = -1.75; scene.add(bed);
  const seaBase = Float32Array.from(sea.geometry.attributes.position.array);
  const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 420 }, () => { const a = Math.random() * 6.28, h = Math.random(), r = 400 * Math.sqrt(1 - h * h * .9); return [Math.cos(a) * r, 20 + h * 330, Math.sin(a) * r]; }).flat(), 3));
  const stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false })); scene.add(stars);
  const orb = new T.Mesh(new T.SphereGeometry(9, 20, 14), new T.MeshBasicMaterial({ fog: false })); scene.add(orb);
  const rainPos = new Float32Array(900 * 6), rainGeo = new T.BufferGeometry(); rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
  const drops = Array.from({ length: 900 }, () => [(Math.random() - .5) * 34, Math.random() * 22, (Math.random() - .5) * 34]);
  const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: 0xcfe6ea, transparent: true, opacity: .55 })); rain.visible = false; rain.frustumCulled = false; scene.add(rain);
  const ring = new T.Mesh(new T.TorusGeometry(.62, .07, 6, 28).rotateX(1.5708), new T.MeshBasicMaterial({ color: C('#ffd84d') })); ring.visible = false; scene.add(ring);
  const wreck = new T.Mesh(merge([[box(1.8, 1.1, 4.6), '#6d4432', 0, .2, 0], [cone(1.28, 2, 4), '#6d4432', 0, .2, 3.2, 1.57, .785, 0], [box(1.5, .2, 4.2), '#a87b52', 0, .8, 0], [cyl(.1, .14, 4.6, 6), '#5a3828', 0, 2.6, .3, .1, 0, .25], [box(2.4, .1, .1), '#5a3828', -.6, 3.6, .4, 0, 0, .25], [box(1.7, 1.2, .05), '#e9dcc0', -.45, 3, .42, 0, 0, .25]]), vc); wreck.castShadow = true; scene.add(wreck);

  // --- Gelände ---
  let land = null, W = null, H = () => 0, terr = null, spots = {}, folk = new Map(), dirty = '', deco = null, hills = '', arr = 0, known = false; // arr: so lange kommen noch Leute durch die Tür
  let luft = -1; const linse = u => { // u: 0 im Himmel, 1 am Boden
    if (Math.abs(u - luft) < .004) return; luft = u; const m = (a, b) => a + (b - a) * u, q = m(50, 17); small.m.material.size = m(2.6, 1.15); big.m.material.size = m(9, 5.5); const nb = ST ? m(ST.nebel, ST.zuFuss) : 1; scene.fog.near = m(95, 26) * nb; scene.fog.far = m(330, 210) * nb; Object.assign(sun.shadow.camera, { left: -q, right: q, top: m(46, 17), bottom: -m(46, 17) }); sun.shadow.camera.updateProjectionMatrix(); };
  let fuss = null, nah = null, zellen = new Map(), tueren = []; const KLEIN = .62; // fuss: Jemand läuft über die Insel. Dann sind die Leute so klein, dass sie durch ihre Türen passen
  const NX = 150, NZ = 132, SX = 112, SZ = 98;
  function buildLand(w) {
    W = w; Sim.use(w); ST = w.a > 1 ? FR.stil(w.a) : null; FR.raeum(ST); Object.assign(PC, ST ? ST.pal : HEIM); sea.material.color.copy(ST ? ST.pal.meer : MEER); bed.material.color.copy(ST ? ST.pal.grund : GRUND); M.rock.m.material.color.copy(ST ? ST.pal.rock : FELS); M.base.m.material.color.copy(ST ? ST.sockel : BASIS); luft = -1; linse(fuss ? fuss.auf ?? 1 : 0); vulk = null; mal = [];
    H = (x, z) => Sim.height(w.seed, x, z); if (land) { scene.remove(land); land.geometry.dispose(); }
    const g = new T.PlaneGeometry(SX, SZ, NX, NZ).rotateX(-1.5708), p = g.attributes.position, n = p.count; terr = { h: new Float32Array(n), s: new Float32Array(n), r: new Float32Array(n) };
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i), h = Math.max(-1.74, H(x, z)); p.setY(i, h); terr.h[i] = h; terr.s[i] = Sim.slope(w.seed, x, z); terr.r[i] = Sim.hash(Math.round(x * 9), Math.round(z * 9), 5); }
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.computeVertexNormals();
    land = new T.Mesh(g, lam({ vertexColors: true })); land.receiveShadow = true; land.castShadow = true; scene.add(land);
    folk = new Map(); spots = {}; dirty = ''; deco = null; hills = ''; paintAt = -9; arr = 0; known = !!w.vk; ajar = 0; gate.visible = wreck.visible = !ST;
    if (ST) { fremdesLand(w); g.computeVertexNormals(); cur.x = tgt.x = w.v[0] ? w.v[0].x * .35 : 0; cur.z = tgt.z = w.v[0] ? w.v[0].z * .35 : 0; return; }
    G = Sim.gate(w); const c = Math.cos(G.a), d = Math.sin(G.a); G.fx = G.x + c * .55; G.fz = G.z + d * .55; gate.rotation.y = Math.PI / 2 - G.a;
    const rows = [0, 1, 2].map(i => { const r = .95 + i * .8, b = 1.65 + i * .3, x = G.fx + c * r, z = G.fz + d * r; let y = -9; for (let j = -4; j <= 4; j++) for (const e of [-.4, .4]) y = Math.max(y, H(x + c * e - d * j / 4 * b, z + d * e + c * j / 4 * b)); return { x, z, b: b * 2, y: y + .07 }; }); // Stufen: immer über dem Gelände, nach innen ansteigend
    for (let i = 1; i >= 0; i--) rows[i].y = Math.max(rows[i].y, rows[i + 1].y + .17); G.y = rows[0].y + .15; gate.position.set(G.fx, G.y, G.fz); G.rows = rows; M.step.start(); rows.forEach(q => M.step.put(q.x, q.y, q.z)); M.step.end();
    const mtx = new T.Matrix4(); rows.forEach((q, i) => { mtx.compose(new T.Vector3(q.x, q.y, q.z), new T.Quaternion().setFromEuler(new T.Euler(0, gate.rotation.y, 0)), new T.Vector3(q.b, 1, 1)); M.step.m.setMatrixAt(i, mtx); });

    for (let i = 0; i < n; i++) { const x = p.getX(i) - G.fx, z = p.getZ(i) - G.fz, r = x * c + z * d, b = Math.abs(z * c - x * d); if (r > -1.15 && r < .62 && b < 1.35) p.setY(i, Math.min(p.getY(i), G.y - .14)); }
    g.computeVertexNormals();
    wreck.position.set(w.wreck.x + Math.cos(w.wreck.a) * 2.4, .1, w.wreck.z + Math.sin(w.wreck.a) * 2.4); wreck.rotation.set(.1, 1.2 - w.wreck.a, .28);
    cur.x = tgt.x = w.v[0] ? w.v[0].x * .35 : 0; cur.z = tgt.z = w.v[0] ? w.v[0].z * .35 : 0;
  }
  // Ferne Inseln haben keine Tür und kein Wrack, dafür ein Wahrzeichen und manchmal einen Vulkan
  function fremdesLand(w) {
    G = { x: 9e3, z: 9e3, fx: 9e3, fz: 9e3, a: 0, y: 0, rows: [] }; M.step.start(); M.step.end(); const P = Sim.peak(w.seed), frei = (x, z, d) => w.sites.every(q => Math.hypot(q.x - x, q.z - z) > d), m = ST.mal;
    if (w.a === 2) { let y = 99; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i) * .5; y = Math.min(y, H(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r)); } vulk = { x: P.x, z: P.z, y: Math.max(.6, y) + .75 }; terr.g = terr.h.map((h, i) => { const p = land.geometry.attributes.position, d = Math.hypot(p.getX(i) - P.x, p.getZ(i) - P.z); return Math.max(0, Math.min(1, (6.6 - d) / 3)); }); }
    if (!m) return; const put = (x, z, y = 0) => mal.push({ x, z, a: y, y: H(x, z) });
    if (m.wo === 'strand') { const q = w.wreck; let b = [q.x, q.z]; for (let i = 0; i < 30; i++) { const a = q.a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .09, r = Math.hypot(q.x, q.z), x = Math.cos(Math.atan2(q.z, q.x) + (a - q.a)) * r, z = Math.sin(Math.atan2(q.z, q.x) + (a - q.a)) * r; if (frei(x, z, 7) && H(x, z) > .15 && H(x, z) < 1.4) { b = [x, z]; break; } } put(b[0], b[1], Math.atan2(b[0], b[1])); }
    else if (m.wo === 'gipfel') put(P.x, P.z, 1); else { const wo = []; for (let i = 0; i < 400; i++) { const a = i * 2.4, r = m.wo === 'paar' ? 0 : Math.sqrt(i) * .8, z = m.wo === 'paar' ? (i % 2 ? 1 : -1) * i * .1 : Math.sin(a) * r, x = m.wo === 'paar' ? 3.1 : Math.cos(a) * r, h = H(x, z); if (h > .7 && h < 3.4 && Sim.slope(w.seed, x, z) < .4 && frei(x, z, 5.5)) { wo.push([x, z]); break; } } if (wo[0]) { const [x, z] = wo[0]; put(x, z, m.wo === 'paar' ? 0 : .5); if (m.wo === 'paar') put(-x, z, 0); } }
    ST.mal.m.start(); mal.forEach(q => ST.mal.m.put(q.x, q.y - .05, q.z, q.a)); ST.mal.m.end(); if (ST.eis) { ST.eis.start(); mal.forEach(q => ST.eis.put(q.x, q.y - .05, q.z, q.a)); ST.eis.end(); }
  }
  const MEER = C('#1d8a90'), GRUND = C('#1f7178'), FELS = C('#8f8a80'), BASIS = C('#5d586b'), GLUT = C('#c9481c');
  const PC = { sand: C('#ecd49a'), wet: C('#c9ae7c'), bed: C('#23828a'), spring: C('#9cc25a'), summer: C('#7fa84a'), autumn: C('#c99a45'), rock: C('#8c867c'), rock2: C('#6f6a66'), snow: C('#ccd9e3') }, HEIM = { ...PC };
  let paintAt = -9; const tmp = new T.Color(), grass = new T.Color(), zeit = { gras: grass, win: 0, blueht: 0, neu: 0 };
  const bump = (x, c, w) => { let d = Math.abs(x - c); d = Math.min(d, 12 - d); return Math.max(0, 1 - d / w); };
  function paint(mo) { // mo: Monat mit Nachkommastellen, 0 = Januar
    const win = Math.max(ST ? ST.winter : 0, Math.min(1, bump(mo, .4, 2.3) * 1.8)), hoch = ST ? ST.hoch : 8.4, aut = Math.min(1, bump(mo, 9.6, 2.4) * 1.6), spr = bump(mo, 4, 3);
    grass.copy(PC.summer).lerp(PC.spring, spr).lerp(PC.autumn, aut * .85); zeit.win = win; zeit.blueht = Math.max(spr, bump(mo, 6.2, 2.6) * .8); zeit.neu++;
    const a = land.geometry.attributes.color.array, { h, s, r } = terr;
    for (let i = 0; i < h.length; i++) {
      const y = h[i];
      if (y < -.25) tmp.copy(PC.wet).lerp(PC.bed, Math.min(1, -y * .9)); else if (y < .42 + r[i] * .2) tmp.copy(y < .05 ? PC.wet : PC.sand);
      else { tmp.copy(grass).multiplyScalar(.9 + r[i] * .2); const k = Math.min(1, Math.max(0, (s[i] - .62) * 3 + (y - 6) * .25)); tmp.lerp(r[i] > .5 ? PC.rock : PC.rock2, k); const sn = Math.max(win * (r[i] * .5 + .62), y > hoch ? (y - hoch) * .5 : 0); tmp.lerp(PC.snow, Math.min(1, sn)); if (vulk) tmp.lerp(GLUT, terr.g[i] * .8); }
      a[i * 3] = tmp.r; a[i * 3 + 1] = tmp.g; a[i * 3 + 2] = tmp.b;
    }
    land.geometry.attributes.color.needsUpdate = true;
    const lc = C('#6f9f45').lerp(C('#f0a3b4'), Math.min(1, bump(mo, 3.4, 1.4) * 1.3)).lerp(C('#d9772f'), aut).lerp(C('#dfe7ea'), win), fk = C('#7d6796').lerp(C('#c3cfe0'), win * .7), fc = C('#7fae3c').lerp(C('#e9c14a'), Math.min(1, bump(mo, 7.3, 2) * 1.5)).lerp(C('#7a5a3e'), Math.min(1, bump(mo, 11, 4) * 1.3));
    const ff = ST ? ST.feld[0].clone().lerp(ST.feld[1], Math.min(1, bump(mo, 7.3, 2) * 1.5)).lerp(ST.feld[2], Math.min(1, bump(mo, 11, 4) * 1.3)) : fc;
    if (deco) { M.leaf.start(); if (!ST) deco.round.forEach(t => M.leaf.put(t.x, t.y + (fuss ? .2 * t.s : 0), t.z, t.a, t.s, t.s, tmp.copy(lc).multiplyScalar(.85 + t.c * .3))); M.leaf.end(); M.field.start(); for (const v of W.v) (spots[v.id]?.fields || []).forEach(f => M.field.put(f.x, f.y + .1, f.z, f.a, 1, .3 + bump(mo, v.k ? 11 : 7, 4) * (v.k ? .8 : 1.5), v.k ? fk : ff)); M.field.end(); }
  }

  // Wald auf fernen Inseln: andere Bäume, andere Dichte. Bei den Gerechten steht jeder Baum zweimal
  const DICHT = { 2: .5, 3: .62, 4: .55, 5: .7, 6: .4, 7: .6 };
  function fremderWald(w, hart, near, free) {
    const [A, B] = ST.baum, S = ST.strauch, k = DICHT[w.a], hebt = fuss ? .34 : 0, zwei = w.a === 7; A.start(); B.start(); S.start(); const nahMal = (x, z) => mal.some(q => Math.hypot(q.x - x, q.z - z) < 3.4) || vulk && Math.hypot(vulk.x - x, vulk.z - z) < 8.5;
    for (let i = 0; i < (zwei ? 2600 : 5200); i++) {
      const u = Sim.hash(i, 5, w.seed), q = Sim.hash(i, 6, w.seed), x0 = (Sim.hash(i, 3, w.seed) - .5) * 96, z = (Sim.hash(i, 4, w.seed) - .5) * 84;
      for (const sx of zwei ? [1, -1] : [1]) {
        const x = zwei ? Math.abs(x0) * sx : x0, y = H(x, z), a = sx < 0 ? -q * 6 : q * 6; if (y < .75 || nahMal(x, z) || !free(x, z)) continue; const sl = Sim.slope(w.seed, x, z), wood = Sim.hash(Math.floor(Math.abs(x0) / 7), Math.floor(z / 7), w.seed + 3);
        if (sl > .9 || y > (w.a === 3 ? 6 : 7.5)) { if (u < .06) { M.rock.put(x, y, z, a, .3 + q * .9, .3 + u * 8); hart(x, z, .1 + (.3 + q * .9) * .72); } continue; }
        if (near(x, z, 9.5)) { if (u < .006 && !near(x, z, 3)) { B.put(x, y - .1 + hebt * .7, z, a, .75); hart(x, z, .16); } continue; }
        if (u < .014) { const e = .6 + q * .8; S.put(x, y, z, a, e); hart(x, z, .34 * e); } else if (wood > .5 ? u < .42 * k : u < .05 * k) { const e = .7 + q * .55; if (y > 3 || q > .5) { A.put(x, y - .1 + hebt * e, z, a, e); hart(x, z, .17 * e); } else { B.put(x, y - .1 + hebt * e, z, a, e); hart(x, z, .17 * e); } }
      }
    }
    A.end(); B.end(); S.end();
  }
  const FIX = ['wall', 'roof', 'win', 'boat', 'grave', 'fire', 'shrine', 'plinth', 'lframe', 'lglass', 'lroof', 'ltip', 'well', 'pool', 'glim', 'stall', 'base']; let glows = [];
  // --- Dörfer und Landschaft neu setzen, sobald sich etwas geändert hat ---
  function layout(w) {
    const sig = w.v.map(v => [v.id, v.h, v.cult, v.c, v.mix || 0].join()).join('|') + '#' + (w.vk ? (w.vk.war ? 'k' : 'f') + (w.vk.mk ? w.vk.mk.x + '.' + w.vk.mk.y : '') : '') + '#' + w.th.length + '.' + (w.th[0]?.y || 0) + '#' + w.mon.length + '.' + (w.mon[0]?.y || 0) + '#' + w.dead.length + '.' + w.died;
    if (sig === dirty) return; dirty = sig; const near = (x, z, r) => w.sites.some(s => !s.k && Math.hypot(s.x - x, s.z - z) < r);
    const up = w.v.filter(v => v.k), mk = w.vk && w.vk.mk, hs = up.map(v => v.id).join() + (mk ? 'm' + mk.x : ''); if (hs !== hills) { hills = hs; deco = null; spots = {}; } // am Berg wird gebaut: Wald und Felder machen Platz
    const lots = up.flatMap(v => [{ x: v.x, z: v.z, r: 3 }, ...Sim.slots(w, v).slice(0, Math.max(14, v.h + 4)).map(q => ({ x: q.x, z: q.z, r: 1.75 }))]).concat([{ x: G.x, z: G.z, r: 3.6 }, { x: G.x + Math.cos(G.a) * 4, z: G.z + Math.sin(G.a) * 4, r: 2.6 }], mk ? [{ x: mk.x, z: mk.z, r: 3.6 }] : []), free = (x, z, e = 0) => lots.every(q => Math.hypot(q.x - x, q.z - z) > q.r + e);
    if (!deco) {
      deco = { round: [], hart: [] }; const hart = (x, z, r) => deco.hart.push({ x, z, r }); M.pine.start(); M.trunk.start(); M.rock.start(); M.shroom.start(); if (ST) fremderWald(w, hart, near, free); else
      for (let i = 0; i < 5200; i++) {
        const x = (Sim.hash(i, 3, w.seed) - .5) * 96, z = (Sim.hash(i, 4, w.seed) - .5) * 84, y = H(x, z), u = Sim.hash(i, 5, w.seed), q = Sim.hash(i, 6, w.seed); if (y < .75) continue;
        const sl = Sim.slope(w.seed, x, z), wood = Sim.hash(Math.floor(x / 7), Math.floor(z / 7), w.seed + 3); if (!free(x, z)) continue;
        if (sl > .9 || y > 7.5) { if (u < .07) { M.rock.put(x, y, z, q * 6, .3 + q * .9, .3 + u * 8); hart(x, z, .1 + (.3 + q * .9) * .72); } continue; }
        if (near(x, z, 9.5)) { if (u < .006 && !near(x, z, 3)) { const t = { x, y: y - .1, z, a: q * 6, s: .8, c: q }; deco.round.push(t); M.trunk.put(x, y + .5, z, 0, .8, fuss ? 1.1 : .8); hart(x, z, .16); } continue; }
        if (u < .012) { const e = .5 + q * q * 1.9; M.shroom.put(x, y - .1, z, q * 6, e); hart(x, z, e < .85 ? e * .85 : e * .3 + .06); }
        else if (wood > .5 ? u < .42 : u < .05) { if (y > 3 || q > .55) { const e = .7 + q * .55; M.pine.put(x, y - .1 + (fuss ? .66 * e : 0), z, q * 6, e); hart(x, z, .17 * e); } else if (deco.round.length < 250) { const s = .75 + u; deco.round.push({ x, y: y - .1, z, a: q * 6, s, c: q }); M.trunk.put(x, y + .5 * s, z, 0, s, fuss ? s * 1.35 : s); hart(x, z, .17 * s); } }
      }
      [M.pine, M.trunk, M.rock, M.shroom].forEach(m => m.end());
    }
    for (const k of FIX) M[k].start(); mons.forEach(m => m.start()); glows = []; const FH = ST ? [ST.haus, ST.dach, ST.fenster, ST.platz] : []; FH.forEach(m => m.start());
    const dn = {}; w.dead.forEach(d => { if (!d.weg) dn[d.v] = (dn[d.v] || 0) + 1; });
    for (const v of w.v) {
      const sl = Sim.slots(w, v), col = C(VC[v.c]); let s = spots[v.id];
      if (!s) {
        s = spots[v.id] = { fields: [], graves: [], boats: [], beach: Sim.beach(w, v.x, v.z), y: H(v.x, v.z) };
        const ok = (x, z) => Sim.mine(w, v, x, z, 3) && sl.every(q => Math.hypot(q.x - x, q.z - z) > 2.6) && H(x, z) > .55 && Sim.slope(w.seed, x, z) < (v.k ? .8 : .55) && (v.k || free(x, z, .8)) && Math.hypot(x - G.x, z - G.z) > 4.5 && s.fields.every(f => Math.hypot(f.x - x, f.z - z) > 4);
        for (let i = 0; i < 70 && s.fields.length < 3; i++) { const a = i * 2.4 + v.id, r = 6 + i * .11, x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (ok(x, z)) s.fields.push({ x, z, y: H(x, z), a }); }
        for (let i = 0; i < 70; i++) { const a = i * 1.7 + v.id * 2, r = 7.5 + (i % 7), x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (ok(x, z)) { s.gy = { x, z, a }; break; } }
        const b = s.beach; for (let i = 0; i < 3; i++) { const a = b.a + (i - 1) * .3, r = b.r + 2.2 + i * .9; s.boats.push({ x: v.x + Math.cos(a) * r, z: v.z + Math.sin(a) * r, a: a + i }); }
        paintAt = -9;
      }
      s.own = [[], []]; for (let i = 0; i < Math.min(v.h, sl.length); i++) {
        const q = sl[i], y = H(q.x, q.z) - .02, a = -q.a + 1.57, k = .82 + Sim.hash(i, v.id, 9) * .28, lk = v.k ? Sim.hash(i, v.id, 31) * 10 >= (v.mix || 0) : Sim.hash(i, v.id, 31) * 10 < (v.mix || 0); s.own[lk ? 1 : 0].push(q);
        if (lk) { const u = k * .92, lo = Math.min(y, H(q.x + .8, q.z), H(q.x - .8, q.z), H(q.x, q.z + .8), H(q.x, q.z - .8)) - y; M.lframe.put(q.x, y, q.z, a, u); M.lglass.put(q.x, y, q.z, a, u); const sy = .9 + Sim.hash(i, v.id, 6) * .35; M.ltip.put(q.x, y + u * 1.515 * (sy - 1), q.z, a, u); M.lroof.put(q.x, y + u * 1.47 * (1 - sy), q.z, a, u, u * sy, tmp.copy(col).multiplyScalar(.8 + Sim.hash(i, v.id, 4) * .3)); if (lo < -.12) M.base.put(q.x, y + .02, q.z, a, u, -lo + .35); glows.push({ x: q.x, y: y + .85 * u, z: q.z, k: 1 }); continue; }
        if (ST) { const lo = Math.min(H(q.x + .8, q.z), H(q.x - .8, q.z), H(q.x, q.z + .8), H(q.x, q.z - .8)) - y; ST.haus.put(q.x, y, q.z, a, k); ST.dach.put(q.x, y, q.z, a, k, k, tmp.copy(col).multiplyScalar(.82 + Sim.hash(w.a === 7 ? 1 : i, v.id, 4) * .3)); ST.fenster.put(q.x, y, q.z, a, k); if (lo < -.12 && w.a !== 4) M.base.put(q.x, y + .03, q.z, a, k, -lo + .35); continue; }
        M.wall.put(q.x, y, q.z, a, k); M.roof.put(q.x, y + k, q.z, a, k, k, tmp.copy(col).multiplyScalar(.82 + Sim.hash(i, v.id, 4) * .3)); M.win.put(q.x, y, q.z, a, k); }
      if (v.k) { M.well.put(v.x, s.y, v.z, v.id); M.pool.put(v.x, s.y, v.z); glows.push({ x: v.x, y: s.y + .7, z: v.z, k: .9 }); for (let i = 0, n = 0; i < 60 && n < 13; i++) { const a = i * 2.4 + v.id, r = 2.4 + i * .16, x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (H(x, z) > .5 && sl.every(q => Math.hypot(q.x - x, q.z - z) > 1.25)) { M.glim.put(x, H(x, z) - .03, z, a, .4 + Sim.hash(i, v.id, 12) * .75); n++; } } } else if (ST) { ST.platz.put(v.x, s.y, v.z, w.a === 7 ? 0 : v.id * 1.3); if (ST.feuer) M.fire.put(v.x, s.y, v.z); if (ST.licht) glows.push({ x: v.x, y: s.y + ST.licht, z: v.z, k: 0, w: .55 }); } else M.fire.put(v.x, s.y, v.z);
      if (!v.k) s.boats.forEach(b => { if (H(b.x, b.z) < -.2) M.boat.put(b.x, .05, b.z, b.a, .9); });
      if (s.gy) for (let i = 0; i < Math.min(28, dn[v.id] || 0); i++) { const x = s.gy.x + (i % 7) * .62 - 1.9, z = s.gy.z + Math.floor(i / 7) * .8 - 1.2; M.grave.put(x, H(x, z), z, (Sim.hash(i, 2, v.id) - .5) * .5, 1, 1, null, 0, (Sim.hash(i, 3, v.id) - .5) * .25); }
      if (v.cult) { const q = sl[sl.length - 1] || v; s.shrine = { x: q.x, z: q.z, y: H(q.x, q.z) }; M.shrine.put(q.x, s.shrine.y, q.z); } else s.shrine = null;
    }
    if (w.vk && w.vk.mk && !w.vk.war) { const m = w.vk.mk, col = i => tmp.copy(VCL[((i % 2 ? Sim.vill(w, m.b) : Sim.vill(w, m.a)) || { c: 7 }).c]).lerp(C('#ffffff'), .25); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5, x = m.x + Math.cos(a) * 1.9, z = m.z + Math.sin(a) * 1.9; if (H(x, z) > .2) M.stall.put(x, H(x, z), z, -a - 1.57, .95, .95, col(i)); } }
    w.th.forEach(t => t.fl || M.plinth.put(t.x, H(t.x, t.z) + .15, t.z)); w.mon.forEach(m => mons[m.k].put(m.x, H(m.x, m.z), m.z, m.y));
    for (const k of FIX) M[k].end(); mons.forEach(m => m.end()); FH.forEach(m => m.end());
    if (mk) glows.push({ x: mk.x, y: H(mk.x, mk.z) + 2.3, z: mk.z, k: 3 }); if (fuss) hinder(w);
  }

  // --- Leute ---
  const SKIN = ['#f3cfae', '#e8b78f', '#c98d63', '#9a6544', '#6f4630'].map(C), HAIR = ['#3b2a22', '#8a5a2f', '#d9b25a', '#b5482c', '#20201f', '#d8d8d4'].map(C), VCL = VC.map(C), NIGHTC = C('#1b1a2c');
  const flock = Array.from({ length: 22 }, (_, i) => ({ i, x: 0, z: 0, tx: 0, tz: 0, a: 0, w: -1 }));
  const SKIN1 = ['#eef0f2', '#dbe0ea', '#cdd8d4', '#c3cadb'].map(C), GOLD = C('#ffb81a'), LAMP = C('#c9fff0'), LAMPW = C('#ffdf9a');
  let chor = { id: 0, ms: 500, n: 0 }, fair = false; // chor: Dorf, das gerade singt. fair: Dämmerungsmarkt
  function goal(w, p, f, v) {
    const s = spots[v.id], u = Math.random(), a = Math.random() * 6.28, mk = w.vk && w.vk.mk; let x, z; f.at = 0;
    if (fair && mk && (v.id === mk.a || v.id === mk.b) && p.id * 7 % 10 < 6) { const r = .5 + Math.random() * 3; x = mk.x + Math.cos(a) * r; z = mk.z + Math.sin(a) * r; f.at = 2; }
    else if (chor.id === v.id && p.id * 3 % 10 < 7) { const b = p.id * 2.4, r = 2.5 + p.id % 3 * .72; x = v.x + Math.cos(b) * r; z = v.z + Math.sin(b) * r; f.at = 1; }
    else if (!v.k && s && u < .3 && (p.j === 0 || p.j === 1 || p.j === 11)) { x = s.beach.x + (Math.random() - .5) * 5; z = s.beach.z + (Math.random() - .5) * 5; }
    else if (s && u < .4 && s.fields.length) { const q = s.fields[Math.floor(Math.random() * s.fields.length)]; x = q.x + (Math.random() - .5) * 3; z = q.z + (Math.random() - .5) * 3; }
    else if (s && s.shrine && u < .5) { x = s.shrine.x + (Math.random() - .5) * 4; z = s.shrine.z + (Math.random() - .5) * 4; }
    else if (p.k && u > .9 && Math.hypot(G.x - v.x, G.z - v.z) < 20) { x = G.x + Math.cos(G.a) * 3.4 + (Math.random() - .5) * 2.4; z = G.z + Math.sin(G.a) * 3.4 + (Math.random() - .5) * 2.4; }
    else { const r = u > .94 ? 10 + Math.random() * 8 : 1.3 + Math.random() * 7; x = v.x + Math.cos(a) * r; z = v.z + Math.sin(a) * r; }
    if (H(x, z) > .15) { f.tx = x; f.tz = z; }
  }
  const boden = (x, z) => { // Höhe zwischen den Ecken der Dreiecke
    const u = (x / SX + .5) * NX, v = (z / SZ + .5) * NZ, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= NX || j >= NZ) return -1.74; const p = land.geometry.attributes.position, h = (a, b) => p.getY(b * (NX + 1) + a), fx = u - i, fy = v - j, A = h(i, j), B = h(i, j + 1), D = h(i + 1, j);
    if (fx + fy < 1) return A + (D - A) * fx + (B - A) * fy; const E = h(i + 1, j + 1); return E + (B - E) * (1 - fx) + (D - E) * (1 - fy); };
  const ZK = 3; function hinder(w) { // Raster aus Kreisen und gedrehten Kästen
    zellen = new Map(); tueren = []; const add = o => { const r = (o.r || Math.hypot(o.hx, o.hz)) + .6; for (let i = Math.floor((o.x - r) / ZK); i <= Math.floor((o.x + r) / ZK); i++) for (let j = Math.floor((o.z - r) / ZK); j <= Math.floor((o.z + r) / ZK); j++) { const k = i * 1000 + j; zellen.has(k) ? zellen.get(k).push(o) : zellen.set(k, [o]); } }, rund = (x, z, r) => add({ x, z, r });
    deco.hart.forEach(add); const c = Math.cos(G.a), d = Math.sin(G.a); if (vulk) rund(vulk.x, vulk.z, 3.8); if (ST) mal.forEach(q => { if (w.a === 6) [-.72, .72].forEach(b => rund(q.x + Math.cos(q.a) * b, q.z - Math.sin(q.a) * b, .16)); else rund(q.x, q.z, ST.mal.r); }); else for (const b of [-2.5, -1.62, -.8, 0, .8, 1.62, 2.5]) rund(G.fx - c * .12 - d * b, G.fz - d * .12 + c * b, .52);
    for (const v of w.v) {
      const sl = Sim.slots(w, v), s = spots[v.id]; if (!s) continue;
      for (let i = 0; i < Math.min(v.h, sl.length); i++) { const q = sl[i], a = -q.a + 1.57, k = .82 + Sim.hash(i, v.id, 9) * .28, lk = s.own[1].includes(q), t = lk ? [0, .84 * k * .92] : ST ? ST.tuer.map(e => e * k) : [.3 * k, 1.05 * k], o = lk ? { x: q.x, z: q.z, r: 1.02 * k * .92, haus: 1 } : ST ? { x: q.x, z: q.z, r: ST.hausR * k, haus: 1 } : { x: q.x, z: q.z, a, hx: .82 * k, hz: 1.02 * k, haus: 1 }; add(o); tueren.push({ x: q.x + t[0] * Math.cos(a) + t[1] * Math.sin(a), z: q.z - t[0] * Math.sin(a) + t[1] * Math.cos(a), a, v: v.id, q, lk, k, s: ST ? ST.schlot : null }); }
      rund(v.x, v.z, v.k ? 1.02 : ST ? ST.platzR : .68); if (v.k) for (let i = 0; i < 7; i++) { const a = i * .62 - 1.86; rund(v.x + Math.cos(v.id) * Math.sin(a) * 1.75 - Math.sin(v.id) * Math.cos(a) * 1.75, v.z - Math.sin(v.id) * Math.sin(a) * 1.75 - Math.cos(v.id) * Math.cos(a) * 1.75, .22); }
      if (s.shrine) { rund(s.shrine.x, s.shrine.z, .55); for (let i = 0; i < 6; i++) rund(s.shrine.x + Math.cos(i * 1.047) * 1.35, s.shrine.z + Math.sin(i * 1.047) * 1.35, .24); }
    }
    if (w.vk && w.vk.mk && !w.vk.war) for (let i = 0; i < 4; i++) { const m = w.vk.mk, a = i * 1.57 + .5, x = m.x + Math.cos(a) * 1.9, z = m.z + Math.sin(a) * 1.9; if (H(x, z) > .2) add({ x, z, a: -a - 1.57, hx: .85, hz: .42 }); }
    w.th.forEach(t => rund(t.x, t.z, t.fl ? .2 : .42)); w.mon.forEach(m => { const c = Math.cos(m.y), d = Math.sin(m.y); m.k === 1 ? [-1.3, 1.3].forEach(b => add({ x: m.x + b * c, z: m.z - b * d, a: m.y, hx: .36, hz: .42 })) : rund(m.x, m.z, m.k ? .95 : 1.02); });
    if (!ST) { const q = wreck.position, a = wreck.rotation.y; for (const b of [-1.7, -.6, .6, 1.8, 3]) rund(q.x + Math.sin(a) * b, q.z + Math.cos(a) * b, b > 2 ? .5 : .95); }
  }
  function stoss(x, z, r, ohne) { // schiebt aus allem Festen heraus; null: Weg ist frei
    const l = zellen.get(Math.floor(x / ZK) * 1000 + Math.floor(z / ZK)); if (!l) return null; let hit = null;
    for (const o of l) {
      if (ohne && o.haus && o.x === ohne.x && o.z === ohne.z) continue; const dx = x - o.x, dz = z - o.z;
      if (o.r) { const d = Math.hypot(dx, dz), m = o.r + r; if (d < m) { x = d > .001 ? o.x + dx / d * m : o.x + m; z = d > .001 ? o.z + dz / d * m : o.z; hit = o; } continue; }
      const c = Math.cos(o.a), s = Math.sin(o.a), lx = dx * c - dz * s, lz = dx * s + dz * c, px = o.hx + r - Math.abs(lx), pz = o.hz + r - Math.abs(lz); if (px <= 0 || pz <= 0) continue;
      const nx = px < pz ? (lx < 0 ? -1 : 1) * (o.hx + r) : lx, nz = px < pz ? lz : (lz < 0 ? -1 : 1) * (o.hz + r); x = o.x + nx * c + nz * s; z = o.z - nx * s + nz * c; hit = o;
    }
    return hit ? { x, z } : null;
  }
  const heim = (w, v, p) => { const s = spots[v.id], own = s && s.own ? s.own[p.z ? p.id % 2 : p.k ? 1 : 0] : [], pool = own.length ? own : Sim.slots(w, v).slice(0, Math.max(1, v.h)); return pool[p.f.length * 7 % Math.max(1, pool.length)] || v; };
  const ground = (x, z) => { const h = fuss ? boden(x, z) : H(x, z), c = Math.cos(G.a), d = Math.sin(G.a), r = (x - G.fx) * c + (z - G.fz) * d, b = Math.abs((z - G.fz) * c - (x - G.fx) * d); if (r < -.6 || r > 2.98 || b > 2.4) return h; const q = r < .5 ? null : G.rows[Math.min(2, Math.floor((r - .52) / .8))]; return q ? Math.max(h, b < q.b / 2 ? q.y : h) : b < 1.3 ? G.y : h; };
  function people(w, dt, t) {
    M.body.start(); M.head.start(); M.hat.start(); M.hood.start(); M.lamp.start(); FR.huete('start'); const seen = new Set(), n0 = awake[0] > .5, n1 = awake[1] > .5, half = tod > .6 && tod < .95 || tod > .1 && tod < .45 || dark > .6, dusky = Math.max(lit, dark), beat = t * 1000 / chor.ms * Math.PI; let q = 0;
    for (const p of Sim.living(w)) {
      const v = Sim.vill(w, p.v); if (!v) continue; seen.add(p.id); const k = p.k ? 1 : 0, home = heim(w, v, p); let f = folk.get(p.id);
      const up = p.z ? half : k ? n1 : n0, inn = !up && p.id % 13 !== 0 && !(f && f.wach > 0);
      if (!f) {
        f = { x: home.x, z: home.z, tx: v.x, tz: v.z, w: Math.random() * 3, a: 0, ph: Math.random() * 6, sp: .8 + Math.random() * .7, k: 0, at: 0, c: chor.n, m: fair, hold: 0 }; goal(w, p, f, v);
        if (arr > 0 && k) { f.x = G.x + Math.cos(G.a) * 1.1; f.z = G.z + Math.sin(G.a) * 1.1; f.hold = 2.2 + q++ * .62; f.tx = G.x + Math.cos(G.a) * (4 + Math.random() * 3) + (Math.random() - .5) * 5; f.tz = G.z + Math.sin(G.a) * (4 + Math.random() * 3) + (Math.random() - .5) * 5; f.w = 2 + Math.random() * 5; f.go = 1; }
        else if (!inn) { f.x = f.tx; f.z = f.tz; f.k = 1; } folk.set(p.id, f);
      }
      if (f.hold > 0) { f.hold -= dt; f.on = 0; continue; }
      if (f.m !== fair || f.c !== chor.n) { const was = f.at; f.m = fair; f.c = chor.n; if (!inn && !f.go && (was || fair || chor.id === v.id)) { f.w = 0; f.new = Math.random() * 1.6; } }
      if (f.new > 0 && (f.new -= dt) <= 0) goal(w, p, f, v);
      if (inn && !f.go) { f.tx = home.x; f.tz = home.z; f.at = 0; }
      const weit = fuss ? Math.hypot(f.x - fuss.x, f.z - fuss.z) : 99; let steht = false; if (fuss) { if (f.b === undefined) f.b = f.a; f.gc = (f.gc || 0) - dt; if (f.wach > 0 && p.id !== fuss.rede) f.wach -= dt; if (p.id === fuss.rede) f.gr = 1; else if (weit < 2.1 && f.gc < 0 && f.at !== 1 && (!inn || f.wach > 0)) { f.gr = 5; f.gc = 26; } else f.gr = weit > 3 ? 0 : (f.gr || 0) - dt; steht = f.gr > 0; // Wer dir begegnet, bleibt kurz stehen und schaut
        if (p.id % 3 && p.b > w.t - 156 && p.b < w.t - 36 && !fuss.rede && (!inn || f.wach > 0) && !f.go) { // Kinder laufen eine Weile hinterher
          if (f.fo > 0) { if ((f.fo -= dt) <= 0 || weit > 13) { f.fo = -50; f.w = 0; } else if (weit > 1.9) { const e = p.id % 5 * .5 - 1; f.at = 0; f.w = 2; f.tx = fuss.x + Math.sin(fuss.yaw + e) * 1.75; f.tz = fuss.z + Math.cos(fuss.yaw + e) * 1.75; steht = false; } else { f.tx = f.x; f.tz = f.z; steht = true; } }
          else if ((f.fo = Math.min(0, (f.fo || 0) + dt)) === 0 && weit < 7) f.fo = 28; } }
      const dx = steht ? 0 : f.tx - f.x, dz = steht ? 0 : f.tz - f.z, d = Math.hypot(dx, dz); let move = 0; if (steht) f.a = Math.atan2(fuss.x - f.x, fuss.z - f.z);
      if (d > .25) { const u = Math.min(d, f.sp * dt * (weit < 40 ? .72 : 1) * Math.min(weit < 40 ? 1.7 : 9, f.go ? 1.5 : d > 14 ? 5 : inn ? 2 : f.at ? 2.3 : 1)); f.x += dx / d * u; f.z += dz / d * u; f.a = Math.atan2(dx, dz); move = 1;
        if (weit < 40) { const q = stoss(f.x, f.z, .16, home); if (q) { const e = Math.hypot(f.tx - q.x, f.tz - q.z); f.st = e > d - u * .3 ? (f.st || 0) + dt : 0; f.x = q.x; f.z = q.z; if (f.st > 1.2) { f.st = 0; if (!inn && !f.go) { f.at = 0; goal(w, p, f, v); } } } } } else if (!steht) { if (f.at === 1) f.a = Math.atan2(v.x - f.x, v.z - f.z); if (f.go && (f.w -= dt) < 0) { f.go = 0; goal(w, p, f, v); } else if (!inn && !f.at && (f.w -= dt) < 0) { f.w = 1 + Math.random() * 5; goal(w, p, f, v); } }
      if (fuss && p.id !== fuss.rede && weit < (fuss.platz || 1.05) && (fuss.auf ?? 1) > .9) { const ax = f.x - fuss.x, az = f.z - fuss.z, e = Math.hypot(ax, az) || .01, u = Math.min((fuss.platz || 1.05) - e, dt * 2.6); if (u > 0) { f.x += ax / e * u; f.z += az / e * u; const q = stoss(f.x, f.z, .16, home); if (q) { f.x = q.x; f.z = q.z; } } }
      const hide = inn && !f.go && d < 1; f.k += ((hide ? 0 : 1) - f.k) * Math.min(1, dt * 4); if (f.k < .04) { f.on = 0; continue; } f.on = 1;
      const a = Sim.age(w, p), s = f.k * (a < 16 ? .42 + a * .032 : a > 65 ? .86 : .95) * 1.08 * (fuss ? 1 + (KLEIN - 1) * (fuss.auf ?? 1) : 1), sings = f.at === 1 && !move, bob = calm ? 0 : move ? Math.abs(Math.sin(t * 7 * f.sp + f.ph)) * (fuss ? .035 : .1) : sings ? Math.abs(Math.sin(beat * .5)) * (k ? .05 : .13) * (fuss ? .5 : 1) : 0, sway = sings && !calm ? Math.sin(beat * .5 + (k ? f.x : 0)) * .13 : 0, y = Math.max(ground(f.x, f.z), -.1) + bob; f.y = y; f.s = s;
      let fa = f.a; if (fuss) { let t = (f.a - f.b) % 6.2832; if (t > Math.PI) t -= 6.2832; if (t < -Math.PI) t += 6.2832; fa = f.b += t * Math.min(1, dt * 7); }
      const cl = VCL[p.id % 5 || k ? v.c : ST ? 11 + (ST.a - 2) * 5 + (p.id / 5 | 0) % 5 : p.id % 7], king = p.id === v.lead && v.king, dicht = fuss && nah && weit < 22, lampe = dusky > .4 && a > 7 && (k ? p.id % 3 : p.id % 13 === 0 || f.at === 2);
      if (dicht) nah.person(p, { x: f.x, y, z: f.z, a: fa, s, k, alter: a, geht: move ? t * 7 * f.sp + f.ph : null, singt: sings, cl: k ? tmp.copy(cl).multiplyScalar(.42).lerp(NIGHTC, .25).clone() : cl, kapuze: p.z ? cl : cl.clone().multiplyScalar(.62), haut: (k ? SKIN1 : SKIN)[Sim.hash(p.f.length, p.f.charCodeAt(0), 3) * (k ? 4 : 5) | 0], haar: a > 60 ? HAIR[5] : HAIR[p.id % 5], redet: p.id === fuss.rede ? fuss.mund || 0 : 0, laune: p.id === fuss.rede ? fuss.laune || '' : '', licht: lampe, king, bob: bob * .6 + sway, weit, zeug: p.a > 1 ? FR.zeug(p.a, p.j) : undefined }, clock);
      M.body.put(f.x, y + .4 * s, f.z, fa, s, s, k ? tmp.copy(cl).multiplyScalar(.42).lerp(NIGHTC, .25) : cl, 0, bob * .6 + sway); M.head.put(f.x, y + .97 * s, f.z, fa, s, s, (k ? SKIN1 : SKIN)[Sim.hash(p.f.length, p.f.charCodeAt(0), 3) * (k ? 4 : 5) | 0]);
      if (k && !dicht) M.hood.put(f.x, y + 1.0 * s, f.z, fa, s, s, p.z ? cl : tmp.copy(cl).multiplyScalar(.62)); if (!k || king) M.hat.put(f.x, y + (k ? 1.16 : 1.0) * s, f.z, fa, s, king ? s * 1.9 : s, king ? GOLD : a > 60 ? HAIR[5] : HAIR[p.id % 5], dicht && !k ? -.3 : 0);
      if (p.a > 1 && a > 6 && !king) { const hf = HUTF[p.a]; tmp.copy(cl); if (hf) tmp.lerp(hf[0], hf[1]); FR.hut(p.a).put(f.x, y + 1.0 * s, f.z, fa, s, s, tmp, 0, bob * .6 + sway); }
      if (lampe) { const lx = f.x + Math.cos(fa) * .36 * s + Math.sin(fa) * .12, lz = f.z - Math.sin(fa) * .36 * s + Math.cos(fa) * .12, ly = y + .52 * s; M.lamp.put(lx, ly, lz, fa, s, s, k ? LAMP : LAMPW); small.put(lx, ly, lz, k ? MINT : WARM, .85 * f.k); }
    }
    for (const id of folk.keys()) if (!seen.has(id)) folk.delete(id);
    M.body.end(); M.head.end(); M.hat.end(); M.hood.end(); M.lamp.end(); FR.huete('end');
    const kv = w.v.filter(v => !v.k), hm = ST ? ST.tier : M.sheep; hm.start(); for (const s of flock) { const v = kv[s.i % (kv.length || 1)]; if (!v) break; if (s.v !== v.id || (s.w -= dt) < 0) { const a = Math.random() * 6.28, r = 8 + Math.random() * 5, x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (H(x, z) > .5) { s.tx = x; s.tz = z; if (s.v !== v.id) { s.x = x; s.z = z; } s.v = v.id; } s.w = 4 + Math.random() * 14; } const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz); if (d > .3 && n0) { s.x += dx / d * dt * (fuss ? .3 : .5); s.z += dz / d * dt * (fuss ? .3 : .5); s.a = Math.atan2(dx, dz); if (fuss) { const q = stoss(s.x, s.z, .25); if (q) { s.x = q.x; s.z = q.z; s.w = Math.min(s.w, .4); } } } if (H(s.x, s.z) > .1) hm.put(s.x, H(s.x, s.z), s.z, s.a, fuss ? .7 : 1); } hm.end();
  }

  // --- Kamera ---
  const cur = { x: 0, z: 0, yaw: .6, pitch: .72, dist: 88 }, tgt = { ...cur }; let follow = 0, sel = 0, warp = 0, settle = 0, regie = false;
  const ptr = new Map(); let moved = 0, pinch = 0, last = 0, api;
  const lim = () => { tgt.pitch = Math.max(regie ? .07 : .22, Math.min(1.35, tgt.pitch)); tgt.dist = Math.max(11, Math.min(150, tgt.dist)); const m = regie ? 95 : 46; tgt.x = Math.max(-m, Math.min(m, tgt.x)); tgt.z = Math.max(-m + 6, Math.min(m - 6, tgt.z)); };
  const pan = (dx, dy) => { const k = tgt.dist * .0011, c = Math.cos(tgt.yaw), s = Math.sin(tgt.yaw); tgt.x -= (dx * c + dy * s) * k; tgt.z -= (dy * c - dx * s) * k; follow = 0; };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) moved = 0; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) tgt.dist *= pinch / d; pinch = d; pan(dx * .5, dy * .5); }
    else if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { tgt.yaw -= dx * .006; tgt.pitch += dy * .005; } lim();
  });
  const up = e => { const had = ptr.delete(e.pointerId); if (had && !ptr.size && moved < 9 && e.type === 'pointerup') { const r = canvas.getBoundingClientRect(); pickAt(e.clientX - r.left, e.clientY - r.top); } pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); tgt.dist *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .0022); lim(); }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (k) pan(-k[0], -k[1]); else if (e.key === '+') tgt.dist *= .85; else if (e.key === '-') tgt.dist *= 1.18; else return; e.preventDefault(); lim(); });
  let welle = null, treibt = false; // die Flasche, die gerade unterwegs ist, und die, die im Konzert auf dem Meer treibt
  const v3 = new T.Vector3(); let cw = 1, chh = 1, weit = [34, 56]; // Blickwinkel von oben und zu Fuß
  // Bild so groß wie sein Rahmen. k: eine zweite Kamera, die dasselbe Fenster benutzt
  function passe(k) {
    const r = canvas.parentElement.getBoundingClientRect(); if (Math.abs(r.width - cw) > .5 || Math.abs(r.height - chh) > .5) { cw = r.width; chh = r.height; R.setSize(cw, chh, false); cam.aspect = cw / chh; weit = [cam.aspect < 1 ? 44 : 34, cam.aspect < 1 ? 72 : cam.aspect < 1.5 ? 62 : 56]; cam.fov = weit[fuss ? 1 : 0]; cam.updateProjectionMatrix(); }
    if (k && Math.abs(k.aspect - cw / chh) > 1e-4) { k.aspect = cw / chh; k.updateProjectionMatrix(); } return { w: cw, h: chh };
  }
  let see0 = null; const hochsee = () => see0 || (see0 = createHochsee({ T, R, merge, box, cone, cyl, ico, lam, vc, C, VC, FR, passe, HAUS: { k: M.wall.m.geometry, d: M.roof.m.geometry.clone().translate(0, 1, 0), dm: M.roof.m.material, f: M.win.m.geometry, baum: [M.pine.m.geometry, merge([[cyl(.1, .17, 1.3, 5), '#6b4a34', 0, .5, 0], [ico(.8), '#5a9c4e', 0, 1.85, 0], [ico(.55), '#4f8f46', .5, 1.5, .2], [ico(.5), '#66a858', -.45, 1.55, -.2]])] } }));
  const project = (x, y, z) => { v3.set(x, y, z).project(cam); return { x: (v3.x + 1) / 2 * cw, y: (1 - v3.y) / 2 * chh, ok: v3.z < 1 }; };
  function pickAt(x, y) { let best = 0, bd = 26; for (const [id, f] of folk) { if (!f.on) continue; const q = project(f.x, f.y + .6, f.z), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = id; } } if (!best && api.onFund) { let f = null; bd = 30; for (const t of W.th) { const q = project(t.x, H(t.x, t.z) + .4, t.z), d = Math.hypot(q.x - x, q.y - y); if (q.ok && d < bd) { bd = d; f = t; } } if (f) return api.onFund(f); } api.onPick && api.onPick(best); }

  // --- Licht über den Tag ---
  const SK = [[0, '#13243f', '#5f7fb5', .26, .42], [.2, '#1d3152', '#6f8cc0', .28, .42], [.27, '#e8a08a', '#ffb48a', .75, .55], [.36, '#a9dbe0', '#fff0d0', 1.0, .68], [.62, '#9bd6e2', '#fff4dc', 1.05, .7], [.74, '#f0a071', '#ff9a5e', .85, .55], [.81, '#6b4a78', '#b57a9a', .4, .45], [.88, '#13243f', '#5f7fb5', .26, .42], [1, '#13243f', '#5f7fb5', .26, .42]].map(k => [k[0], C(k[1]), C(k[2]), k[3], k[4]]);
  const fx = { storm: 0, sx: 0, sz: 0, ecl: 0, flash: 0 }; let tod = .3, clock = 0, night = 0, dark = 0, lit = 0; const awake = [1, 0], voice = [1, 0], step = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  function light(dt) {
    let i = 0; while (i < SK.length - 2 && SK[i + 1][0] < tod) i++; const a = SK[i], b = SK[i + 1], k = Math.max(0, Math.min(1, (tod - a[0]) / (b[0] - a[0])));
    dark = Math.min(1, Math.max(0, fx.ecl > 0 ? Math.min(fx.ecl / 1.5, (11 - fx.ecl) / 2, 1) : 0)); const st = Math.min(1, fx.storm / 2), two = W && W.vk ? 1 : 0;
    scene.background.copy(a[1]).lerp(b[1], k); if (ST) scene.background.lerp(ST.himmel, ST.neigt * (1 - lit * .88)); scene.background.lerp(tmp.copy(SK[0][1]), dark * .92).lerp(C('#3d5560'), st * .75); scene.fog.color.copy(scene.background);
    sun.color.copy(a[2]).lerp(b[2], k).lerp(SK[0][2], dark); sun.intensity = (a[3] + (b[3] - a[3]) * k) * (1 - dark * .75) * (1 - st * .6) + fx.flash; hemi.intensity = (a[4] + (b[4] - a[4]) * k) * (1 - dark * .45) * (1 - st * .3) + (two * .1) * lit;
    hemi.color.copy(scene.background).lerp(C('#ffffff'), .55);
    const day = tod > .23 && tod < .85, u = day ? (tod - .23) / .62 : ((tod + (tod < .5 ? 1 : 0)) - .85) / .38, ang = Math.PI * (.08 + u * .84), ox = Math.cos(ang), oy = Math.sin(ang);
    sun.position.set(ox * 90 + 10, Math.max(24, oy * 90), 48); if (fuss) { sun.position.x += fuss.x; sun.position.z += fuss.z; sun.target.position.set(fuss.x, 0, fuss.z); } orb.position.set(ox * 260, oy * 150 + 4, -300); orb.material.color.copy(day ? (dark > .5 ? C('#0b1220') : C('#fff3c4')) : C('#e9eef5'));
    night = Math.max(tod < .25 ? 1 : tod > .82 ? 1 : 0, dark > .6 ? .9 : 0); lit = Math.max(dark, tod < .24 || tod > .8 ? 1 : tod > .74 ? (tod - .74) / .06 : tod < .29 ? (.29 - tod) / .05 : 0);
    // Strandleute sind von der Morgen- bis zur Abenddämmerung wach, Schummerlinge andersherum, bei einer Finsternis tauschen sie
    awake[0] = tod > .22 && tod < .85 && dark < .6 ? 1 : 0; awake[1] = tod > .735 || tod < .285 || dark > .6 ? 1 : 0;
    const v0 = Math.min(step(tod, .2, .27), step(-tod, -.86, -.8)) * (1 - dark), v1 = Math.max(dark, step(tod, .74, .84), step(-tod, -.28, -.22)); voice[0] += (v0 - voice[0]) * Math.min(1, dt * 1.5); voice[1] += (v1 - voice[1]) * Math.min(1, dt * 1.5);
    const late = two * Math.max(step(tod, .86, .93), step(-tod, -.22, -.14)); // spät brennt bei den Strandleuten nur noch ein Nachtlicht
    glowMat.color.copy(C('#31453f')).lerp(C('#ffc861'), lit * (1 - late * .62)); mint.color.copy(C('#5b7f7b')).lerp(C('#a4f7de'), lit); keyMat.color.copy(C('#4a6a68')).lerp(C('#a4f7de'), Math.max(lit * .8, ajar)); stars.material.opacity = Math.max(0, lit * .9 - st); stars.visible = lit > .05;
    fair = !!(W && W.vk && W.vk.mk && !W.vk.war) && (tod > .74 && tod < .855 || tod > .215 && tod < .285) && dark < .3;
    // Die Tür: verschlossen, bis sie einmal aufgeht. Danach steht sie nachts offen und tagsüber zu, weil drinnen jemand schläft
    const goalA = two ? awake[1] ? arr > 0 ? 1 : .72 : .02 : 0; ajar += (goalA - ajar) * Math.min(1, dt * (arr > 0 ? .55 : .9)); leaves[0].rotation.y = -ajar * 1.95; leaves[1].rotation.y = ajar * 1.95; glowIn.color.copy(C('#0a0912')).lerp(C('#b9fff0'), Math.min(1, ajar * 1.25));
    if (ajar > .04) { const c = Math.cos(G.a), d = Math.sin(G.a); big.put(G.fx + c * .4, G.y + 1.7, G.fz + d * .4, MINT, ajar * (.35 + lit * .5)); big.put(G.fx + c * 2, G.y + .8, G.fz + d * 2, MINT, ajar * .3 * lit); }
    if (lit > .03) for (const g of glows) big.put(g.x, g.y, g.z, g.k === 3 || g.w ? WARM : MINT, lit * (g.w || (g.k === 3 ? (fair ? .8 : .2) : .3 * g.k))); if (lit > .1 && W) for (const v of W.v) if (!v.k && spots[v.id] && (!ST || ST.feuer)) big.put(v.x, spots[v.id].y + .9, v.z, WARM, lit * .42 * (1 - late * .5) * (fx.storm < 1 ? 1 : 0));
    if (vulk) { big.put(vulk.x, vulk.y + 1.2, vulk.z, FEUER, .22 + lit * .62); if (lit > .1) for (let i = 0; i < 4; i++) big.put(vulk.x + Math.sin(i * 1.6) * 1.8, vulk.y + 3 + i * 1.7, vulk.z + Math.cos(i * 1.6) * 1.8, FEUER, lit * (.3 - i * .06)); }
    if (ST && ST.mal && ST.mal.licht && mal[0]) { const q = mal[0], y = q.y + ST.mal.licht; big.put(q.x + .45, y, q.z, WARM, .3 + lit * .7); FR.strahl(q, y, calm ? 1 : clock, .1 + lit * .42); } // das Licht dreht sich, sehen kann es niemand
  }

  api = {
    onPick: null, onFund: null, setWorld(w, same) { if (same) { W = w; spots = {}; dirty = ''; if (!w.vk) known = false; } else buildLand(w); }, project,
    get center() { return { x: cur.x, z: cur.z }; }, get night() { return night; }, get voice() { return voice; }, get lit() { return lit; }, get storming() { return Math.min(1, fx.storm / 3); }, get dist() { return cur.dist; }, get gate() { return G; }, get arriving() { return arr > 0; }, get touching() { return ptr.size > 0; }, get tod() { return tod; },
    // Wie nah man einem Dorf ist, 0 bis 1: Entfernung der Kamera und Abstand zur Bildmitte
    near(v) { return Math.max(.15, step(-cur.dist, -96, -30)) * Math.max(0, Math.min(1, 1.25 - Math.hypot(v.x - cur.x, v.z - cur.z) / (9 + cur.dist * .3))); },
    sing(id, ms = 500) { if (chor.id !== id) chor = { id, ms, n: chor.n + 1 }; else chor.ms = ms; }, get folk() { return folk; },
    fly(x, z, d = 34, yaw = null, pitch = null) { follow = 0; tgt.x = x; tgt.z = z; tgt.dist = d; if (yaw !== null) { let t = (yaw - cur.yaw) % 6.2832; if (t > Math.PI) t -= 6.2832; if (t < -Math.PI) t += 6.2832; tgt.yaw = cur.yaw + t; } if (pitch !== null) tgt.pitch = pitch; if (calm) Object.assign(cur, tgt); lim(); },
    // Ein Dorf am Berg zeigt man von der Talseite, sonst steht der Gipfel im Bild
    look(v, d = 36, p = null) { const m = Sim.peak(W.seed), k = Math.hypot(v.x - m.x, v.z - m.z) < 19; if (!k) return this.fly(v.x, v.z, d, null, p); const want = Math.PI / 2 - Math.atan2(v.z - m.z, v.x - m.x); let t = (cur.yaw - want) % 6.2832; if (t > Math.PI) t -= 6.2832; if (t < -Math.PI) t += 6.2832; this.fly(v.x, v.z, d, Math.abs(t) > 1 ? want + Math.sign(t) * .9 : null, p); },
    zoom(f) { tgt.dist *= f; lim(); }, // Konzert: Die Kamera gleitet, die Uhrzeit bestimmt das Programm, die Leute leben weiter
    set regie(x) { regie = x; settle = 0; warp = 0; lim(); }, zeit(t) { warp = t; }, treib(yaw, nah) { if (calm || ptr.size) return; tgt.yaw += yaw; tgt.dist = Math.max(17, tgt.dist * nah); lim(); },
    meer(abend) { // vom Ufer hinaus aufs offene Wasser, dorthin, wo die Sonne auf- oder untergeht
      const a = Math.atan2(-300, abend ? -235 : 245), c = Math.cos(a), s = Math.sin(a); let r = 70; while (r > 8 && H(c * r, s * r) < -.25) r--; this.fly(c * (r + 21), s * (r + 21), 17.5, Math.atan2(-c, -s), .07); },
    schnitt(t) { tod = t; warp = 0; Object.assign(cur, tgt); }, // harter Schnitt: sofort dort und sofort diese Tageszeit
    dreh(d, yaw) { this.fly(tgt.x, tgt.z, d, tgt.yaw + yaw); }, // dieselbe Stelle, anderer Blickwinkel
    home() { follow = 0; Object.assign(tgt, { x: 0, z: 0, dist: 92, pitch: .72 }); },
    select(id, go) { sel = id; if (go && folk.get(id)) { follow = id; tgt.dist = Math.min(tgt.dist, 22); } if (!id) follow = 0; },
    // Zu Fuß: o = { x, y, z, yaw, pitch, wank, rede, mund, laune } gehört dem Landgang und wird jedes Bild gelesen. null: zurück in den Himmel
    geh(o) {
      const da = !!fuss; fuss = o; if (!!o === da) return; if (o && !nah) nah = createNah({ T, scene, Many, Glow, merge, box, cone, cyl, ico, lam, C, vc });
      if (nah) nah.zeig(!!o); deco = null; dirty = ''; paintAt = -9; cw = 0; ring.visible = false; luft = -1; linse(o ? o.auf ?? 1 : 0); cam.near = o ? .06 : 1; cam.rotation.order = o ? 'YXZ' : 'XYZ';
      sun.shadow.normalBias = o ? .025 : .06; sun.shadow.bias = o ? -.0004 : -.0006; if (!o) { sun.target.position.set(0, 0, 0); for (const f of folk.values()) f.wach = f.gr = 0; }
    },
    get tueren() { return tueren; }, get kamera() { return cam; }, get kahn() { return nah && nah.kahn; }, get flock() { return flock; }, get spots() { return spots; }, get fair() { return fair; }, get stil() { return ST; }, get mal() { return mal; }, boden: (x, z) => ground(x, z), stoss, heim: (v, p) => heim(W, v, p),
    weck(id, x, z, a) { const f = folk.get(id); if (!f) return null; f.wach = 40; f.x = f.tx = x; f.z = f.tz = z; f.a = f.b = a; f.at = 0; f.go = 0; f.w = 30; f.hold = 0; f.gc = -1; return f; }, // jemand kommt an die Tür
    wohin(x, y) { // Punkt auf dem Boden unter einer Stelle des Bildes
      const o = cam.position, d = new T.Vector3(x / cw * 2 - 1, 1 - y / chh * 2, .5).unproject(cam).sub(o).normalize(); for (let t = .3; t < 45; t += t < 8 ? .12 : .4) { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; if (py < ground(px, pz)) return { x: px, z: pz, d: t }; } return null; },
    get lage() { const y0 = Math.max(0, H(cur.x, cur.z)) * .8, c = Math.cos(cur.pitch); return { x: cur.x + Math.sin(cur.yaw) * c * cur.dist, y: Math.max(y0 + Math.sin(cur.pitch) * cur.dist, 2), z: cur.z + Math.cos(cur.yaw) * c * cur.dist, yaw: cur.yaw, pitch: -Math.atan2(Math.sin(cur.pitch) * cur.dist - 1, c * cur.dist) }; }, // wo die Kamera im Himmel steht
    stell(x, z, yaw, pitch, dist) { follow = 0; Object.assign(tgt, { x, z, yaw, pitch, dist }); lim(); Object.assign(cur, tgt); },
    hochsee, // die Überfahrt zu anderen Inseln, eigene Bühne in hochsee.js
    treibgut(x) { treibt = !!x; }, // im Konzert: eine Flasche schaukelt auf dem offenen Meer, genau vor der Kamera
    anspuelen(t, v) { const a = Math.atan2(t.z - v.z, t.x - v.x); let r = 6; while (r < 24 && H(t.x + Math.cos(a) * r, t.z + Math.sin(a) * r) > -.5) r++; welle = calm ? null : { fl: t.fl, x: t.x + Math.cos(a) * (r + 7), z: t.z + Math.sin(a) * (r + 7), t: 0, d: 7.5 }; },
    storm(x, z) { fx.storm = 12; fx.sx = x; fx.sz = z; }, ruhe() { fx.storm = Math.min(fx.storm, 1); }, door(d = 21) { this.fly(G.x + Math.cos(G.a) * 2.6, G.z + Math.sin(G.a) * 2.6, d, Math.PI / 2 - G.a + .42, .34); }, // Im Zeitraffer zur Nacht oder zum Tag
    skip() { warp = lit > .5 ? .32 : .9; settle = 9; }, eclipse() { fx.ecl = 11; if (tod < .3 || tod > .7) tod = .42; }, setTod(v) { tod = v; },
    frame(w, dt, frac, speed) {
      clock += dt; passe(); if (fuss) { const f = weit[0] + (weit[1] - weit[0]) * (fuss.auf ?? 1); if (Math.abs(f - cam.fov) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } }
      if (w.vk && !known) { known = true; if (w.t - w.vk.t < 4) { arr = 26; if (lit < .9 || tod > .97 || tod < .5) tod = .85; } else spots = {}; } if (arr > 0) arr -= dt; if (warp) { const d = (warp - tod + 1) % 1; if (d < .012 || d > .985) warp = 0; else tod = (tod + Math.min(d, dt * (regie ? .09 : .2))) % 1; } settle = regie ? 9 : Math.max(0, settle - dt); // nur wer live dabei ist, sieht den Lichterzug
      if (speed) tod = (tod + dt * (fuss ? fuss.rede ? 0 : .3 : 1) / (arr > 0 ? 260 : tod > .84 || tod < .2 ? w.vk ? 102 : 50 : tod > .74 || tod < .29 ? w.vk ? 150 : 95 : 104)) % 1; fx.storm = Math.max(0, fx.storm - dt); fx.ecl = Math.max(0, fx.ecl - dt); fx.flash *= .86; if (fx.storm > 2 && !calm && Math.random() < dt * .35) fx.flash = .7;
      if (fuss) linse(fuss.auf ?? 1); light(dt); layout(w); const mo = (w.t % 12) + frac; if (Math.abs(mo - paintAt) > (speed > 2 ? .9 : .3)) { paintAt = mo; paint(mo); }
      if (fuss) nah.start(); people(w, speed ? dt * (speed > 2 ? 2 : speed > .5 ? 1.5 : 1) : settle ? dt : 0, clock); small.end(); big.end();
      const pa = sea.geometry.attributes.position, amp = .07 + Math.min(1, fx.storm / 3) * .3; if (!calm) { for (let i = 0; i < pa.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; pa.array[i * 3 + 1] = Math.sin(x * .5 + clock * .9) * amp + Math.cos(z * .6 + clock * .7) * amp; if (x * x + z * z > 3900) pa.array[i * 3 + 1] = 0; } pa.needsUpdate = true; }
      M.flame.start(); M.gem.start(); for (const v of w.v) { const s = spots[v.id]; if (!s) continue; const k = .8 + Math.sin(clock * 9 + v.id) * .15; if (fx.storm < 1 && !v.k && (!ST || ST.feuer)) { M.flame.put(v.x, s.y + .5, v.z, clock * 2.3, .95, k * 1.15); M.flame.put(v.x, s.y + .42, v.z, 2 - clock * 1.7, 1.2, .5 + Math.sin(clock * 13 + v.id) * .1); } if (s.shrine) M.gem.put(s.shrine.x, s.shrine.y + 1.15 + Math.sin(clock * 1.4) * .12, s.shrine.z, clock * .6, 1.25); } for (const t of w.th) if (!t.fl) M.gem.put(t.x, H(t.x, t.z) + (fuss ? .78 : .95) + Math.sin(clock * 1.7 + t.x) * .08 * (fuss ? .4 : 1), t.z, clock * .5, fuss ? .55 : .9); M.flame.end(); M.gem.end();
      M.bottle.start(); for (const t of w.th) if (t.fl) { // Flaschen liegen schräg im Sand. Eine, die gerade kommt, schaukelt vom offenen Wasser herein
        const h = H(t.x, t.z), a = t.fl * 1.7, u = welle && welle.fl === t.fl ? Math.min(1, welle.t / welle.d) : 1, e = u * u * (3 - 2 * u); if (u >= 1) { M.bottle.put(t.x, h + (fuss ? .09 : .17), t.z, a, fuss ? .5 : 1.05, fuss ? .5 : 1.05, null, 1.18, 0); if (lit > .1) small.put(t.x, h + .45, t.z, MINT, lit * .5); continue; }
        const x = welle.x + (t.x - welle.x) * e, z = welle.z + (t.z - welle.z) * e, y = Math.max(H(x, z) + .12, .06 + Math.sin(clock * 2.1) * .07); M.bottle.put(x, y, z, a + Math.sin(clock * .9) * .5, 1.05, 1.05, null, .7 + Math.sin(clock * 1.7) * .3, Math.sin(clock * 2.3) * .22); }
      if (vulk) FR.vulkan(vulk, vulk.y, clock, true, calm);
      if (treibt) { const x = cur.x + Math.sin(clock * .21) * 1.6, z = cur.z + Math.cos(clock * .17) * 1.6; if (H(x, z) < -.2) M.bottle.put(x, .16 + (calm ? 0 : Math.sin(clock * 1.9) * .1), z, clock * .16, 1.5, 1.5, null, .62 + (calm ? 0 : Math.sin(clock * 1.3) * .32), calm ? 0 : Math.sin(clock * 1.9 + .6) * .26); } M.bottle.end(); if (welle && (welle.t += dt) > welle.d) welle = null;
      M.bat.start(); if (lit > .6 && !calm) { const kv = w.v.filter(v => v.k); for (let i = 0; i < Math.min(12, kv.length * 5); i++) { const v = kv[i % kv.length], a = clock * (.5 + i % 4 * .13) * (i % 2 ? 1 : -1) + i * 1.9, q = 3.5 + i % 5 * 1.3 + Math.sin(clock * .7 + i) * 1.2; M.bat.put(v.x + Math.cos(a) * q, (spots[v.id] ? spots[v.id].y : 3) + 4 + i % 3 * .9 + Math.sin(clock * 2.1 + i) * .6, v.z + Math.sin(a) * q, -a + (i % 2 ? 0 : 3.14), .62, .62 * (1 + Math.sin(clock * 19 + i) * .9), null, 0, Math.sin(clock * 1.3 + i) * .4); } } M.bat.end();
      M.gull.start(); for (let i = 0; i < (lit > .5 && w.vk ? 0 : 9); i++) { const a = clock * .12 * (i % 2 ? 1 : -1) + i * 2.1, q = 20 + i * 3.4; M.gull.put(Math.cos(a) * q, 9 + i % 4 * 2 + Math.sin(clock + i), Math.sin(a) * q, -a + (i % 2 ? 0 : 3.14), .75, .75, null, 0, Math.sin(clock * .8 + i) * .3); } M.gull.end();
      M.cloud.start(); for (let i = 0; i < (fuss || cur.dist > 62 && !(regie && cur.pitch > .4) ? 8 : 0); i++) { const x = ((i * 41 + clock * (.5 + i % 3 * .2)) % 210) - 105; M.cloud.put(x, 23 + i % 3 * 4, (i * 53 % 130) - 78, i, .9 + i % 3 * .45, .7); } M.cloud.end();
      rain.visible = fx.storm > .3; if (rain.visible) { drops.forEach((q, i) => { q[1] -= dt * 34; if (q[1] < 0) q[1] += 22; const x = fx.sx + q[0], y = q[1], z = fx.sz + q[2], j = i * 6; rainPos[j] = x; rainPos[j + 1] = y; rainPos[j + 2] = z; rainPos[j + 3] = x + .22; rainPos[j + 4] = y + .95; rainPos[j + 5] = z; }); rainGeo.attributes.position.needsUpdate = true; }
      const f = folk.get(sel); ring.visible = !!(f && f.on) && !fuss; if (ring.visible) ring.position.set(f.x, f.y + .12, f.z); if (follow && f) { tgt.x = f.x; tgt.z = f.z; }
      const e = 1 - Math.exp(-dt * (regie && !ptr.size ? 1.1 : 4)); for (const k in cur) cur[k] += (tgt[k] - cur[k]) * e;
      const y0 = Math.max(0, H(cur.x, cur.z)) * .8, cp = Math.cos(cur.pitch); cam.position.set(cur.x + Math.sin(cur.yaw) * cp * cur.dist, y0 + Math.sin(cur.pitch) * cur.dist, cur.z + Math.cos(cur.yaw) * cp * cur.dist); cam.position.y = Math.max(cam.position.y, H(cam.position.x, cam.position.z) + 2); cam.lookAt(cur.x, y0 + 1, cur.z);
      if (fuss) { cam.position.set(fuss.x, fuss.y, fuss.z); cam.rotation.set(fuss.pitch, fuss.yaw, fuss.wank || 0); nah.end(w, dt, clock, { x: fuss.x, y: fuss.y, z: fuss.z, auf: fuss.auf ?? 1, himmel: scene.background, H, ground, zeit, lit, storm: fx.storm, tueren, zellen, frei: (x, z) => !stoss(x, z, .1), calm, seed: w.seed, spots }); if (fx.storm > .3) { fx.sx = fuss.x; fx.sz = fuss.z; } }
      R.render(scene, cam);
    }
  };
  return api;
}
// Dorffarben: 0 bis 6 Strandleute, 7 bis 10 Schummerlinge, danach je fünf für die Völker 2 bis 7
createView.COLORS = ['#d92b3a', '#f2b632', '#2f6fb0', '#e9e4d4', '#e07a3f', '#7a4b94', '#2f9e8f', '#4a63b8', '#2a9d94', '#b0559a', '#7f8fb3',
  '#c8643c', '#d9a441', '#4f8f7f', '#8c3b2e', '#6d6a78', '#e8556d', '#5fa8d3', '#f0c05a', '#8f7cc0', '#5aa58c', '#e2b72f', '#e2703a', '#3f7f8c', '#8fa3a6', '#b5485d',
  '#2c3e63', '#e5533c', '#8a6fb0', '#e0b23a', '#3c8a6b', '#d98e5f', '#4fa39a', '#c9657b', '#d9b24a', '#6d86b8', '#b8424c', '#3f6fa3', '#d4a63f', '#5f9468', '#8b6fa6'];
