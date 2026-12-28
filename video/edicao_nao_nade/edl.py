import wave,os,json,subprocess,sys
import numpy as np
S='/tmp/claude-0/s/287596134197/scratchpad/'
SR=44100; FPS=30
import importlib
PART=os.environ.get('PART','1'); _p=importlib.import_module('p'+PART); L,SEG,TITULO=_p.L,_p.SEG,_p.TITULO
# gravacoes: A = primeira, B = segunda (quadros, audio, batidas na porta)
SRC={'C':('d/f','video/a.wav',[74.3,83.0,128.3,230.6,294.8])}
def wav(p):
    w=wave.open(p); x=np.frombuffer(w.readframes(-1),'<i2').astype(np.float32)/32768; r=w.getframerate()
    n=int(len(x)*SR/r); x=np.interp(np.arange(n)*r/SR,np.arange(len(x)),x)
    k=np.where(np.abs(x)>.015)[0]; return x[max(0,k[0]-400):k[-1]+2500]
def timeline():
    V={k:wav(S+f'voz/{k}.wav') for k in L}
    t=0;out=[];cues=[]
    for a,b,sp,ls,mood,z0,z1,fx,*sr in SEG:
        need=max([o+len(V[k])/SR+.12 for k,o in ls],default=0)
        base=(b-a)/sp; d=round(max(base,need,.3)*FPS)/FPS
        out.append(dict(t=t,d=d,a=a,b=b,base=base,mood=mood,z0=z0,z1=z1,fx=fx,src=sr[0] if sr else ('A' if PART=='1' else 'B' if PART in '23' else 'C')))
        for k,o in ls: cues.append((t+o,len(V[k])/SR,k))
        t=round((t+d)*FPS)/FPS
    return out,cues,t,V
def srct(s,u):
    if s['a']==s['b']: return s['a']
    # desacelera ate 0.75x; depois segura o ultimo quadro
    dur=min(s['d'],max(s['base'],(s['b']-s['a'])/.75)); return min(s['b'],s['a']+(s['b']-s['a'])*u/dur)
