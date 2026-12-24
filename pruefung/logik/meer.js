// Das Meer im Zeitraffer: Heimat und entdeckte Inseln leben zusammen weiter, Schiffe fahren. Geprüft werden Sätze, Spielstandgröße und ob Welten ganz bleiben.
// Aufruf: node pruefung/logik/meer.js [SEED] [JAHRE] [zeig]
const S = require('../../sim.js'), M = require('../../meer.js'), Song = require('../../song.js'), zlib = require('zlib');
const seed = +process.argv[2] || 7, JAHRE = +process.argv[3] || 200, zeig = process.argv[4] === 'zeig'; let fehler = 0; const sagt = (...x) => { if (fehler++ < 30) console.log('FEHLER', ...x); };
const t0 = Date.now(), heim = S.begin(seed, 'Heimat'); let m = M.neu(heim); const welt = { [M.HEIM]: heim }, schlaf = {}, packt = o => zlib.gzipSync(JSON.stringify(o)).length * 4 / 3;
const text = (x, wo) => { if (/undefined|NaN|\[object|\{[a-zA-Z]+\}| {2}|\.\.(?!\.)|„“|(?<!ob )null /.test(x)) sagt(wo, x); }; // „ob null schon eine Zahl ist“ ist bei den Dreizehnern ein ernstes Thema
function ganz(w, wo) { // jeder Verweis zeigt auf jemanden, den es gibt
  for (const p of S.living(w)) { if (!S.vill(w, p.v)) sagt(wo, 'Person ohne Dorf', p.n); if (p.pa && !w.p[p.pa]) sagt(wo, 'Ehe mit niemandem', p.n); if (!Number.isFinite(p.b) || !p.n || !p.f) sagt(wo, 'Person unvollständig', JSON.stringify(p).slice(0, 160)); if (p.x) text(p.x, wo); }
  for (const v of w.v) { if (v.lead && w.p[v.lead] && w.p[v.lead].v !== v.id) sagt(wo, 'Oberhaupt wohnt woanders', v.n); if (v.mu) { const c = Song.cur(v.mu); text(c.c + ' ' + c.t, wo + ' Lied'); const P = Song.perform(v.mu, c, {}); if (P.ev.some(e => !Number.isFinite(e.m) || !Number.isFinite(e.t))) sagt(wo, 'Lied unspielbar', v.n); } if (v.mu.fl && !S.flasche(w, v.mu.fl)) sagt(wo, 'Flasche ohne Eintrag'); v.cu.forEach(c => text(c.x, wo)); }
  for (const l of w.leg) l.ver.forEach(q => text(q.x + ' ' + q.c, wo + ' Legende')); w.log.forEach(e => text(e.x, wo + ' ' + e.k)); }
const arten = {};
function besuche(id) { const k = m.k[id]; let w = schlaf[id] ? JSON.parse(schlaf[id]) : M.geburt(m, id); const a = Date.now(); let n = 0; while (!M.nachholen(m, id, w, 6)) n++; const erst = M.entdecke(m, id, w); console.log(`Jahr ${S.year(m.t)}: ${erst ? 'entdeckt' : 'besucht '} ${k.n} (Volk ${k.a}, dort Jahr ${S.year(w.t)}, ${S.living(w).length} Leute, ${Date.now() - a} ms in ${n + 1} Stücken)`); welt[id] = w; }
function verlasse(id) { M.schlafe(m, id, welt[id]); schlaf[id] = JSON.stringify(welt[id]); delete welt[id]; }
const F = require('../../flasche.js'), fs = require('fs'), noten = __dirname + '/../noten/';
async function wurf(datei) { const D = await F.oeffne(fs.readFileSync(noten + datei + '.musicxml'), datei), A = F.ausschnitt(D, D.beste), o = F.original(D, { si: D.beste, von: A.von, bis: A.bis }), v = heim.v[0], d = F.dorf(o, S.k01(v)); const r = S.fate(heim, 'flasche', { v: v.id, f: { n: D.titel, a: D.von || 'jemandem', o, v: d.v, t: d.t, r: o.r } }); console.log(r ? 'Flasche geworfen: ' + D.titel : 'keine Flasche'); }
(async () => {
for (let i = 1; i <= JAHRE * 12; i++) {
  M.monat(m, welt); const da = Object.keys(welt).find(x => x !== M.HEIM);
  if (i === 24) await wurf(['triole', 'schaukel', 'fuenf', 'sieben', 'klarinette'][seed % 5]);
  if (i % 60 === 30 && !da) { const ziel = Object.keys(m.k).filter(x => x !== M.HEIM && !m.k[x].leer).sort((a, b) => (m.k[a].tv || 0) - (m.k[b].tv || 0))[0]; if (ziel) besuche(ziel); }
  if (i % 60 === 48 && da) verlasse(da);
}
ganz(heim, 'Heimat'); for (const id in schlaf) ganz(JSON.parse(schlaf[id]), m.k[id].n); for (const id in welt) ganz(welt[id], m.k[id].n);
m.log.forEach(e => { text(e.x, 'See'); arten[e.k || 'fahrt'] = (arten[e.k || 'fahrt'] || 0) + 1; });
for (const id in m.k) if (!m.k[id].leer && !m.k[id].n) sagt('Insel ohne Namen', id);
console.log(`\n${JAHRE} Jahre in ${Date.now() - t0} ms. Bekannt: ${Object.keys(m.k).length} Inseln, davon ${Object.values(m.k).filter(k => k.s && !k.leer).length} gesehen. Routen: ${Object.values(m.w).map(r => `${m.k[r.a].n}–${m.k[r.b].n}: ${(M.lage(r) || {}).t} ${r.f} (${r.n})`).join('; ')}`);
console.log('Seetagebuch nach Art:', JSON.stringify(arten)); console.log(`Meer gepackt ${Math.round(packt(m) / 1024)} KB, roh ${Math.round(JSON.stringify(m).length / 1024)} KB. Größte Insel gepackt ${Math.round(Math.max(...Object.values(schlaf).map(s => packt(JSON.parse(s)))) / 1024)} KB, Heimat ${Math.round(packt(heim) / 1024)} KB. Wartende Schiffe: ${m.s.length}`);
const sch = heim.log.filter(e => e.k === 'schiff'); console.log(`In der Heimat ${sch.length} Einträge über Schiffe, Fremde dort: ${S.living(heim).filter(p => p.a > 1).length}`);
const reise = []; for (const [id, q] of [[M.HEIM, heim], ...Object.entries(schlaf).map(([id, s]) => [id, JSON.parse(s)]), ...Object.entries(welt).filter(([id]) => id !== M.HEIM)]) for (const f of q.fl || []) reise.push(`${m.k[id].n}: „${f.n}“ ${S.singt(q, f.id).length ? 'wird gesungen' : 'verklungen'}, ${f.h.length} Fassungen (${[...new Set(f.h.map(h => h.w))].join(' ')})`); console.log('Flaschenlied unterwegs:', reise.join(' | ') || '–');
if (zeig) { console.log('\n— Heimat'); sch.slice(-46).forEach(e => console.log(`J${S.year(e.t)} i${e.i} ${S.plain(e.x)}`)); console.log('\n— See'); m.log.slice(-40).forEach(e => console.log(`J${S.year(e.t)} i${e.i} ${e.x}`)); }
if (JSON.stringify(m).includes('null,null,null')) sagt('Lücken im Meer'); if (!M.gut(JSON.parse(JSON.stringify(m)))) sagt('Meer nicht lesbar'); console.log(fehler ? fehler + ' Fehler' : 'gut'); process.exit(fehler ? 1 : 0);
})();
