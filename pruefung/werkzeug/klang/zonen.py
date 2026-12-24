# Zonen (Tasten- und Anschlagsbereiche) der gewünschten Klänge auflisten
import struct,sys
d=open('/usr/share/sounds/sf3/MuseScore_General_Full.sf3','rb').read()
def chunks(a,b):
    while a<b:
        i=d[a:a+4];n=struct.unpack('<I',d[a+4:a+8])[0];yield i,a+8,n;a+=8+n+(n&1)
top=list(chunks(0,len(d)))[0];P={}
for i,a,n in chunks(top[1]+4,top[1]+top[2]):
    if i==b'LIST' and d[a:a+4]==b'pdta':
        for j,b,m in chunks(a+4,a+n):P[j.decode()]=(b,m)
def rec(name,fmt):
    b,m=P[name];s=struct.calcsize(fmt);return [struct.unpack(fmt,d[b+k:b+k+s]) for k in range(0,m,s)]
ph=rec('phdr','<20sHHHIII');pb=rec('pbag','<HH');pg=rec('pgen','<HH');ih=rec('inst','<20sH');ib=rec('ibag','<HH');ig=rec('igen','<HH');sh=rec('shdr','<20sIIIIIBbHH')
def zone(gens,a,b):
    o={}
    for k in range(a,b):
        op,v=gens[k];o[op]=(v&255,v>>8) if op in (43,44) else (v if v<32768 else v-65536)
    return o
want=[(20,49),(20,48),(30,49),(40,49),(50,49),(0,40),(20,44),(20,45),(0,73),(0,68),(0,69),(0,71),(0,70),(0,60),(0,56),(0,57),(0,58),(0,47),(0,46),(0,8),(0,9),(0,14),(0,52),(0,72),(0,42)]
if len(sys.argv)>1: want=[tuple(map(int,x.split(':'))) for x in sys.argv[1:]]
for bk,pr in want:
    k=[i for i,p in enumerate(ph) if p[2]==bk and p[1]==pr][0];p=ph[k];print('##',bk,pr,p[0].split(b'\0')[0].decode())
    for z in range(p[3],ph[k+1][3]):
        g=zone(pg,pb[z][0],pb[z+1][0])
        if 41 not in g: continue
        ins=g[41];s=[];vib=set()
        for y in range(ih[ins][1],ih[ins+1][1]):
            h=zone(ig,ib[y][0],ib[y+1][0])
            if 53 not in h: 
                if 6 in h or 24 in h: vib.add(('vib',h.get(6),h.get(24)))
                continue
            sm=sh[h[53]];s.append((h.get(43,(0,127)),h.get(44,(0,127)),sm[5],round((sm[2]-sm[1])/sm[5],1) if sm[5] else 0,h.get(54,0)&3,h.get(17,0)))
            if h.get(6): vib.add(('vib',h.get(6)))
        keys=sorted({x[0] for x in s});vel=sorted({x[1] for x in s});print('  ',ih[ins][0].split(b'\0')[0].decode(),'Tasten',g.get(43,''),'Vel',g.get(44,''),'| Zonen',len(keys),keys[0],keys[-1],'| Schichten',vel,'| Loop',{x[4] for x in s},'Pan',sorted({x[5] for x in s})[:4],list(vib)[:2])
