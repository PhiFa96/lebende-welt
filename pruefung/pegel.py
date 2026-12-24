# Lautheit, Spitzen, Knackser: python3 pruefung/pegel.py datei.wav …
import sys,json,subprocess,re,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
for f in sys.argv[1:]:
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=framelog=quiet:peak=true','-f','null','-'],capture_output=True,text=True).stderr
    I=re.search(r'I:\s+(-?[\d.]+) LUFS',e);L=re.search(r'LRA:\s+(-?[\d.]+) LU',e);P=re.search(r'Peak:\s+(-?[\d.]+) dBFS',e)
    sr,x=wavfile.read(f);x=x.astype(np.float32)/32768;m=x.mean(1);n=sr*3;st=[]
    # kurzzeitige Lautheit (grob K-bewertet) je 3 s
    k=sosfilt(butter(2,120,'high',fs=sr,output='sos'),m)
    for i in range(0,len(k)-n//2,n): st.append(10*np.log10(np.mean(k[i:i+n]**2)+1e-12))
    # Knackser: einzelne Sprünge weit über der Umgebung im Hochpass
    h=np.abs(sosfilt(butter(4,9000,'high',fs=sr,output='sos'),m));w=441;env=np.convolve(h,np.ones(w)/w,'same')+1e-4;kn=np.where((h/env>28)&(h>.02))[0];kn=kn[np.insert(np.diff(kn)>2000,0,True)] if len(kn) else kn
    print(f.split('/')[-1],'LUFS',I and I.group(1),'LRA',L and L.group(1),'TruePeak',P and P.group(1),'voll ausgesteuert',int((np.abs(x)>.999).sum()),'Knackser?',len(kn),[round(i/sr,2) for i in kn[:6]]);print('   ',' '.join(f'{s:.0f}' for s in st))
