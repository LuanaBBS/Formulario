from edl import *
rng=np.random.default_rng(3)
segs,cues,T,V=timeline(); N=int(T*SR)+SR
GA={k:np.frombuffer(wave.open(S+v[1]).readframes(-1),'<i2').astype(np.float32)/32768 for k,v in SRC.items()}
G=np.zeros(N);M=np.zeros(N);F=np.zeros(N);VO=np.zeros(N)
def add(b,x,t,v=1.):
    i=int(t*SR); x=x[:max(0,len(b)-i)]; b[i:i+len(x)]+=x*v
tt=lambda d:np.arange(int(d*SR))/SR
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
def boom():
    t=tt(1.6); return np.tanh(2.5*np.sin(2*np.pi*(38*t+60/9*(1-np.exp(-9*t))))*np.exp(-2.6*t))*.8+lp(rng.normal(size=len(t)),12)*np.exp(-14*t)*.8
def whoosh():
    t=tt(.5); return lp(rng.normal(size=len(t)),14)*np.sin(np.pi*t/.5)**2*.9
def ding():
    t=tt(1.2); return (np.sin(2*np.pi*1318*t)+.5*np.sin(2*np.pi*2637*t)+.6*np.sin(2*np.pi*1046*t)*(t>.13))*np.exp(-4*t)*.22
def riser():
    t=tt(1.5); return np.sin(2*np.pi*(180*t+160*t*t))*(t/1.5)**2*.18+lp(rng.normal(size=len(t)),6)*(t/1.5)**3*.35
FX=dict(boom=boom,whoosh=whoosh,ding=ding,riser=riser)
VOL=dict(boom=.55,whoosh=.35,ding=.6,riser=.5)
for s in segs:
    n=int(s['d']*SR); g=GA[s['src']]
    if s['a']!=s['b']:
        u=np.arange(n)/SR; dur=min(s['d'],max(s['base'],(s['b']-s['a'])/.75))
        sp=(s['b']-s['a'])/dur; x=np.interp((s['a']+u*sp)*SR,np.arange(len(g)),g,right=0); x[u>dur]=0
        f=np.minimum(1,np.minimum(np.arange(n),np.arange(n)[::-1])/400); add(G,x*f,s['t'],(.8 if sp>2.5 else 2.2)*(.5 if s['src']=='C' else 1))
    for k,o in s['fx']: add(F,FX[k](),s['t']+o,VOL[k])
# trilha original: drone grave + batimento
t=np.arange(N)/SR
for f,a in [(55,.5),(55.4,.5),(82.4,.25),(110.3,.18),(130.8,.1),(155.6,.07)]: M+=a*np.sin(2*np.pi*f*t+f)*(.7+.3*np.sin(2*np.pi*t/(5+f/40)))
M*=.10
for b in np.arange(0,T,.9):
    q=tt(.3); h=np.sin(2*np.pi*(48*q+3*(1-np.exp(-20*q))))*np.exp(-13*q); add(M,h,b,.30); add(M,h,b+.22,.18)
for b,n in zip(np.arange(0,T,1.8),np.tile([440,523.3,493.9,622.3],40)):
    q=tt(1.7); add(M,np.sin(2*np.pi*n*q+.8*np.sin(2*np.pi*n*2*q)*np.exp(-5*q))*np.exp(-3*q),b,.035)
for a,d,k in cues: add(VO,V[k]/np.abs(V[k]).max(),a,.75)
env=lp(np.abs(VO),4000); duck=1-.6*np.clip(env/.05,0,1)
mix=VO+(np.tanh(G)*.9+M)*duck+F*(1-.35*np.clip(env/.05,0,1))
mix=np.tanh(mix*1.05)[:int(T*SR)]; mix[-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))
w=wave.open(S+f'mix{PART}.wav','wb');w.setparams((1,2,SR,0,'NONE',''));w.writeframes((mix*30000).astype('<i2').tobytes());w.close()
