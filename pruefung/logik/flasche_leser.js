// Liest jede Testdatei und zeigt, was daraus wird
const fs = require('fs'), path = require('path'); globalThis.Song = require('../../song.js'); const F = require('../../flasche.js');
const nm = (o, d, f) => { const M = Song.MODE[o.m], R = Song.ROOT[o.r]; return d === null ? 'r' : 'CDEFGAH'[(R.l + d + 70) % 7] + (f || '') + Math.floor((28 + R.l + d) / 7); };
(async () => { for (const f of process.argv.slice(2)) { try {
  const D = await F.oeffne(fs.readFileSync(f), path.basename(f)); const A = F.ausschnitt(D, D.beste), o = F.original(D, { si: D.beste, von: A.von, bis: A.bis });
  console.log('\n== ' + path.basename(f), '|', D.titel, '|', D.von, '| q', D.q, '| Stimmen', D.stimmen.map(s => s.name + ':' + s.noten.length).join(', '), '| Takte', D.takte.length, D.takte[0].auf ? 'mit Auftakt' : '', '| extra', D.extra.join(',') || '-');
  console.log('  Ausschnitt', A.von, A.bis, '| Tonart', Song.ROOT[o.r].n, Song.MODE[o.m].n, '| Takt', o.b, '| s', o.s, '| Alternativen', o.tonarten.slice(0, 3).map(x => Song.ROOT[x.r].n + ' ' + Song.MODE[x.q].n).join(', '));
  console.log('  Auftakt', JSON.stringify(o.u)); o.n.slice(0, 9).forEach((b, i) => console.log('  T' + (i + 1), b.map(x => nm(o, x[0], x[2]) + '/' + Math.round(x[1] * 100) / 100 + (x[3] ? '"' + x[3][0] + '"' : '') + (x[4] ? '~' : '')).join(' '), ' =', Math.round(F.sum(b) * 100) / 100));
  console.log('  Text', o.t);
  for (const k of [0, 1]) { const d = F.dorf(o, k); console.log('  Dorf ' + k, 'Takte', d.v.n.length, 'm', d.v.m, 's', d.v.s, '| u', JSON.stringify(d.v.u), '|', d.v.n.slice(0, 5).map(b => JSON.stringify(b)).join(' ')); console.log('     Vers', d.t); d.hin.forEach(h => console.log('     -', h)); const bad = d.v.n.filter((b, i) => i < d.v.n.length - 1 && Math.abs(F.sum(b) - Song.MET[d.v.b].bar) > 1e-6).length; if (bad) console.log('     !! Takte falsch gefüllt:', bad); }
} catch (e) { console.log('\n== ' + path.basename(f), 'FEHLER', e.klar ? e.message : e.stack); } } })();
