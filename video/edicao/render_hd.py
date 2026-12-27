from edl import *
import cv2,math
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1)
W,H=1080,1920
INTER=[l.split(':')[0] for l in subprocess.check_output(['fc-list']).decode().split('\n') if 'Inter' in l]
def font(sz):
    b=[p for p in INTER if 'Black' in p and 'Italic' not in p and 'Display' not in p]
    if b: return ImageFont.truetype(b[0],sz)
    f=ImageFont.truetype([p for p in INTER if 'Italic' not in p][0],sz); f.set_variation_by_name('Black'); return f
EMO=ImageFont.truetype(subprocess.check_output(['fc-match','-f','%{file}','Noto Color Emoji']).decode(),109)
segs,cues,T,_=timeline()
isemo=lambda w:ord(w[0])>0x2000
def chunks(txt):
    out=[];cur=[]
    for w in txt.split():
        if isemo(w):
            (cur if cur else out[-1]).append(w); continue
        n=[x for x in cur if not isemo(x)]
        if cur and (len(n)>=3 or len(' '.join(n+[w]))>15): out.append(cur);cur=[]
        cur=cur+[w]
        if w[-1] in '.!?:' and len(w)>1: out.append(cur);cur=[]
    if cur: out.append(cur)
    return out
def capimg(ws):
    sz=100; f=font(sz)
    ww=lambda w:120 if isemo(w) else f.getlength(w.upper())
    while sum(map(ww,ws))+26*(len(ws)-1)>880: sz-=4;f=font(sz)
    tw=sum(map(ww,ws))+26*(len(ws)-1)
    im=Image.new('RGBA',(int(tw)+80,210)); d=ImageDraw.Draw(im); x=40
    for w in ws:
        if isemo(w):
            e=Image.new('RGBA',(140,140)); ImageDraw.Draw(e).text((0,8),w,font=EMO,embedded_color=True); e=e.crop(e.getbbox()).resize((110,110)); im.alpha_composite(e,(int(x),50))
        else:
            hot=w.isupper() and sum(c.isalpha() for c in w)>1
            d.text((x+5,111),w.upper(),font=f,fill=(0,0,0,150),stroke_width=11,stroke_fill=(0,0,0,150),anchor='lm')
            d.text((x,105),w.upper(),font=f,fill=(255,222,40) if hot else 'white',stroke_width=10,stroke_fill='black',anchor='lm')
        x+=ww(w)+26
    return im
CAPS=[]
for t,d,k in cues:
    cs=chunks(L[k][1]); n=[sum(len(w) for w in c if not isemo(w))+2 for c in cs]; u=t
    for i,c in enumerate(cs):
        e=u+d*n[i]/sum(n); CAPS.append([u,e,capimg(c)]); u=e
    CAPS[-1][1]+=.3
for i in range(len(CAPS)-1): CAPS[i][1]=min(CAPS[i][1],CAPS[i+1][0])
CATS={(m,a,b):Image.open(S+f'miau/f_{m}{a}{b}.png').convert('RGBA') for m in('medo','susp','ok','feliz') for a in(0,1) for b in(0,1)}
def title():
    f=font(46); t=TITULO; w=f.getlength(t); im=Image.new('RGBA',(int(w)+70,84)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,im.width-1,83),24,fill=(190,20,35),outline='white',width=4); d.text((im.width/2,43),t,font=f,fill='white',anchor='mm'); return im
TIT=title()
yy,xx=np.mgrid[0:H,0:W]; VIG=(1-.45*np.clip(((xx/W-.5)**2*2.2+(yy/H-.45)**2*2),0,1))[...,None].astype(np.float32)
LUT=(255*(np.arange(256)/255)**.72).astype(np.uint8)
cache={}
GH=1200; GY=720; BW=252
BG=Image.open(S+'miau/bg.png').convert('RGB'); MIC=Image.open(S+'miau/mic.png').convert('RGBA')
NOMES=[(139.25,139.68,112),(139.68,140,146),(42,55.2,178),(55.2,59,75),(66,76.5,165),(140,141.5,192),(155.8,162.3,194),(176.8,188.2,150),(193,194,175)]
def limpa(im,t):
    """apaga nomes de outros jogadores que aparecem na tela"""
    m=np.zeros(im.shape[:2],'u1'); a=im.astype(int); B,G,R=a[...,0],a[...,1],a[...,2]
    g8=im.min(2); th=cv2.morphologyEx(g8,cv2.MORPH_TOPHAT,np.ones((7,7),'u1')); q=(a.min(2)>115)|((th>(2 if (131.5<t<139.25 or 139.95<t<140.8) else 16))&(im.max(2).astype(int)-g8<30)); xm=next((x for i,f,x in NOMES if i<=t<=f),140); m[25:118,:xm]=q[25:118,:xm]
    o=(R>120)&(G>70)&(B<110)&(R-B>50); 
    if not 131<t<136: m[208:238,318:480]=o[208:238,318:480]
    if 269<t<273: m[244:268,140:440]=(a.min(2)>70)[244:268,140:440]
    if not (42<t<295.2): return im
    return cv2.inpaint(im,cv2.dilate(m,np.ones((3,3),'u1'),iterations=2),3,cv2.INPAINT_TELEA) if m.any() else im
