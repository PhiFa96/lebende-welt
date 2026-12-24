// Lieder der fernen Völker: Tonhöhen, lange Geschichten, gültige Aufführungen, Satzregeln
const I=__dirname+'/../../',S=require(I+'song.js'),F=require(I+'fern.js'),V=require(I+'voelker.js');let fehler=0;const f=(...a)=>{if(fehler++<25)console.log('FEHLER',...a)};
const c=(k,m,d,r=0)=>F.pitch({k,r},m,d);
// 1. Tonsysteme
const nah=(a,b,w)=>{if(Math.abs(a-b)>.06)f('Tonhöhe',w,a,b)};
nah(c(2,0,1),240,'2');nah(c(2,1,3),685.714,'2m');nah(c(3,0,4,0),696.578,'Quinte D-A');nah(c(3,0,2,0),386.314,'Terz D-Fis');nah(c(4,0,4),701.955,'reine Quinte');nah(c(4,0,2),407.82,'pyth. Terz');nah(c(5,0,9),1901.955,'Tritave');nah(c(5,0,4),6*146.304,'5/3');nah(c(5,0,7),10*146.304,'7/3');nah(c(6,2,2),350,'neutral');nah(c(7,0,12),1200,'Oktave');
{const wolf=F.pitch({k:3,r:0},2,6)-F.pitch({k:3,r:0},2,2);nah(wolf,737.637,'Wolf As-Es');console.log('Wolf',wolf.toFixed(1),'Terz f-As',F.pitch({k:3,r:0},2,2).toFixed(1));}
// 2. Geschichten
const KINDS=Object.keys(F.DO),R=S.rng(+process.argv[2]||1),zahl={};let ver=0,null0=0,maxT=0,minT=999;
for(const k of [2,3,4,5,6,7])for(let q=0;q<14;q++){const heim=S.first(q%2,q*31+5,1,'erst',{r:1}),fern2=S.first(2+(k+q)%6,q*77+3,1);let mu=S.first(k,q*1009+k,1);
  for(let y=2;y<300;y+=3){const kind=KINDS[Math.floor(R()*KINDS.length)],from=R()<.5?heim:fern2,vor=JSON.stringify(S.cur(mu).n);const res=S.change(mu,kind,Math.floor(R()*1e9),y,{n:'Otto',s:R()<.5?'m':'f',o:'Drüben',a:'A',b:'B',from});if(!res){null0++;continue}ver++;zahl[k+kind]=1;const v=S.cur(mu),bar=S.MET[v.b].bar;
    if(!v.n.every(b=>Math.abs(S.sum(b)-bar)<1e-6))f('Takt nicht voll',k,kind,v.b,JSON.stringify(v.n));for(const b of v.n)for(const x of b){if(!(x[1]>0))f('Dauer',k,kind,x);if(x[0]!==null&&(x[0]<F.SYS[k].lo-1||x[0]>F.SYS[k].hi+1||!Number.isInteger(x[0])))f('Lage',k,kind,x);}
    if(!v.t||/undefined|\{/.test(v.t+v.c))f('Text',k,kind,v.t,v.c);if((v.t||'').split('|').length!==F.SYS[k].zeilen)f('Zeilen',k,kind,v.t);
    if(R()<.12){const kn=['streit','eng','traum'][Math.floor(R()*3)];mu=S.inherit(mu,kn,Math.floor(R()*1e9),y+1,{n:'Anna',s:'f',o:'Drüben'})}
    if(R()<.25){for(const soft of [false,true]){const P=S.perform(mu,S.cur(mu),{soft,seed:3,pop:30});for(const e of P.ev){if(!(e.t>=0)||!(e.d>0)&&e.i||e.i&&!(e.m>20&&e.m<100)&&!['klatsch','klopf','klick'].includes(e.i)||!(e.v>=0&&e.v<=1.05))f('Ereignis',k,kind,JSON.stringify(e));}if(!P.ev.some(e=>e.a))f('keine Melodie',k);maxT=Math.max(maxT,P.len);minT=Math.min(minT,P.len);if(P.ev.length>1500)f('zu dicht',k,P.ev.length);}}
  }}
console.log('Fassungen',ver,'unverändert',null0,'Arten je Volk',Object.keys(zahl).length,'von',KINDS.length*6,'Länge s',minT.toFixed(0),'bis',maxT.toFixed(0));
// 3. Gerechte: jede halbe Zeile bringt alle zwölf Töne genau einmal, das Ganze ist ein Palindrom
for(let q=0;q<60;q++){const mu=S.first(7,q*17+1,1),v=S.cur(mu),fl=v.n.flat();const rev=fl.slice().reverse();if(JSON.stringify(fl)!==JSON.stringify(rev))f('kein Palindrom',q);for(let l=0;l<4;l++){const t=v.n.slice(l*2,l*2+2).flat().map(x=>S.mod(x[0],12));if(new Set(t).size!==12)f('Reihe',q,l,t.join())}
  const P=S.perform(mu,v,{seed:1,passes:1});const bar=S.MET[v.b].bar*2,T=P.ev.filter(e=>e.p==='mel'||e.p==='akk').map(e=>e);}
// 4. Dreizehner: Kanon, wie gut passen die drei Zeilen übereinander?
{let gut=0,ges=0,schluss=0;for(let q=0;q<60;q++){const mu=S.first(5,q*13+7,1),v=S.cur(mu),st=v.n.map(b=>{let p=0;return b.map(x=>{const a=p;p+=x[1];return [a,p,x[0]]})}),bei=(b,p)=>{const z=st[b].find(e=>p>=e[0]&&p<e[1]);return z?z[2]:null};
  const E=[2,5].map(b=>v.n[b].filter(S.isN).pop()[0]).concat(v.n[8].filter(S.isN).pop()[0]);if(E.join()==='4,7,0')schluss++;
  for(let b=0;b<3;b++)for(let p=0;p<26;p+=2){const t=[0,3,6].map(o=>bei(b+o,p)).filter(x=>x!==null).map(x=>F.STEP5[0][S.mod(x,9)]);for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const d=S.mod(t[i]-t[j],13);ges++;if([0,3,4,6,7,9,10].includes(d))gut++;}}}
console.log('Kanon: konsonante Zusammenklänge',(gut/ges*100).toFixed(0)+' %','Schlussdreiklang',schluss,'von 60');}
// 5. Fröstlinge: Parallelen im Satz
{let par=0,n=0,terzlos=0,kreuz=0;for(let q=0;q<60;q++){const mu=S.first(3,q*19+3,1),v=S.cur(mu),C=F.consort(mu,v);C.st.forEach((x,i)=>{n++;if(x[0]>x[1]||x[1]>x[2]||x[2]>x[3])kreuz++;const y=C.st[i+1];if(!y)return;for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){const u=S.mod(x[b]-x[a],12),w=S.mod(y[b]-y[a],12);if((u===0||u===7)&&u===w&&x[a]!==y[a]&&x[b]!==y[b])par++;}});}
console.log('Satz: Harmonien',n,'Parallelen',par,'Stimmkreuzungen',kreuz);}
console.log('Fehler gesamt',fehler);
