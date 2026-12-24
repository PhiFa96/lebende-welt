import json,os,re,shutil,zipfile,glob
from pypdf import PdfReader,PdfWriter
Z=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../partituren');shutil.rmtree(Z,ignore_errors=True);os.makedirs(Z)
sauber=lambda s:re.sub(r'[\\/:*?"<>|]','',s)
einzel=[]
for wer in('alt','eigen'):
    P=json.load(open(f'druck/{wer}/plan.json'));S=json.load(open(f'druck/{wer}/seiten.json'));R=PdfReader(f'druck/{wer}.pdf');n=len(R.pages);assert n==S['alle'],(n,S['alle'])
    W=PdfWriter();[W.add_page(p) for p in R.pages]
    W.add_metadata({'/Title':P['titel'],'/Subject':'Partitur für Orchester und Chor','/Author':'Insel '+P['name'],'/Creator':'Lebende Insel','/Keywords':'Partitur, Orchester, Chor'})
    W.add_outline_item('Titel',0);W.add_outline_item('Besetzung und Zeichen',1);W.add_outline_item('Programm',2)
    for q in P['plan']:
        if q.get('fehlt'):continue
        a=S['start'][str(q['i'])];W.add_outline_item(f"{q['no']}. {q['titel']}",a-1)
        E=PdfWriter();[E.add_page(R.pages[k]) for k in range(a-1,a-1+q['seiten'])];E.add_metadata({'/Title':f"{P['titel']}: {q['no']}. {q['titel']}",'/Author':'Insel '+P['name'],'/Creator':'Lebende Insel'});E.compress_identical_objects()
        t=f"druck/{wer}/{q['no']} {sauber(q['titel'])}.pdf";E.write(t);einzel.append((f"{P['titel']}/{q['no']} {sauber(q['titel'])}.pdf",t));einzel.append((f"{P['titel']}/{q['no']} {sauber(q['titel'])}.musicxml",f"{wer}/{q['no']} {sauber(q['titel'])}.musicxml"))
    W.page_mode='/UseOutlines';W.compress_identical_objects();W.write(f"{Z}/{P['titel']} (Partitur).pdf");shutil.copy(f"{wer}/{P['titel']}.musicxml",Z)
with zipfile.ZipFile(Z+'/Einzelne Sätze.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for name,f in einzel:z.write(f,name)
for f in sorted(os.listdir(Z)):print(f'{os.path.getsize(Z+"/"+f)/1e6:.1f} MB',f)
print(len(einzel),'Dateien im ZIP')
