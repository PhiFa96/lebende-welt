// Fragt auf jeder Insel viele Leute nach allem und sucht Lücken im Text. node pruefung/logik/reden.js [JAHRE] [SEED] [zeig]
const path = require('path'), D = path.join(__dirname, '..', '..'); for (const [n, f] of [['Song', 'song'], ['Voelker', 'voelker'], ['Fern', 'fern']]) globalThis[n] = require(path.join(D, f + '.js')); globalThis.Sim = require(path.join(D, 'sim.js'));
globalThis.localStorage = { getItem: () => null, setItem() { } }; globalThis.window = {}; globalThis.document = { getElementById: () => ({ addEventListener() { }, style: {}, classList: { add() { }, remove() { }, toggle() { } }, setAttribute() { }, append() { } }), body: { classList: { add() { }, remove() { }, toggle() { } } }, addEventListener() { } };
const fs = require('fs'), vm = require('vm'); vm.runInThisContext(fs.readFileSync(path.join(D, 'rede.js'), 'utf8').replace(/^const createRede/m, 'var createRede'));
const S = Sim, jahre = +process.argv[2] || 70, seed = +process.argv[3] || 5, zeig = process.argv[4] === 'zeig', R = createRede({ el: () => ({ append() { }, firstChild: {} }), snd: null, calm: true, face: () => ({}), merke() { }, zu() { } });
const WAS = ['', 'eigen', 'abschied', 'mich', 'danke', 'hallo', 'feind', 'volk', 'meer', 'wer', 'regent', 'flasche', 'lied', 'familie', 'liebe', 'freund', 'glaube', 'brauch', 'himmel', 'tod', 'alter', 'essen', 'wetter', 'traum', 'glueck', 'geschichte', 'sinn'];
const KAPUTT = /undefined|NaN|\[object|\{[a-z]\}|(?<!ob )null |  |\.\.(?!\.)|„“|\bseit null\b/, DU = /(^|[^a-zäöüß])(du|dich|dir|dein\w*|bist|hast)([^a-zäöüß]|$)/i; let schlecht = 0, zahl = 0;
for (const a of [0, 2, 3, 4, 5, 6, 7]) {
  const w = a ? S.create(seed * 100 + a, Voelker[a].insel[seed % 10], a) : S.begin(seed * 100); for (let i = 0; i < jahre * 12; i++) S.tick(w);
  const leute = S.living(w), fremde = leute.slice(0, 2); if (a) { delete fremde[0].a; fremde[0].x = 1; } // jemand, der von zu Hause hergezogen ist
  const andere = [2, 5].filter(q => q !== a).map(q => ({ n: Voelker[q].insel[1], V: Voelker[q] })), arten = new Map();
  for (const [j, p] of leute.entries()) {
    const da = j % 5 === 1, F = R.wissen(w, p, { n: 'Ada', geweckt: j % 7 === 3, meer: j % 2 ? andere : [], ...(da ? { da: { y: S.year(w.t) - 3 * (j % 4), f: 'Warum ist das Wasser nass?' } } : {}) }); if (j % 11 === 4) F.sage = { s: { h: { n: 'Ada' } }, dg: j % 5, ver: [{ x: 'Ada kam im Boot.' }] };
    const sag = (k, t) => { zahl++; const x = Array.isArray(t) ? t[1] : t; if (!x || KAPUTT.test(x)) { schlecht++; console.log('LÜCKE', a, p.n, k, '→', x); } if (p.a === 3 && DU.test(x)) { schlecht++; console.log('DUZT', p.n, k, '→', x); } (arten.get(k) || arten.set(k, new Set()).get(k)).add(x); };
    sag('gruss', R.gruss(F)); if (F.a >= 5) for (const k of WAS) { sag(k || 'nichts', R.selbst(F, k)); sag(k || 'nichts', R.selbst(F, k)); } const r = R.rolle(F).replace(/\n+/g, ' '); if (!r || KAPUTT.test(r)) { schlecht++; console.log('ROLLE', a, p.n, JSON.stringify(r.match(new RegExp('.{0,60}(' + KAPUTT.source + ').{0,60}')) || r).slice(0, 260)); } if (zeig && j === 5) console.log(R.rolle(F));
  }
  if (zeig) for (const [k, t] of arten) console.log(a, k, '|', [...t].slice(0, 3).join(' ‖ '));
  console.log(a, a ? Voelker[a].volk : 'Heimat', leute.length, 'Leute, verschiedene Antworten', [...arten.values()].reduce((s, t) => s + t.size, 0));
}
console.log(schlecht ? `SCHLECHT ${schlecht}` : 'gut', 'von', zahl, 'Antworten'); process.exitCode = schlecht ? 1 : 0;
