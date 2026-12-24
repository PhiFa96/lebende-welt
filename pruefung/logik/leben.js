// Ferne Inseln leben lassen: node leben.js VOLK SEEDS… → Bevölkerung, Dörfer, Lieder, Textfehler, Größe, Zeit
const I=__dirname+'/../../',Sim=require(I+'sim.js'),Song=require(I+'song.js');const [k,...seeds]=process.argv.slice(2).map(Number);
for(const sd of seeds){const t0=performance.now(),w=Sim.create(sd,'',k),bad=new Set();let min=1e9,max=0;const texte=()=>{for(const e of w.log)if(/undefined|null|NaN|\{(?!\{|\d)[a-zA-Z]|\s\s|\.\.(?!\.)/.test(e.x))bad.add(e.x.slice(0,140))};
for(let i=0;i<3600;i++){Sim.tick(w);if(i%120===0){const n=Object.keys(w.p).length;min=Math.min(min,n);max=Math.max(max,n);texte();}}texte();
for(const l of w.leg)for(const v of l.ver)if(/undefined|null|\{/.test(v.x+v.c))bad.add('LEG '+v.x);for(const p of Object.values(w.p)){for(let i=0;i<3;i++){const g=Sim.thought(w,p);if(/undefined|\{/.test(g))bad.add('DENK '+g)}if(p.j>=0&&!Sim.job(p))bad.add('JOB '+p.j)}
for(const v of w.v){if(v.mu.k!==k)bad.add('Lied k '+v.mu.k);const P=Song.perform(v.mu,Song.cur(v.mu),{});if(!P.ev.length)bad.add('leer')}
console.log(k,sd,w.name,'Plätze',w.sites.length,'Leute',Object.keys(w.p).length,`(${min}–${max})`,'Dörfer',w.v.map(v=>v.n).join(','),'weg',w.gone.length,'Kulte',w.cul.length,'KB',Math.round(JSON.stringify(w).length/1024),'ms',Math.round(performance.now()-t0),bad.size?'\n  FEHLER '+[...bad].slice(0,8).join('\n  '):'');}