def limpa_hd(im,t):
    """acha os nomes na versao pequena e apaga so aquele trecho na imagem original"""
    h,w=im.shape[:2]; p=cv2.resize(im,(610,280),interpolation=cv2.INTER_AREA); q=limpa(p,t)
    m=(cv2.absdiff(p,q).max(2)>(0 if 131.5<t<140.8 else 3)).astype('u1')*255
    if not m.any(): return im
    m=cv2.dilate(m,np.ones((5,5),'u1')); ys,xs=np.where(m); a,b,c,d=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    A,B,C,D=a*h//280,b*h//280,c*w//610,d*w//610; sz=(D-C,B-A)
    f=(cv2.resize(m[a:b,c:d],sz).astype(np.float32)/255)[...,None]; g=cv2.resize(q[a:b,c:d],sz,interpolation=cv2.INTER_CUBIC)
    im[A:B,C:D]=(im[A:B,C:D]*(1-f)+g*f).astype('u1'); return im
def src(t,k):
    i=min(9021,max(1,int(t*30+1e-6)+1))
    if i not in cache: cache.clear(); cache[i]=cv2.LUT(limpa_hd(cv2.imread(S+f'd/f/{i:05d}.jpg'),t),LUT)
    return cache[i]
VG=VIG[:GH]*0+1; gy,gx=np.mgrid[0:GH,0:W]; VG=(1-.4*np.clip((gx/W-.5)**2*2.2+(gy/GH-.45)**2*2,0,1))[...,None].astype(np.float32)
def frame(n):
    t=n/FPS; s=[q for q in segs if q['t']<=t+1e-6][-1]; u=t-s['t']; p=u/s['d']; st=srct(s,u)
    im=src(st,'C'); h,w=im.shape[:2]; fz=s['a']==s['b']; e=1-(1-min(1,p*2.2))**3 if fz else p*p*(3-2*p)
    cx,cy,z=[a+(b-a)*e for a,b in zip(s['z0'],s['z1'])]; sh=0
    if not fz and s['base'] and (s['b']-s['a'])/s['base']<2.5:
        for b in SRC['C'][2]:
            if 0<=st-b<.4: sh=20*(1-(st-b)/.4)
    if fz and u<.25: sh=14*(1-u/.25)
    if sh and z<1.06: z=1.06
    z=1+(z-1)*.85; cw,ch=BW/610*w/z,h/z; x0=min(max(cx*w-cw/2,0),w-cw); y0=min(max(cy*h-ch/2,0),h-ch); k=W/cw
    o=cv2.warpAffine(im,np.float32([[k,0,-x0*k+sh*math.sin(n*2.9)],[0,GH/ch,-y0*GH/ch+sh*math.cos(n*3.7)]]),(W,GH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    o=cv2.addWeighted(o,1.15,cv2.GaussianBlur(o,(0,0),2),-.15,0).astype(np.float32)*VG
    red=s['mood']=='medo' and (fz or sh)
    if red: o[...,2]*=1.2; o[...,:2]*=.88
    fl=max(0,.5*(1-u/.12)) if fz else 0; t1=segs[1]['t']
    if t>=t1: fl=max(fl,max(0,.6*(1-(t-t1)/.15)))
    o=np.clip(o+255*fl,0,255).astype(np.uint8)
    out=Image.new('RGB',(W,H)); bg=BG
    if red: bg=Image.blend(BG,Image.new('RGB',BG.size,(190,10,30)),.45)
    out.paste(bg,(0,0)); vo=any(a<=t<a+d for a,d,_ in cues); c=CATS[(s['mood'],int(vo and n%8<4),int(n%100<4))]
    bx=int(7*math.sin(n*2.3)) if s['mood']=='medo' else int(5*math.sin(n*.06)); by=int(-14*abs(math.sin(n*.35))) if vo else int(4*math.sin(n*.1))
    if fz: k2=1.12; c=c.resize((int(560*k2),int(686*k2)),Image.BILINEAR)
    out.paste(c,((W-c.width)//2+bx,(125 if fz else 165)+by),c); out.paste(MIC,(700,480),MIC)
    out.paste(Image.fromarray(o[...,::-1]),(0,GY)); d=ImageDraw.Draw(out); d.rectangle((0,GY-6,W,GY+5),fill=(255,208,66))
    out.paste(TIT,((W-TIT.width)//2,96),TIT)
    for a,b,q in CAPS:
        if a<=t<b:
            g=min(1,(t-a)/.1); sc=.7+.3*g+.1*math.sin(math.pi*g); q=q.resize((int(q.width*sc),int(q.height*sc)),Image.BILINEAR)
            out.paste(q,((W-q.width)//2,GY+20-q.height//2),q); break
    return out
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]); N=round(T*FPS); r=range(N*a//b,N*(a+1)//b)
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-threads','1',S+f'x{PART}_{a}.mp4'],stdin=subprocess.PIPE)
    for n in r: p.stdin.write(frame(n).tobytes())
    p.stdin.close(); assert p.wait()==0
