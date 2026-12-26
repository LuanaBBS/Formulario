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
# mascote original: gatinho ascensorista
def cat(mood,talk,blink):
    k=3; im=Image.new('RGBA',(300*k,300*k)); d=ImageDraw.Draw(im)
    s=lambda *a:[v*k for v in a]; o=(22,18,34); fur=(150,112,235) ; lt=(236,226,255)
    P=lambda pts,f:(d.polygon([(x*k,y*k) for x,y in pts],fill=f),d.line([(x*k,y*k) for x,y in pts+pts[:2]],fill=o,width=7*k,joint='curve'))
    d.rounded_rectangle(s(75,215,225,330),40*k,fill=(170,30,45),outline=o,width=7*k)
    for y in(262,284): d.ellipse(s(144,y,156,y+12),fill=(255,205,70))
    ear=18 if mood=='medo' else 0
    P([(58,130),(48-ear,48+ear*2),(125,85)],fur); P([(242,130),(252+ear,48+ear*2),(175,85)],fur)
    d.ellipse(s(45,75,255,245),fill=fur,outline=o,width=7*k); d.ellipse(s(105,170,195,235),fill=lt)
    d.rounded_rectangle(s(100,42,200,92),12*k,fill=(170,30,45),outline=o,width=7*k); d.rectangle(s(104,74,196,84),fill=(255,205,70))
    r={'medo':31,'susp':25,'ok':25,'feliz':25}[mood]
    for cx in(108,192):
        cy=150
        if mood=='feliz': d.arc(s(cx-22,cy-14,cx+22,cy+26),190,350,fill=o,width=9*k)
        elif blink: d.line(s(cx-20,cy,cx+20,cy),fill=o,width=8*k)
        else:
            d.ellipse(s(cx-r,cy-r,cx+r,cy+r),fill='white',outline=o,width=5*k); p=8 if mood=='medo' else 13; dx=8 if mood=='susp' else 0
            d.ellipse(s(cx-p+dx,cy-p,cx+p+dx,cy+p),fill=o)
            if mood=='susp': d.pieslice(s(cx-r-2,cy-r-2,cx+r+2,cy+r+2),180,360,fill=fur); d.line(s(cx-r,cy,cx+r,cy),fill=o,width=6*k)
    d.polygon(s(142,180,158,180,150,190),fill=(255,130,160))
    if talk or mood=='medo':
        h=(30 if talk else 14); d.ellipse(s(134,194,166,194+h),fill=(110,20,45),outline=o,width=4*k)
    else: d.arc(s(130,180,150,206),10,170,fill=o,width=5*k); d.arc(s(150,180,170,206),10,170,fill=o,width=5*k)
    if mood=='medo': d.ellipse(s(228,96,246,124),fill=(120,205,255),outline=o,width=3*k)
    return im.resize((270,270),Image.LANCZOS)
CATS={(m,a,b):cat(m,a,b) for m in('medo','susp','ok','feliz') for a in(0,1) for b in(0,1)}
def title():
    f=font(46); t='SÓ ENTRA HUMANO'; w=f.getlength(t); im=Image.new('RGBA',(int(w)+70,84)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,im.width-1,83),24,fill=(190,20,35),outline='white',width=4); d.text((im.width/2,43),t,font=f,fill='white',anchor='mm'); return im
TIT=title()
yy,xx=np.mgrid[0:H,0:W]; VIG=(1-.45*np.clip(((xx/W-.5)**2*2.2+(yy/H-.45)**2*2),0,1))[...,None].astype(np.float32)
LUT=(255*(np.arange(256)/255)**.72).astype(np.uint8)
BANGS=[16.8,26.1,34.6]
cache={}
def src(t):
    i=min(1991,max(1,int(t*30+1e-6)+1))
    if i not in cache: cache.clear(); cache[i]=cv2.LUT(cv2.imread(S+f'src/f/{i:05d}.jpg'),LUT)
    return cache[i]
def frame(n):
    t=n/FPS; s=[q for q in segs if q['t']<=t+1e-6][-1]; u=t-s['t']; p=u/s['d']; st=srct(s,u)
    im=src(st); h,w=im.shape[:2]
    fz=s['a']==s['b']; e=1-(1-min(1,p*(2.2 if fz else 1)))**3 if fz else p*p*(3-2*p)
    cx,cy,z=[a+(b-a)*e for a,b in zip(s['z0'],s['z1'])]
    sh=0
    if not fz and s['base'] and (s['b']-s['a'])/s['base']<2.5:
        for b in BANGS:
            if 0<=st-b<.4: sh=22*(1-(st-b)/.4)
    if fz and u<.25: sh=14*(1-u/.25)
    if sh and z<1.08: z=1.08
    cw,ch=w/z,h/z; x0=min(max(cx*w-cw/2,0),w-cw); y0=min(max(cy*h-ch/2,0),h-ch)
    k=W/cw; ky=H/ch; ox=sh*math.sin(n*2.9); oy=sh*math.cos(n*3.7)
    o=cv2.warpAffine(im,np.float32([[k,0,-x0*k+ox],[0,ky,-y0*ky+oy]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    o=cv2.addWeighted(o,1.35,cv2.GaussianBlur(o,(0,0),2.5),-.35,0).astype(np.float32)*VIG
    if s['mood']=='medo' and (fz or sh): o[...,2]*=1.25; o[...,:2]*=.85
    fl=.0
    if fz: fl=max(0,.55*(1-u/.12))
    if n>=54: fl=max(fl,max(0,.6*(1-(t-1.8)/.15)))
    o=np.clip(o+255*fl,0,255).astype(np.uint8)
    im=Image.fromarray(o[...,::-1])
    im.paste(TIT,((W-TIT.width)//2,170),TIT)
    vo=any(a<=t<a+d for a,d,_ in cues); c=CATS[(s['mood'],int(vo and n%8<4),int(n%100<4))]
    bx=int(4*math.sin(n*2.3)) if s['mood']=='medo' else 0; by=int(-10*abs(math.sin(n*.35))) if vo else 0
    im.paste(c,(28+bx,1222+by),c)
    for a,b,q in CAPS:
        if a<=t<b:
            g=min(1,(t-a)/.1); sc=.7+.3*g+.1*math.sin(math.pi*g); q=q.resize((int(q.width*sc),int(q.height*sc)),Image.BILINEAR)
            im.paste(q,((W-q.width)//2,1100-q.height//2),q); break
    return im
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]); N=round(T*FPS); r=range(N*a//b,N*(a+1)//b)
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-threads','1',S+f'p{a}.mp4'],stdin=subprocess.PIPE)
    for n in r: p.stdin.write(frame(n).tobytes())
    p.stdin.close(); assert p.wait()==0
