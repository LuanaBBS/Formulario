import wave,os,json,subprocess,sys
import numpy as np
S='/tmp/claude-0/s/951961968984/scratchpad/'
SR=44100; FPS=30
# id: (texto falado, legenda, palavras em destaque)
L={
'hook':("Isso aqui quer entrar no meu elevador.","ISSO AQUI quer ENTRAR no meu ELEVADOR 💀"),
'job':("Meu trabalho é simples: só pode entrar humano.","Meu trabalho é simples: só entra HUMANO"),
'man':("Esse tem rosto. Pode entrar!","Esse tem rosto. PODE ENTRAR 👍"),
'noite':("Boa noite, senhor...","Boa noite, senhor..."),
'rosto':("Cadê o rosto dele?","CADÊ O ROSTO DELE?! 😱"),
'fecha':("Fecha, fecha, fecha!","FECHA FECHA FECHA!"),
'bravo':("E ainda ficou bravo.","E ainda ficou BRAVO 😭"),
'vovo':('Olha, um velhinho fofo! Pode entrar!', 'Olha, um velhinho FOFO! PODE ENTRAR 👴'),
'atras':("Pera aí. Quem é essa atrás dele?","Pera aí... QUEM É ESSA atrás dele?! 👀"),
'escada':("Essa aí vai de escada!","Essa aí vai de ESCADA!"),
'nem':("Esse aqui nem tentou disfarçar!","Esse aqui NEM TENTOU disfarçar 💀"),
'bater':("Não adianta bater, amigo!","NÃO ADIANTA bater, amigo!"),
'menina':("Ai, uma menininha. Tadinha!","Ai, uma menininha. TADINHA 🥺"),
'aquilo':("E o que é aquilo atrás dela?","E o que é AQUILO atrás dela?! 😨"),
'panico':("Desculpa, menininha! Eu entrei em pânico!","Desculpa, menininha! Eu entrei em PÂNICO 😭"),
'ninguem':('Não tem ninguém. Isso é pior ainda!', 'Não tem NINGUÉM. Isso é PIOR ainda'),
'porta':("Essa porta abriu sozinha.","Essa porta ABRIU SOZINHA... 😰"),
'pedreiro':("Ah! É só o pedreiro. Entra, chefe!","Ah! É só o PEDREIRO. ENTRA, chefe 👷"),
'fim':("Três pessoas salvas e uma menina abandonada. Você teria deixado ela entrar?","TRÊS pessoas salvas e uma menina ABANDONADA. VOCÊ teria deixado ela ENTRAR? 👇"),
}
C=(.5,.5,1.0)
# src0, src1 (iguais=congela), velocidade, [(fala,offset)], humor, zoom ini, zoom fim, sfx[(nome,offset)]
SEG=[
(33.0,34.68,1,[('hook',.05)],'medo',(.66,.32,1.5),(.68,.27,2.1),[('boom',0),('boom',1.45)]),
(2.3,4.9,1.1,[('job',.1)],'ok',C,(.5,.45,1.06),[('whoosh',0)]),
(4.9,6.7,1,[('man',0)],'feliz',(.5,.45,1.06),(.45,.35,1.3),[('ding',1.2)]),
(8.8,12.9,3.6,[],'ok',C,C,[('whoosh',0)]),
(13.1,14.55,1,[('noite',.1)],'feliz',C,(.49,.4,1.25),[]),
(14.6,14.6,1,[('rosto',.1)],'medo',(.485,.354,2.6),(.485,.354,3.3),[('boom',0)]),
(14.6,16.05,1,[('fecha',0)],'medo',(.5,.42,1.25),C,[]),
(16.05,17.6,1,[('bravo',.95)],'medo',(.3,.35,1.3),(.3,.35,1.45),[]),
(17.6,20.0,3.6,[],'ok',C,C,[('whoosh',0)]),
(20.2,22.7,1.1,[('vovo',.15)],'feliz',C,(.55,.4,1.2),[]),
(22.8,22.8,1,[('atras',.05)],'susp',(.533,.378,2.2),(.533,.378,3.6),[('boom',.3)]),
(22.8,25.55,1.35,[('escada',.95)],'medo',(.5,.42,1.15),C,[('ding',.75)]),
(25.55,26.9,1,[],'medo',(.3,.35,1.3),(.3,.35,1.45),[]),
(26.9,30.3,4,[],'ok',C,C,[('whoosh',0)]),
(30.5,33.1,1.15,[('nem',.6)],'medo',C,(.62,.36,1.5),[('boom',.5)]),
(33.1,35.2,1,[('bater',.1)],'medo',(.66,.32,1.7),(.68,.27,2.1),[]),
(35.2,37.0,3.6,[],'ok',C,C,[('whoosh',0)]),
(37.6,39.45,1,[('menina',1.1)],'feliz',C,(.62,.42,1.3),[]),
(39.45,39.45,1,[('aquilo',.05)],'susp',(.535,.39,2.2),(.535,.385,3.8),[('boom',.3)]),
(39.45,42.0,1,[('panico',.15)],'medo',(.6,.42,1.3),(.665,.385,1.9),[]),
(42.0,43.6,3.6,[],'ok',C,C,[('whoosh',0)]),
(44.2,48.9,1.9,[('ninguem',.3)],'susp',C,(.53,.35,1.6),[]),
(49.5,53.2,4.5,[],'ok',C,C,[('whoosh',0)]),
(56.2,58.2,1,[('porta',.35)],'susp',C,(.38,.38,1.8),[('riser',0)]),
(58.2,61.9,1.3,[('pedreiro',.7)],'feliz',(.42,.38,1.7),(.46,.36,1.1),[('ding',2.6)]),
(62.6,66.2,.75,[('fim',.1)],'susp',C,(.5,.45,1.12),[('whoosh',0)]),
]
def wav(p):
    w=wave.open(p); x=np.frombuffer(w.readframes(-1),'<i2').astype(np.float32)/32768; r=w.getframerate()
    n=int(len(x)*SR/r); x=np.interp(np.arange(n)*r/SR,np.arange(len(x)),x)
    k=np.where(np.abs(x)>.015)[0]; return x[max(0,k[0]-400):k[-1]+2500]
def timeline():
    V={k:wav(S+f'voz/{k}.wav') for k in L}
    t=0;out=[];cues=[]
    for a,b,sp,ls,mood,z0,z1,fx in SEG:
        need=max([o+len(V[k])/SR+.12 for k,o in ls],default=0)
        base=(b-a)/sp; d=round(max(base,need,.3)*FPS)/FPS
        out.append(dict(t=t,d=d,a=a,b=b,base=base,mood=mood,z0=z0,z1=z1,fx=fx))
        for k,o in ls: cues.append((t+o,len(V[k])/SR,k))
        t=round((t+d)*FPS)/FPS
    return out,cues,t,V
def srct(s,u):
    if s['a']==s['b']: return s['a']
    # desacelera ate 0.75x; depois segura o ultimo quadro
    dur=min(s['d'],max(s['base'],(s['b']-s['a'])/.75)); return min(s['b'],s['a']+(s['b']-s['a'])*u/dur)
