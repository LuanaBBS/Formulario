import wave,re,difflib
from piper import PiperVoice,SynthesisConfig
from faster_whisper import WhisperModel
from edl import *
v=PiperVoice.load(S+'voz/f.onnx'); m=WhisperModel('small',compute_type='int8',cpu_threads=2)
N=lambda s:re.sub(r'[^\w ]','',s.lower())
for k,(t,_) in L.items():
    best=(-1,)
    for i in range(3):
        p=S+f'voz/{k}.wav'; w=wave.open(p,'wb'); v.synthesize_wav(t,w,SynthesisConfig(length_scale=.88+.04*i,noise_scale=.75-.1*i,noise_w_scale=.8-.2*i)); w.close()
        x=wav(p); y=np.interp(np.arange(0,len(x),SR/16000),np.arange(len(x)),x).astype('f4'); y=np.pad(y,4000)
        r=' '.join(q.text for q in m.transcribe(y,language='pt',beam_size=1)[0]); q=difflib.SequenceMatcher(None,N(t),N(r).strip()).ratio()
        if q>best[0]: best=(q,open(p,'rb').read(),r,len(x)/SR)
        if q>.93: break
    open(p,'wb').write(best[1]); print(k,round(best[0],2),round(best[3],2),best[2] if best[0]<.93 else '')
print('TOTAL',PART,timeline()[2])
