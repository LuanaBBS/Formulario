import sys,subprocess,soundfile as sf
from kokoro_onnx import Kokoro
K=Kokoro('kok/k.onnx','kok/v.bin')
def salva(t,p,n=0,voz='pf_dora',tom=2.5):
    x,r=K.create(t,voice=voz,speed=1.05,lang='pt-br'); sf.write(p+'.tmp.wav',x,r); f=2**(tom/12)
    subprocess.check_call(['ffmpeg','-v','error','-y','-i',p+'.tmp.wav','-af',f'asetrate={int(r*f)},atempo={1/f:.5f},aresample=44100','-ac','1',p])
if __name__=='__main__': salva("Voz número um. Pera aí! Quem é essa atrás dele? Essa aí vai de escada!",'kok/op1.wav')
