import sys,glob,numpy as np
from scipy.io import wavfile
out=[]
for f in sorted(glob.glob(sys.argv[1]+'/i_*.wav')):
    sr,x=wavfile.read(f);x=x.astype(np.float64)/32768;m=x.mean(1);a=int(.1*sr);seg=m[a:a+int(1.6*sr)]
    # A-bewertete Stärke, grob über das Spektrum
    X=np.abs(np.fft.rfft(seg*np.hanning(len(seg)),4*len(seg)));fr=np.fft.rfftfreq(4*len(seg),1/sr);ff=np.maximum(fr,1)
    A=(12194**2*ff**4)/((ff**2+20.6**2)*np.sqrt((ff**2+107.7**2)*(ff**2+737.9**2))*(ff**2+12194**2))
    lauf=[]
    n=int(.12*sr)
    for i in range(0,len(seg)-n,n//2):
        S=np.abs(np.fft.rfft(seg[i:i+n]*np.hanning(n)));g=np.fft.rfftfreq(n,1/sr);g=np.maximum(g,1);B=(12194**2*g**4)/((g**2+20.6**2)*np.sqrt((g**2+107.7**2)*(g**2+737.9**2))*(g**2+12194**2));lauf.append(np.sqrt(np.sum((S*B)**2))/n)
    lauf=20*np.log10(np.max(lauf)+1e-12)
    band=(fr>40)&(fr<3000);pk=fr[band][np.argmax(X[band])]
    out.append((lauf,f.split('/i_')[1][:-4],20*np.log10(np.abs(x).max()+1e-9),pk))
for l,n,p,k in sorted(out): print(f'{n:12s} laut {l:6.1f}  Spitze {p:6.1f}  stärkster Teilton {k:7.1f} Hz = MIDI {69+12*np.log2(k/440):.2f}')
