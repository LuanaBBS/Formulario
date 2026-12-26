import p4,p5,p6,voz,re,difflib,time,numpy as np,sys
from faster_whisper import WhisperModel
from edl import wav,S,SR
t0=time.time(); T={k:v[0] for p in(p4,p5,p6) for k,v in p.L.items()}
for k,t in T.items(): voz.salva(t,S+f'voz/{k}.wav')
print('sintese',round(time.time()-t0),flush=True)
m=WhisperModel('small',compute_type='int8',cpu_threads=4); N=lambda s:re.sub(r'[^\w ]','',s.lower()).strip()
def ouve(p):
    x=wav(p); y=np.interp(np.arange(0,len(x),SR/16000),np.arange(len(x)),x).astype('f4'); return ' '.join(q.text for q in m.transcribe(np.pad(y,4000),language='pt',beam_size=1)[0])
for k,t in T.items():
    p=S+f'voz/{k}.wav'; r=ouve(p); q=difflib.SequenceMatcher(None,N(t),N(r)).ratio()
    if q<.9:
        voz.salva(t,p,2); r2=ouve(p); q2=difflib.SequenceMatcher(None,N(t),N(r2)).ratio()
        if q2<q: voz.salva(t,p)
        print(k,round(q,2),r,'||',round(q2,2),r2,flush=True)
for i,(v,tom) in enumerate([('pf_dora',2.5),('pf_dora',0),('pm_alex',2.5),('pm_santa',0)],1):
    voz.salva(f"Voz número {['um','dois','três','quatro'][i-1]}. Pera aí! Quem é essa atrás dele? Essa aí vai de escada!",S+f'kok/op{i}.wav',voz=v,tom=tom)
print('fim',round(time.time()-t0))
