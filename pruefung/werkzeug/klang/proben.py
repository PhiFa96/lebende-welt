# Einzeltöne aus der SoundFont (MIT) rendern, schleifen, angleichen, als MP3-Band je Instrument ablegen
import numpy as np, struct, subprocess, json, sys, os
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
from concurrent.futures import ThreadPoolExecutor
SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; SR=44100
S=lambda a,b,s:list(range(a,b+1,s))
# Name: Liste von (Bank, Programm, Tasten), Art h = gehalten, a = klingt aus; Länge in Sekunden; Anschlag
INS={
 'vl':([(20,49,S(55,99,4))],'h',2.3,96),'va':([(30,49,S(48,88,4))],'h',2.3,96),'vc':([(40,49,S(36,80,4))],'h',2.3,96),'kb':([(50,49,S(28,60,4))],'h',2.3,96),
 'tr':([(40,44,[36,41,46,51]),(20,44,S(56,96,5))],'h',2.0,96),'pz':([(50,45,[28,33,38]),(40,45,[43,48,53]),(20,45,S(58,98,5))],'a',1.1,100),
 'vs':([(0,40,S(55,99,4))],'h',2.4,96),'cs':([(0,42,S(36,80,4))],'h',2.4,96),
 'fl':([(0,73,S(60,96,4))],'h',2.3,92),'pc':([(0,72,S(74,104,6))],'h',1.8,92),'ob':([(0,68,S(58,90,4))],'h',2.3,92),'eh':([(0,69,S(52,80,4))],'h',2.3,92),
 'kl':([(0,71,S(50,90,4))],'h',2.3,96),'fg':([(0,70,S(34,74,4))],'h',2.3,96),'hn':([(0,60,S(37,77,4))],'h',2.3,104),'tp':([(0,56,S(52,84,4))],'h',2.1,104),
 'ps':([(0,57,S(36,72,4))],'h',2.1,104),'tb':([(0,58,S(26,62,4))],'h',2.1,104),'ch':([(0,52,S(43,83,4))],'h',2.5,96),
 'pk':([(0,47,[38,42,46,50,55])],'a',2.4,112),'hf':([(0,46,S(28,100,6))],'a',2.6,100),'ce':([(0,8,S(60,105,5))],'a',2.2,92),'gl':([(0,9,S(79,109,5))],'a',2.4,84),'rg':([(0,14,[60,65,70,75,79])],'a',4.2,100),
 'sz':([(128,48,[(38,58,.45),(38,112,.55),(36,60,1.8),(36,118,2.4),(57,112,4.2),(59,80,3.2),(81,96,2.0),(80,96,.35),(76,100,.35),(77,100,.35),(56,100,.6),(54,96,.6),(84,90,3.0),(85,96,.35)]),(128,58,[(93,96,3.0)])],'s',0,0)}
def var(n):
    o=[n&127];n>>=7
    while n:o.insert(0,(n&127)|128);n>>=7
    return bytes(o)
