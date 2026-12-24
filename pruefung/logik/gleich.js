// Bleibt die Sinfonie ohne Flasche Note für Note gleich? Aufruf: node gleich.js ORDNER SEED JAHRE [mit XML]
const [, , ordner, seed, jahre] = process.argv, dir = require('path').resolve(ordner), c = require('crypto'); globalThis.Song = require(dir + '/song.js'); try { globalThis.Flasche = require(dir + '/flasche.js'); } catch (e) {}
const Sim = globalThis.Sim = require(dir + '/sim.js'); globalThis.Satz = require(dir + '/satz.js'); globalThis.Sinfonie = require(dir + '/sinfonie.js'); const Saetze = require(dir + '/saetze.js'), P = require(dir + '/partitur.js');
const w = Sim.begin(+seed); for (let i = 0; i < jahre * 12; i++) Sim.tick(w); const S = Saetze.komponiere(w), h = x => c.createHash('sha1').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex').slice(0, 12);
console.log(seed, jahre, S.titel, S.saetze.map(M => M.no + ':' + h({ ...M, teile: (M.teile || []).map(C => [C.t0, C.B, C.n, C.len, C.L]) })).join(' '), 'XML', h(P.schreibe(S)));
