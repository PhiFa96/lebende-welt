// Lieder auf Reisen: Jedes Volk hört jedes andere. Geprüft werden Umfang, volle Takte, spielbare Tonhöhen und ob man die Melodie noch erkennt.
// Aufruf: node pruefung/logik/uebersee.js [LIEDER je Paar]
const Song = require('../../song.js'); require('../../voelker.js'); const Fern = require('../../fern.js');
const N = +process.argv[2] || 12, VOLK = ['Strandleute', 'Schummerlinge', 'Kesselleute', 'Fröstlinge', 'Nebler', 'Dreizehner', 'Unentschiedene', 'Gerechte'];
let fehler = 0, n = 0, gleichGut = 0 /* der fremde Anfang war schon der eigene: kommt vor, aber selten */; const sagt = (...x) => { if (fehler++ < 25) console.log('FEHLER', ...x); };
const linie = (mu, v) => v.n.flat().filter(Song.isN).map(x => Song.pitch(mu, v.m, x[0]) + (x[2] === '+' ? 100 : x[2] === '-' ? -100 : 0));
const gleich = (a, b) => { // Anteil der Schritte, die in dieselbe Richtung gehen
  const m = Math.min(a.length, b.length); let g = 0, t = 0; for (let i = 1; i < m; i++) { const x = Math.sign(Math.round((a[i] - a[i - 1]) / 60)), y = Math.sign(Math.round((b[i] - b[i - 1]) / 60)); if (!x && !y) continue; t++; if (x === y) g++; else if (!x || !y) g += .5; } return t ? g / t : 1; };
function pruefe(mu, wo) {
  n++; const v = Song.cur(mu), M = Song.MET[v.b]; if (!M) return sagt(wo, 'unbekannter Takt', v.b); const lo = mu.k > 1 ? Fern.SYS[mu.k].lo : -6, hi = mu.k > 1 ? Fern.SYS[mu.k].hi : 12;
  v.n.forEach((b, i) => { const s = Song.sum(b), u = Song.sum(v.u || []); if (s !== M.bar && !(i === v.n.length - 1 && s + u === M.bar)) sagt(wo, 'Takt', i, 'hat', s, 'statt', M.bar); b.forEach(x => { if (x[0] !== null && (!Number.isInteger(x[0]) || x[0] < lo - 2 || x[0] > hi + 2)) sagt(wo, 'Stufe', x[0]); if (!(x[1] > 0)) sagt(wo, 'Dauer', x[1]); }); });
  if (!v.c || /\{|undefined|null/.test(v.c + v.t)) sagt(wo, 'Text', v.c, v.t);
  const P = Song.perform(mu, v, {}); if (!P.ev.length || P.ev.some(e => ![e.t, e.m].every(Number.isFinite) || e.i && (e.m < 20 || e.m > 110))) sagt(wo, 'Klang', JSON.stringify(P.ev.find(e => !Number.isFinite(e.m) || e.m < 20 || e.m > 110)));
  if (!Song.keyName(mu, v)) sagt(wo, 'Tonart'); if (mu.k > 1) Fern.stave(mu, v);
}
const reihe = [];
for (let a = 0; a < 8; a++) { const z = []; for (let b = 0; b < 8; b++) { let g = 0, c = 0;
  for (let i = 0; i < N; i++) {
    const s = 1000 * a + 100 * b + i, von = Song.first(a, s, 1), auf = Song.first(b, s + 7, 1), wo = `${VOLK[a]} → ${VOLK[b]} (${i})`;
    try {
      const ganz = Song.abschauen(von, auf, 'uebersee', s + 1, 40, { o: 'Dort', n: 'Ada', s: 'f' }); pruefe(ganz, wo + ' ganz'); if (b !== 7) { g += gleich(linie(von, Song.cur(von)), linie(ganz, Song.cur(ganz))); c++; }
      const an = JSON.parse(JSON.stringify(auf)); if (!Song.change(an, 'schiff', s + 2, 41, { o: 'Dort', from: von }) && b !== 7 && ++gleichGut > N) sagt(wo, 'kein Anfang'); pruefe(an, wo + ' Anfang');
      const zw = JSON.parse(JSON.stringify(auf)); if (!Song.change(zw, 'hochzeit', s + 3, 42, { o: 'Dort', n: 'Ada', s: 'f', from: von }) || !zw.g) sagt(wo, 'keine zweite Stimme'); pruefe(zw, wo + ' zweite Stimme');
    } catch (e) { sagt(wo, e.message, (e.stack || '').split('\n')[1]); }
  } z.push(c ? Math.round(g / c * 100) : '–'); } reihe.push(z); }
console.log('Wie viel Prozent der Schritte noch in dieselbe Richtung gehen (Zeile: woher, Spalte: wohin)'); console.log('     ' + VOLK.map(x => x.slice(0, 5).padStart(6)).join('')); reihe.forEach((z, i) => console.log(VOLK[i].slice(0, 5).padEnd(5) + z.map(x => String(x).padStart(6)).join('')));
// Einmal rundherum: aus der Heimat durch alle Völker und zurück
let heil = 0; for (let i = 0; i < 40; i++) { const von = Song.first(0, 5000 + i, 1); let mu = { ...von, txt: 'Die Liebe ist ein Meer' }; try { for (const k of [2, 3, 4, 5, 6, 0]) { mu = Song.abschauen(mu, Song.first(k, 6000 + i * 9 + k, 1), 'uebersee', 7000 + i * 9 + k, 50, { o: 'Dort' }); pruefe(mu, 'Rundreise ' + k); } if (!mu.txt) sagt('Text verloren'); heil += gleich(linie(von, Song.cur(von)), linie(mu, Song.cur(mu))); } catch (e) { sagt('Rundreise', e.message, e.stack.split('\n')[1]); } }
console.log(`Einmal durch fünf Völker und zurück: ${Math.round(heil / 40 * 100)} % der Schritte erhalten`); console.log(`${n} Lieder geprüft, ${fehler} Fehler`); process.exit(fehler ? 1 : 0);
