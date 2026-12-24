// Wie lange dauert das Nachholen? nachholen [SEED]: 300 Jahre Heimat, Meer und eine ferne Insel auf einmal, dazu eine Insel, die 300 Jahre verschlafen hat
const Sim = require('../../sim.js'), Meer = require('../../meer.js'), seed = +process.argv[2] || 7, ms = f => { const t = process.hrtime.bigint(), r = f(); return [Number(process.hrtime.bigint() - t) / 1e6, r]; };
const heim = Sim.begin(seed, 'Dennoch'), m = Meer.neu(heim), ids = Object.keys(m.k).filter(i => i !== Meer.HEIM), inseln = {};
const [tG] = ms(() => { for (const id of ids) { inseln[id] = Meer.geburt(m, id); Meer.nachholen(m, id, inseln[id], 1e9); Meer.entdecke(m, id, inseln[id]); } }); console.log('drei Inseln entdeckt:', tG.toFixed(0), 'ms');
for (const id of ids.slice(1)) Meer.schlafe(m, id, inseln[id]); const da = ids[0], welt = { [Meer.HEIM]: heim, [da]: inseln[da] };
let max = 0; const [tA] = ms(() => { for (let i = 0; i < 3600; i++) { const [t] = ms(() => Meer.monat(m, welt)); if (t > max) max = t; } }); console.log('300 Jahre für Heimat, Meer und eine ferne Insel:', tA.toFixed(0), 'ms, längster Monat', max.toFixed(1), 'ms');
const [tN] = ms(() => Meer.nachholen(m, ids[1], inseln[ids[1]], 1e9)); console.log('eine Insel nach 300 Jahren Schlaf:', tN.toFixed(0), 'ms');
