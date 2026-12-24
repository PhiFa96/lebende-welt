import struct,sys
f=open('/usr/share/sounds/sf3/MuseScore_General_Full.sf3','rb');d=f.read()
def chunks(a,b):
    while a<b:
        i=d[a:a+4];n=struct.unpack('<I',d[a+4:a+8])[0];yield i,a+8,n;a+=8+n+(n&1)
top=list(chunks(0,len(d)))[0]
for i,a,n in chunks(top[1]+4,top[1]+top[2]):
    if i==b'LIST' and d[a:a+4]==b'pdta':
        for j,b,m in chunks(a+4,a+n):
            if j==b'phdr':
                o=[]
                for k in range(0,m-38,38):
                    nm=d[b+k:b+k+20].split(b'\0')[0].decode('latin1');p,bk=struct.unpack('<HH',d[b+k+20:b+k+24]);o.append((bk,p,nm))
                o.sort()
                print(len(o));want=lambda p,b:(p in range(40,80) or p in (8,9,10,11,12,13,14,19,20,46,47,52,53,88,89,91,92,98,112,119)) 
                print('; '.join(f'{b}:{p} {n}' for b,p,n in o if want(p,b) or b>=120))
