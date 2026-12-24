// Landgang ganz normal über die Knöpfe: l1.js PORT W H SEED TAG [tod]
module.exports=async({mk,O,port,args})=>{const [W,H]=[+args[0]||1280,+args[1]||800],seed=+args[2]||777,tag=args[3]||'a',tod=args[4]?+args[4]:0;const p=await mk({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:W<700,isMobile:W<700});
await p.addInitScript(s=>{let q=s;Math.random=()=>{q=(q*1103515245+12345)&0x7fffffff;return q/0x7fffffff};localStorage.setItem('lebende-insel-ton','0');localStorage.setItem('lebende-insel-neu','3')},seed);await p.goto('http://localhost:'+port+'/');await p.waitForTimeout(700);await p.click('#helloGo');await p.waitForTimeout(500);
const shot=async n=>{await p.screenshot({path:O+'l1-'+tag+'-'+n+'.png'});console.log('Bild',n)};
if(tod)await p.evaluate(t=>insel.view.schnitt(t),tod);await p.waitForTimeout(900);await shot('0dock');
await p.click('#landen');await p.waitForTimeout(500);await shot('1name');await p.fill('#landN','Ada');await p.click('#landF .go');
const ph=()=>p.evaluate(()=>insel.land.L&&insel.land.L.ph);let t0=Date.now(),sah={};while(Date.now()-t0<50000){const x=await ph();if(x==='boot'&&!sah.boot){sah.boot=1;await p.waitForTimeout(1500);await shot('2boot');await p.evaluate(()=>{insel.land.L.t=Math.max(insel.land.L.t,6.2)})}if(x==='land'){sah.land=1;break}if(!x){console.log('nicht gestartet');break}await p.waitForTimeout(250)}
console.log('Phase',await ph(),(Date.now()-t0)/1000|0,'s');await p.waitForTimeout(1500);await shot('3ankunft');await p.waitForTimeout(4500);await shot('4strand');
console.log(JSON.stringify(await p.evaluate(()=>{const L=insel.land.L,f=L.f;return {x:f.x.toFixed(1),z:f.z.toFixed(1),h:f.h.toFixed(2),dorf:L.v.n,d:Math.hypot(L.v.x-f.x,L.v.z-f.z).toFixed(1)}})));
// ein Stück aufs Dorf zu laufen
await p.focus('#lf');await p.keyboard.down('KeyW');await p.waitForTimeout(3500);await p.keyboard.up('KeyW');await shot('5gelaufen');
console.log(JSON.stringify(await p.evaluate(()=>{const L=insel.land.L,f=L.f;return {x:f.x.toFixed(1),z:f.z.toFixed(1),h:f.h.toFixed(2),da:L.da&&L.da.t}})));
// jemanden ansprechen
const id=await p.evaluate(()=>{const L=insel.land.L,f=L.f,w=insel.w;let b=0,bd=1e9;for(const[i,q]of insel.view.folk)if(q.on&&w.p[i]&&Sim.age(w,w.p[i])>15){const d=Math.hypot(q.x-f.x,q.z-f.z);if(d<bd){bd=d;b=i}}L.ziel={p:b};return [b,bd]});console.log('gehe zu',id);
try{await p.waitForFunction(()=>insel.land.rede.an,null,{timeout:30000})}catch{console.log('kam nicht an',JSON.stringify(await p.evaluate(()=>({ziel:insel.land.L.ziel,x:insel.land.L.f.x,z:insel.land.L.f.z}))));await p.evaluate(i=>{const w=insel.w;insel.land.zu();},id)}
await p.waitForTimeout(3500);await shot('6rede');const c=await p.$$eval('#rC button',b=>b.map(x=>x.textContent));console.log('Chips',c.join(' | '));if(c.length){await p.click('#rC button');await p.waitForTimeout(4500);await shot('7antwort');console.log(await p.$eval('#rV',e=>e.innerText));await p.click('#rC button:nth-child(2)');await p.waitForTimeout(4000);await shot('8antwort')}
await p.click('#rzu');await p.waitForTimeout(700);await shot('9danach');await p.click('#lzu');await p.waitForTimeout(6000);await shot('99oben');console.log('oben, an =',await p.evaluate(()=>insel.land.an),'gast',JSON.stringify(await p.evaluate(()=>insel.w.gast)));console.log('Fehler',p.fehler.length)};
