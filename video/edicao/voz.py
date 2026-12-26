import numpy as np,wave
from kokoro_onnx import Kokoro
K=Kokoro('kok/k.onnx','kok/v.bin')
VOZ,TOM,VEL='pf_dora',2.5,1.12   # voz base, tom (semitons) e velocidade do Miau
def fala(t,voz=VOZ,tom=TOM,vel=VEL):
    f=2**(tom/12); x,r=K.create(t,voice=voz,speed=vel/f,lang='pt-br'); n=int(len(x)/f)
    return np.interp(np.arange(n)*f,np.arange(len(x)),x),r
def salva(t,p,i=0,**k):
    x,r=fala(t,vel=VEL-.07*i,**k); x=x/np.abs(x).max()*.9
    w=wave.open(p,'wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((x*32767).astype('<i2').tobytes());w.close()
