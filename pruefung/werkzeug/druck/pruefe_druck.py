import json,re,glob,sys
ok=True
for wer in('alt','eigen'):
    P=json.load(open(f'druck/{wer}/plan.json'))
    for q in P['plan']:
        if q.get('fehlt'): continue
        svg=''.join(open(f"druck/{wer}/{q['i']}_{p}.svg",encoding='utf8').read() for p in range(1,q['seiten']+1))
        f=glob.glob(f"{wer}/{q['no']} *.musicxml")[0];x=open(f,encoding='utf8').read()
        takte=len(set(re.findall(r'id="m(\d+)"',svg)));noten=len(re.findall(r'class="note[ "]',svg));soll=len(re.findall(r'<(?:pitch|unpitched)>',x))
        silben=len(re.findall(r'class="syl[ "]',svg));lsoll=sum(l.count("<text") for l in re.findall(r"<lyric.*?</lyric>",x,re.S));gut=takte==q['takte'] and noten==soll and silben==lsoll;ok&=gut
        print(wer,q['no'],'Takte',takte,'/',q['takte'],'Noten',noten,'/',soll,'Silben',silben,'/',lsoll,'gut' if gut else 'FALSCH')
print('ALLES DA' if ok else 'ES FEHLT ETWAS')
