// Schreibt die Partituren zweier Inseln genau so, wie die Seite sie speichert: node mach.js alt|eigen
const fs=require('fs'),zlib=require('zlib'),I=__dirname+'/../../../';globalThis.Song=require(I+'song.js');globalThis.Satz=require(I+'satz.js');globalThis.Sim=require(I+'sim.js');globalThis.Sinfonie=require(I+'sinfonie.js');globalThis.Saetze=require(I+'saetze.js');globalThis.Orchester=require(I+'orchester.js');globalThis.Partitur=require(I+'partitur.js');
const wer=process.argv[2];let w;
if(wer==='alt'){w=Sim.begin(77);while(Sim.year(w.t)<239)Sim.tick(w)}
else{const F=process.argv[3];for(const l of fs.readFileSync(F,'utf8').split('\n')){if(!l.startsWith('{'))continue;const d=JSON.parse(l).data;w=JSON.parse(zlib.gunzipSync(Buffer.from(d.data.slice(1),'base64')).toString())}}
const S=Saetze.komponiere(w,{}),Z=__dirname+'/'+wer;fs.mkdirSync(Z,{recursive:true});const sauber=s=>s.replace(/[\\/:*?"<>|]/g,'');
fs.writeFileSync(Z+'/'+sauber(S.titel)+'.musicxml',Partitur.schreibe(S));S.saetze.forEach((M,i)=>{if(!M.fehlt)fs.writeFileSync(Z+'/'+M.no+' '+sauber(M.titel)+'.musicxml',Partitur.schreibe(S,{satz:i,knapp:1}))});
const mm=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
const info={titel:S.titel,unter:S.unter||'',von:S.von,recht:S.recht,name:w.name,jahr:Sim.year(w.t),leute:Sim.living(w).length,saetze:S.saetze.map(M=>({no:M.no,titel:M.titel,fehlt:M.fehlt||'',dauer:M.fehlt?0:Orchester.zeitplan(M).musik,cues:M.fehlt?[]:M.cues.map(c=>({t:c.t,s:Orchester.zeitplan(M).ab(c.t),x:c.x||'',y:c.y}))}))};fs.writeFileSync(Z+'/info.json',JSON.stringify(info,null,1));
console.log(info.titel,'| Jahr',info.jahr,'|',info.leute,'Leute |',S.von,'|',S.recht);for(const M of info.saetze)console.log(' ',M.no,M.titel,M.fehlt?'FEHLT: '+M.fehlt:mm(M.dauer));
