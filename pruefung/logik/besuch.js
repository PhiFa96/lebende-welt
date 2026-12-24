// Was wird aus einem Besuch? node besuch.js SEED JAHRE NAME
const Sim=require('../../sim.js');const [seed,j,n]=[+process.argv[2]||5,+process.argv[3]||200,process.argv[4]||'Niemand'];const w=Sim.begin(seed);
const v=w.v[0],p=Sim.inV(w,v).filter(p=>Sim.adult(w,p))[0];Sim.besuch(w,p,{n,f:'Was macht ihr hier eigentlich den ganzen Tag?'});const q=Sim.inV(w,w.v[1]||v).filter(p=>Sim.adult(w,p))[1];Sim.besuch(w,q,{f:'Bist du glücklich?'});Sim.besuch(w,q,{f:'nochmal?'});
console.log(w.log.slice(-2).map(e=>Sim.plain(e.x)).join('\n'));console.log(p.m.slice(-1),q.m.slice(-1));
for(let i=0;i<j*12;i++){Sim.tick(w);if(i===300){const r=Sim.living(w).filter(x=>w.gast.k[x.id])[0]||Sim.living(w).filter(x=>x.v===v.id&&Sim.adult(w,x))[0];if(r){Sim.besuch(w,r,{f:'Kennst du mich noch?'});console.log('--',Sim.plain(w.log[w.log.length-1].x),r.m.slice(-1)[0].x)}}}
for(const l of w.leg.filter(l=>l.ty==='besuch')){console.log('\nLEGENDE',l.truth);l.ver.forEach(x=>console.log(' ',x.y,x.x,'|',x.c));console.log(' Brauch:',l.cu)}
console.log(w.cul.filter(c=>/Beob/.test(c.n)).map(c=>c.n+' '+c.y+' '+c.say),'gast',JSON.stringify(w.gast).length,JSON.stringify(w.gast).slice(0,200));
