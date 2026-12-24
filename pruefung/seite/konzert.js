// Bedienung am Rechner: Pause, Tasten, Stelle im Heft, zweites Konzert, Abbruch, Inselzeit. Aufruf: b1.js PORT
module.exports=async({mk,O,port})=>{const p=await mk({viewport:{width:1280,height:800},deviceScaleFactor:1});let gut=0,schlecht=0;const ok=(n,b,x='')=>{b?gut++:schlecht++;console.log(b?'ok  ':'FEHL',n,x)};
await p.addInitScript(()=>{let s=777;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};localStorage.setItem('lebende-insel-ton','1')});await p.goto('http://localhost:'+port+'/');await p.waitForTimeout(700);await p.click('#helloGo');await p.evaluate(()=>{insel.view.frame=()=>{}});
const st=()=>p.evaluate(()=>{const k=insel.konzert.K;return k?{st:k.st,i:k.i,ab:k.ab,jetzt:insel.konzert.buehne?insel.konzert.buehne.jetzt():0,q:k.q,x:document.getElementById('kX').textContent}:null});
const spielt=()=>p.waitForFunction(()=>insel.konzert.K&&insel.konzert.K.st==='spielt',null,{timeout:40000});
const welt=()=>p.evaluate(()=>{const w=insel.w;return{t:w.t,h:JSON.stringify(w).length+':'+w.nid,leute:Sim.living(w).length}});
await p.click('#tabs button[data-t=lieder]');const w0=await welt();
// Abbruch während des Schreibens
await p.click('.saal .go');await p.waitForTimeout(250);let s=await st();ok('schreibt',s&&s.st==='schreibt',JSON.stringify(s));await p.keyboard.press('Escape');await p.waitForTimeout(1500);ok('Abbruch beim Schreiben',!(await st())&&!(await p.evaluate(()=>document.body.classList.contains('konzert'))),await p.evaluate(()=>'Ton '+insel.snd.on));
// Abbruch während des Ladens
await p.click('.saal .go');await p.waitForFunction(()=>insel.konzert.K&&insel.konzert.K.st==='laedt',null,{timeout:20000});s=await st();await p.click('#kzu');await p.waitForTimeout(2500);ok('Abbruch beim Laden',!(await st()),JSON.stringify(s));
const w1=await welt();
let t0=Date.now();await p.click('.saal .go');await spielt();console.log('     zweiter Anlauf bis zum ersten Ton',Date.now()-t0,'ms');const w2=await welt();
await p.waitForTimeout(1500);let a=await st();ok('läuft',a.jetzt>1&&a.jetzt<3.5,a.jetzt.toFixed(2)+' '+a.x);
await p.keyboard.press('Space');await p.waitForTimeout(300);let b=await st();ok('Leertaste hält an',b.st==='pause',b.ab.toFixed(2));await p.waitForTimeout(800);let c=await st();ok('Pause steht',Math.abs(c.ab-b.ab)<.001);
await p.click('#kP');await p.waitForTimeout(700);let d=await st();ok('geht weiter',d.st==='spielt'&&d.jetzt>=b.ab&&d.jetzt<b.ab+1.5,d.jetzt.toFixed(2));
await p.click('#kX');await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);let e=await st();ok('Pfeil +5 s',e.jetzt-d.jetzt>4.8&&e.jetzt-d.jetzt<6.5,(e.jetzt-d.jetzt).toFixed(2));
await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.waitForTimeout(300);let f=await st();ok('Pfeil −10 s, nicht unter 0',f.jetzt>=0&&f.jetzt<2,f.jetzt.toFixed(2));
const soll=await p.evaluate(()=>{const M=insel.konzert.K.S.saetze[0],P=Orchester.zeitplan(M),i=M.cues.findIndex((c,i)=>i>3&&c.x);return[i,P.ab(M.cues[i].t),M.cues[i].x]});await p.click(`.stellen li[data-n="${soll[0]}"] button`);await p.waitForTimeout(400);let g=await st();ok('Stelle im Heft',g.jetzt>=soll[1]-.1&&g.jetzt<soll[1]+1.2&&g.q===soll[0],soll[1].toFixed(1)+' → '+g.jetzt.toFixed(1)+' q'+g.q);
ok('Heft markiert die Stelle',await p.evaluate(n=>document.querySelector('.stellen li.an')&&+document.querySelector('.stellen li.an').dataset.n===n,soll[0]));
// Seite im Hintergrund: Musik läuft weiter, die Insel geht nicht weg
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(1200);let h=await st();ok('im Hintergrund läuft es weiter',h.st==='spielt'&&h.jetzt>g.jetzt+.9,h.jetzt.toFixed(1));await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(300);
ok('keine Heimkehr-Meldung',!(await p.evaluate(()=>!!document.querySelector('dialog[open]'))));
await p.click('#kW');await p.waitForTimeout(500);let i=await st();const naechster=await p.evaluate(()=>insel.konzert.K.S.saetze.findIndex((M,i)=>i>0&&!M.fehlt));ok('nächster Satz',i.i===naechster&&i.st==='spielt','Satz '+i.i);
await p.click('#kV');await p.waitForTimeout(500);let j=await st();ok('voriger Satz',j.i===0&&j.jetzt<1.5,'Satz '+j.i+' '+j.jetzt.toFixed(1));
const w3=await welt();ok('Inselzeit steht',w3.t===w2.t&&w3.h===w2.h,JSON.stringify([w2,w3]));
await p.keyboard.press('Escape');await p.waitForTimeout(600);ok('Escape beendet',!(await st()));ok('Tab Musik bleibt',await p.evaluate(()=>document.querySelector('#tabs [aria-selected=true]').textContent)==='Musik');
const sp=await p.evaluate(()=>{const k=Object.keys(localStorage);return k.map(x=>x+':'+localStorage.getItem(x).length)});console.log('     Speicher',sp.join(' '));
await p.waitForFunction(t=>insel.w.t>t,w3.t,{timeout:14000}).catch(()=>{});const w4=await welt();ok('danach geht die Zeit weiter',w4.t===w3.t+1,w3.t+' → '+w4.t);
t0=Date.now();await p.click('.saal .go');await spielt();console.log('     drittes Konzert bis zum ersten Ton',Date.now()-t0,'ms');const stimmen=await p.evaluate(()=>new Promise(r=>setTimeout(()=>r(insel.konzert.buehne.stimmen),1200)));ok('Stimmen klingen',stimmen>0,stimmen);
await p.click('#kzu');await p.waitForTimeout(400);ok('nach dem Ende still',await p.evaluate(()=>insel.konzert.buehne.stimmen)===0);
console.log('gut',gut,'schlecht',schlecht,'Seitenfehler',p.fehler.length)};