def midi(path,notes,bank,prog): # notes: (Beginn s, Dauer s, Taste, Anschlag); 1000 Ticks je Sekunde
    ch=9 if bank==128 else 0;ev=[(0,bytes([0xB0|ch,0,0 if bank==128 else bank])),(0,bytes([0xC0|ch,prog])),(0,bytes([0xB0|ch,7,100])),(0,bytes([0xB0|ch,10,64])),(0,bytes([0xB0|ch,91,0])),(0,bytes([0xB0|ch,93,0]))]
    for t,d,k,v in notes:ev+=[(int(t*1000),bytes([0x90|ch,k,v])),(int((t+d)*1000),bytes([0x80|ch,k,0]))]
    ev.sort(key=lambda e:e[0]);b=b'\0\xff\x51\x03'+struct.pack('>I',500000)[1:];p=0
    for t,m in ev:b+=var(t-p)+m;p=t
    b+=b'\0\xff\x2f\0';open(path,'wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,500)+b'MTrk'+struct.pack('>I',len(b))+b)
def render(tag,notes,bank,prog):
    midi(f'roh/{tag}.mid',notes,bank,prog);subprocess.run(['fluidsynth','-ni','-q','-g','0.35','-R','0','-C','0','-r',str(SR),'-O','float','-T','wav','-F',f'roh/{tag}.wav',SF,f'roh/{tag}.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    r=subprocess.run(['ffmpeg','-v','error','-i',f'roh/{tag}.wav','-f','f32le','-ac','2','-'],capture_output=True).stdout;x=np.frombuffer(r,np.float32).reshape(-1,2).astype(float);os.remove(f'roh/{tag}.wav');return x.mean(1)
# Lautheit nach BS.1770 (K-Filter), damit hohe und tiefe Töne gleich stark wirken
def kf(x):
    b1,a1=[1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585];b2,a2=[1,-2,1],[1,-1.99004745483398,.99007225036621];return lfilter(b2,a2,lfilter(b1,a1,x))
def loud(x):return np.sqrt(np.mean(kf(x)**2)+1e-12)
def env(x,w=.012):
    n=int(w*SR);return np.sqrt(np.convolve(x*x,np.ones(n)/n,'same')+1e-14)
def onset(x):
    e=env(x,.004);m=e.max();return max(0,int(np.argmax(e>m*.03))-int(.004*SR))
def loop(x,D):
    X=int(.16*SR);best=(-2,)
    for ls in range(int((D-1.45)*SR),int((D-1.05)*SR),int(.02*SR)):
        w=x[ls-X:ls];lo,hi=ls+int(1.0*SR)-X,int(D*SR)+int(.15*SR);y=x[lo:hi];c=fftconvolve(y,w[::-1],'valid');e=np.sqrt(np.convolve(y*y,np.ones(X),'valid')*np.sum(w*w)+1e-12);r=c/e;k=int(np.argmax(r))
        if r[k]>best[0]:best=(r[k],ls,lo+k+X)
    q,ls,le=best;y=x[:le].copy();f=(np.arange(X)+.5)/X;a,b=y[le-X:le],x[ls-X:ls]*np.sqrt(np.sum(x[le-X:le]**2)/np.sum(x[ls-X:ls]**2))
    s=np.sum(x[le-int(.5*SR):le]**2);t=np.sum(x[ls:ls+int(.5*SR)]**2);g=np.sqrt(t/s) # Schweller über die Schleife ausgleichen
    ramp=np.ones(le);ramp[ls:le]=np.linspace(1,g,le-ls);y*=ramp;a=y[le-X:le];b=x[ls-X:ls]
    y[le-X:le]=a*(1-f)+b*f if q>.6 else a*np.cos(f*np.pi/2)+b*np.sin(f*np.pi/2);return np.concatenate([y,x[ls:ls+int(.12*SR)]]),ls/SR,le/SR,q
def f0(x,m):
    x=x[int(.6*SR):int(1.4*SR)];p=SR/(440*2**((m-69)/12));n=max(1,min(14,int(1500/p)));lag=np.arange(int(p*n*.97),int(p*n*1.03)+2);r=np.array([np.dot(x[:-l],x[l:])/np.sqrt(np.dot(x[:-l],x[:-l])*np.dot(x[l:],x[l:])) for l in lag]);k=int(np.argmax(r))
    if 0<k<len(r)-1:d=(r[k-1]-r[k+1])/(2*(r[k-1]-2*r[k]+r[k+1]));
    else:d=0
    return 1200*np.log2(p*n/(lag[k]+d)),r[k]
def make(name):
    groups,art,D,vel=INS[name];out=[np.zeros(int(.1*SR))];out[0][int(.05*SR)]=.7;pos=.1;tab=[];rep=[]
    for gi,(bk,pr,keys) in enumerate(groups):
        if art=='s':ns=[(.5+i*8,min(d,6) if bk==128 and pr==58 else .4,k,v) for i,(k,v,d) in enumerate(keys)]
        else:ns=[(.5+i*8,5.5 if art=='h' else 7,k,vel) for i,k in enumerate(keys)]
        x=render(f'{name}{gi}',ns,bk,pr)
        for i,k in enumerate(keys):
            key=k if art!='s' else k[0];d=D if art!='s' else k[2];y=x[int((.45+i*8)*SR):int((.5+i*8+6.5)*SR)];y=y-np.mean(y);y=y[onset(y):]
            if art=='h':
                z,ls,le,q=loop(y,D);e=env(z,.02);st=np.median(e[int(ls*SR):int(le*SR)]);att=float(np.argmax(e>st*.6))/SR;g=.1/loud(z[int(ls*SR):int(le*SR)]);z=z*g;c,r=f0(y,key);tab.append([key,round(pos,4),round(att,3),round(ls,5),round(le,5),round(float(c)) if r>.85 and abs(c)<30 else 0]);rep.append(f'{key}:{q:.2f}/{att:.2f}s/{c:+.0f}c/{20*np.log10(abs(z).max()):.0f}')
            else:
                n=int(d*SR);z=y[:n].copy();fo=int(min(.35,d*.4)*SR);z[-fo:]*=np.cos(np.linspace(0,np.pi/2,fo))**2;g=.1/loud(z[:int(min(.35,d)*SR)]) if art=='a' else .5/max(abs(z).max(),1e-9);z=z*g;pk=abs(z).max();z*=min(1,.93/pk);tab.append([key,round(pos,4),round(d,3)]);rep.append(f'{key}:{20*np.log10(abs(z).max()):.0f}')
            z=np.concatenate([z,np.zeros(int(.06*SR))]);z[:44]*=np.linspace(0,1,44);out.append(z);pos=sum(len(q) for q in out)/SR
    y=np.concatenate(out);y=y*min(1,.97/abs(y).max());subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-q:a','5','-compression_level','0',f'klang/{name}.mp3'],input=y.astype(np.float32).tobytes(),check=True)
    return name,tab,rep,len(y)/SR,os.path.getsize(f'klang/{name}.mp3')
if __name__=='__main__':
    names=sys.argv[1:] or list(INS)
    with ThreadPoolExecutor(1) as ex:res=list(ex.map(make,names))
    for n,t,r,s,b in res:json.dump(t,open(f'roh/{n}.json','w'));print(n,f'{s:.0f}s {b//1024}K',' '.join(r)[:260])
    print('gesamt',sum(r[3] for r in res),'s',sum(r[4] for r in res)//1024,'KB')
