// Was kostet ein Archipel? Mehrere Inseln je 300 Jahre: Rechenzeit, Größe des Spielstands, Leute, Dörfer
const I=__dirname+'/../../';globalThis.Song=require(I+'song.js');globalThis.Satz=require(I+'satz.js');globalThis.Sim=require(I+'sim.js');
let ges=0;for(const s of [77,12,5,31,204,911]){const a=process.hrtime.bigint(),w=Sim.begin(s),y0=Sim.year(w.t);while(Sim.year(w.t)<y0+300)Sim.tick(w);const ms=Number(process.hrtime.bigint()-a)/1e6;ges+=ms;let g=0;try{g=JSON.stringify(Sim.save?Sim.save(w):w).length}catch(e){g='-'}
console.log('Insel',s,'|',Math.round(ms)+' ms für 300 Jahre | Stand',typeof g==='number'?Math.round(g/1024)+' KB':g,'| Leute',(w.folk||w.leute||w.people||[]).length)}
console.log('zusammen',Math.round(ges)+' ms');console.log(Object.keys(Sim).join(' '));console.log(Object.keys(Song).join(' '));
