// node pruef.js SEED JAHRE [Satz] [lang]: Tonsatzprüfung auf Notenebene
const I=__dirname+'/../../';globalThis.Song=require(I+'song.js');globalThis.Satz=require(I+'satz.js');globalThis.Sim=require(I+'sim.js');globalThis.Sinfonie=require(I+'sinfonie.js');globalThis.Saetze=require(I+'saetze.js');
const {LAGE,GUT}=Sinfonie,pc=m=>((m%12)+12)%12;
function pruefe(S,lang){const out=[];let ges={};
for(const M of S.saetze){if(M.fehlt){out.push(M.no+" "+M.titel+": fehlt, "+M.fehlt);continue}const r={aussen:0,rand:0,ueber:0,reib:0,schlaege:0,par:0,atem:[],leer:[],nan:0,noten:0,dauer:0};const TR=Object.entries(M.spuren),beispiele=[];
 const taktVon=t=>{let i=M.takte.findIndex(k=>t<k.t+k.l);return i<0?M.takte.length:i+1};
 for(const [tr,a] of TR){a.sort((x,y)=>x.t-y.t);let end=-1,seit=null,letzt=null;for(const e of a){r.noten++;if(![e.t,e.l,e.v].every(Number.isFinite)||e.p.some(p=>!p||p.slice(0,2).some(x=>!Number.isFinite(x)))){r.nan++;beispiele.push('NaN '+tr+' T'+taktVon(e.t));continue}
   if(e.t<0||e.t+e.l>M.t+.01)beispiele.push(`Zeit ${tr} T${taktVon(e.t)} ${e.t}+${e.l}>${M.t}`);
   const L=LAGE[tr],G=GUT&&GUT[tr];if(L)for(const p of e.p){if(p[1]<L[0]||p[1]>L[1]){r.aussen++;beispiele.push(`Lage ${tr} T${taktVon(e.t)} ${p[1]}`)}else if(G&&(p[1]<G[0]||p[1]>G[1]))r.rand++}
   if(!/^s\d/.test(tr)&&e.t<end-.01){r.ueber++;beispiele.push(`Überlappung ${tr} T${taktVon(e.t)} t${e.t} bis ${end}`)}end=Math.max(end,e.t+e.l);
   if(/^(fl|pc|ob|eh|kl|fg|hn|tp|ps|tb|so|al|te|ba)/.test(tr)){if(letzt!==null&&e.t-letzt<12){}else seit=e.t;letzt=e.t+e.l;const sek=(letzt-seit)/48;if(sek>40&&!r.atem.some(x=>x[0]===tr&&x[2]===seit))r.atem.push([tr,taktVon(seit),seit,0]);const q=r.atem.find(x=>x[0]===tr&&x[2]===seit);if(q)q[3]=Math.round(sek)}}}
 // Reibungen: liegende Halbtöne auf Schlägen
 const reib={};for(let t=0;t<M.t;t+=48){const now=[];for(const [tr,a] of TR){if(/^(s\d|hr|hl|gl|ce|rg|pk)/.test(tr))continue;for(const e of a){if(e.t>t)break;if(e.t+e.l>=t+36&&e.t<=t&&e.l>=36&&!(e.a||'').includes('g'))for(const p of e.p)now.push([tr,p[1],p[2]||0])}}
  r.schlaege++;const pcs=new Map();now.forEach(([tr,m,c])=>{if(!pcs.has(pc(m)))pcs.set(pc(m),[]);pcs.get(pc(m)).push(tr+m)});let hit=null;for(const [a,x] of pcs)if(pcs.has((a+1)%12))hit=[x,pcs.get((a+1)%12)];if(hit){r.reib++;const T=taktVon(t);(reib[T]||=[]).push(hit.map(h=>h.slice(0,3).join(',')).join(' / '))}
  if(!now.length&&!TR.some(([,a])=>a.some(e=>e.t<=t&&e.t+e.l>t)))r.leer.push(taktVon(t))}
 // Außenstimmen: höchste Melodie- gegen tiefste Bassstimme
 let vor=null;for(let t=0;t<M.t;t+=48){let hi=null,lo=null;for(const [tr,a] of TR){if(/^(s\d|hr|hl|gl|ce|rg|pk|fl2|pc)/.test(tr))continue;for(const e of a){if(e.t>t)break;if(e.t+e.l>t)for(const p of e.p){if(!hi||p[1]>hi[1])hi=[tr,p[1]];if(!lo||p[1]<lo[1])lo=[tr,p[1]]}}}if(hi&&lo&&hi[0]!==lo[0]){if(vor&&vor[0][0]===hi[0]&&vor[1][0]===lo[0]&&Satz.par(vor[1][1],lo[1],vor[0][1],hi[1])){r.par++;if(lang)beispiele.push(`Parallele T${taktVon(t)} ${vor[0]}→${hi} über ${vor[1]}→${lo}`)}vor=[hi,lo]}else vor=null}
 // Dauer
 r.dauer=Math.round(dauer(M));r.leer=[...new Set(r.leer)];
 out.push(`${M.no} ${M.titel}: ${M.takte.length} T, ${Math.floor(r.dauer/60)}:${String(r.dauer%60).padStart(2,'0')}, ${r.noten} Noten | außerhalb ${r.aussen}, Randlage ${r.rand}, Überlappung ${r.ueber}, NaN ${r.nan} | Reibung ${r.reib}/${r.schlaege} Schläge, Parallelen außen ${r.par} | leer: ${r.leer.join(' ')||'–'} | ohne Atem: ${r.atem.map(x=>x[0]+' T'+x[1]+' '+x[3]+' Viertel').join(', ')||'–'}`);
 if(beispiele.length)out.push('   '+[...new Set(beispiele)].slice(0,lang?60:8).join(' · '));if(lang)for(const [T,x] of Object.entries(reib))out.push(`   Reibung T${T}: ${[...new Set(x)].slice(0,3).join(' | ')}`);ges[M.no]=r}
 return {text:out.join('\n'),ges}}
function dauer(M){const T=M.tempo.slice().sort((a,b)=>a.t-b.t);let s=0,q=90,i=0;const grid=12;let rampe=null;for(let t=0;t<M.t;t+=grid){for(;i<T.length&&T[i].t<=t;i++){const x=T[i];if(x.halt)s+=x.halt;else if(x.t2)rampe={a:x.t,z:x.t2,f:x.f,q};else{if(x.q){q=x.q;rampe=null}}}const f=rampe&&t<rampe.z?rampe.q*(1+(rampe.f-1)*(t-rampe.a)/(rampe.z-rampe.a)):q;s+=60/f*grid/48}return s}
module.exports={pruefe,dauer};
if(require.main===module){const [seed,yrs,nur,lang]=process.argv.slice(2);const w=Sim.begin(+seed);for(let i=0;i<yrs*12;i++)Sim.tick(w);const S=Saetze.komponiere(w,nur!==undefined&&nur!=='-'?{nur:+nur}:{});console.log(S.titel,'Jahr',S.jahr);console.log(pruefe(S,lang).text)}
