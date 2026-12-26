import wave
from piper import PiperVoice,SynthesisConfig
from edl import *
v=PiperVoice.load(S+'voz/f.onnx')
for k,(t,_) in L.items():
    w=wave.open(S+f'voz/{k}.wav','wb'); v.synthesize_wav(t,w,SynthesisConfig(length_scale=.86,noise_scale=.8,noise_w_scale=.9)); w.close()
o,c,T,_=timeline(); print('total',T)
for s in o: print(round(s['t'],2),round(s['d'],2),s['a'],'base',round(s['base'],2))
print([(k,round(d,2)) for _,d,k in c])
