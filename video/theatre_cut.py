"""Composite the Cycles shot, kinetic type and Pulse's Bloodshot footage.
Run in the directory containing ward/ and the compiled artery-pulse.mp4.
"""
import math, sys, wave, subprocess as sp
from functools import lru_cache
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageOps

W,H=1920,1080
paper='#ffe8dd'
scarlet='#d10630'
wine='#350715'
ink='#10050c'
mint='#76ffda'
def clamp(x):return max(0,min(1,x))
def ease(t):return 1-(1-clamp(t))**4
def fade(a,c,u):
    return Image.blend(a,Image.new('RGB',a.size,c),clamp(u)) if u>0 else a
@lru_cache(40)
def glyph(s,w,h):
    f=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',450)
    l,t,r,b=f.getbbox(s)
    im=Image.new('L',(r-l+6,b-t+6))
    ImageDraw.Draw(im).text((3-l,3-t),s,255,font=f)
    return im.crop(im.getbbox()).resize((w,h),Image.Resampling.LANCZOS)
def headline(a,s,x,y,w,h,c,progress=1):
    mask=glyph(s,w,h)
    if progress<1:
        u=ease(progress)
        if not u:return
        mask=mask.resize((w,max(1,int(h*(1.34-.34*u)))),Image.Resampling.BILINEAR)
        x+=int((1-u)*300)
    a.paste(c,(x,y),mask)
@lru_cache(12)
def mono(size):
    return ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf',size)
def label(a,text,x,y,c=paper,size=36,anchor='lm'):
    ImageDraw.Draw(a).text((x,y),text,c,font=mono(size),anchor=anchor)
def trace(a,t,c,y=986,x=80,n=8,w=220):
    d=ImageDraw.Draw(a)
    pts=[(0,0),(.1,0),(.156,-5),(.19,0),(.29,0),(.32,11),(.37,-42),(.41,20),(.47,0),(.61,0),(.7,-9),(.78,0),(1,0)]
    for i in range(n):
        d.line([(x+w*(i+u),y+v) for u,v in pts],c,4,joint='curve')
    u=(t/.6)%1
    j=next(j for j in range(1,len(pts)) if pts[j][0]>=u)
    (u0,v0),(u1,v1)=pts[j-1:j+1]
    h=y+v0+(v1-v0)*(u-u0)/(u1-u0)
    for i in range(n):
        p=x+w*(i+u)
        d.ellipse((p-7,h-7,p+7,h+7),fill=paper if c==mint else c)

yy,xx=np.mgrid[-1:1:540j,-1:1:960j]
vignette=Image.fromarray(np.uint8(np.clip((xx**2+yy**2)**1.4*69,0,190))).resize((W,H))
shadow=Image.new('RGB',(W,H),ink)
def intro(k,b):
    t=k/60
    a=b.resize((W,H),Image.Resampling.LANCZOS)
    a=Image.composite(shadow,a,vignette)
    # A running ECG follows the beat through the move, into Pulse.
    d=ImageDraw.Draw(a,'RGBA')
    d.rounded_rectangle((62,899,572,1009),20,(3,14,24,196))
    trace(a,t,mint,963,86,2,164)
    label(a,'100',444,955,mint,51)
    if t<2.95:
        label(a,'OR  01',80,84,paper,34)
        d.ellipse((222,73,246,97),fill=scarlet)
    if t>8.34:a=fade(a,'#ffefe6',.81*((t-8.34)/.21)**3)
    return a

def features(t):
    # The three reveals share the impacts at 7.62, 8.82 and 10.02.
    i=min(2,int((t-7.62+1e-6)/1.2))
    dt=t-7.62-1.2*i
    bg,fg,hi=[(scarlet,wine,paper),(paper,scarlet,wine),(ink,scarlet,paper)][i]
    a=Image.new('RGB',(W,H),bg)
    label(a,'ARTERY   /   @derive(artery.Api)',80,82,hi)
    label(a,'0%d / 03'%(i+1),1835,82,hi,36,'rm')
    d=ImageDraw.Draw(a)
    d.line((80,151,1840,151),hi,3)
    if i==0:
        headline(a,'TYPED',66,202,1103,622,fg,dt/.29)
        headline(a,'ROUTES',1210,213,628,305,hi,(dt-.08)/.25)
        label(a,'GET /items/{id}',1215,617,hi,55)
        label(a,'id: u64',1215,701,hi,55)
    elif i==1:
        headline(a,'VALIDATE',76,216,1260,342,fg,dt/.29)
        headline(a,'REQUESTS',80,591,1254,269,hi,(dt-.08)/.24)
        for j in range(3):
            y=258+j*214
            d.rectangle((1490,y,1662,y+159),outline=hi,width=8)
            u=ease((dt-.12-j*.17)/.31)
            if u:d.line([(1523,y+77),(1578,y+125),(1578+149*u,y+125-172*u)],fg,24,joint='curve')
    else:
        headline(a,'OPENAPI',72,212,1760,409,fg,dt/.25)
        headline(a,'INTERACTIVE DOCS',80,662,1750,202,hi,(dt-.09)/.25)
    trace(a,t,hi)
    return a
def race(t):
    second=t>=13.62
    dt=t-(13.62 if second else 11.22)
    bg,fg,hi=(scarlet,paper,wine) if second else (paper,scarlet,wine)
    a=Image.new('RGB',(W,H),bg)
    label(a,'GET /items/57   /   SHOP BENCHMARK',82,83,hi)
    label(a,'37 LINES EACH',1834,83,hi,36,'rm')
    headline(a,'51,370' if second else '3,575',69,175,1110,459,fg,dt/.29)
    headline(a,'artery' if second else 'FastAPI',1230,194,595,202,hi,(dt-.085)/.26)
    label(a,'MEDIAN REQUESTS/S',1240,495,hi,48)
    label(a,'1 CORE  /  64 CONNECTIONS',1240,563,hi,36)
    d=ImageDraw.Draw(a)
    for j in range(30):
        x=80+59*j
        threshold=(j/30)*.66
        u=ease((dt-threshold)/.41)
        h=int(158*u*(1 if second else 3575/51370))
        d.rectangle((x,714,x+46,872),'#ae092b' if second else '#f7c9c4')
        if h:d.rectangle((x,872-h,x+46,872),fg)
    trace(a,t,hi)
    return a
def end(a,t):
    # Remaining Bloodshot vessel visible behind the closing wordmark.
    if t<29.12:return a
    a=fade(a,ink,ease((t-29.12)/.26)*.94)
    u=ease((t-29.12)/.26)
    if u:
        word=Image.new('RGB',(W,512),ink)
        headline(word,'ARTERY',80,20,1760,472,'#ef123c')
        mirror=ImageOps.flip(word).resize((W,286))
        for y in range(0,286,3):
            dx=int(11*math.sin(y*.19+t*7)+4*math.sin(y*.66+t*18))
            line=mirror.crop((0,y,W,y+3))
            a.paste(fade(line,ink,.5+.5*y/286),(dx,693+y))
        a.paste(word,(0,179))
        label(a,'AN HTTP FRAMEWORK IN BLOOD',960,101,paper,41,'mm')
        label(a,'github.com/jondoescoding/artery',960,983,paper,40,'mm')
    return fade(a,ink,(t-30.31)/.29)
def grade(a,t):
    if 7.62<=t<11.22:return features(t)
    if 11.22<=t<16.62:return race(t)
    if t<4.64:return fade(a,'#ffeee0',.85*(1-ease((t-4.35)/.29)))
    return end(a,t)

def sound():
    sr=48000
    rng=np.random.default_rng(16)
    a=np.zeros((sr*9,2))
    def cue(at,length,f,g,decay,smooth=0,pan=0):
        t=np.arange(round(sr*length))/sr
        v=np.sin(2*np.pi*f*t)
        if smooth:v=np.convolve(rng.normal(size=len(t)),np.ones(smooth)/np.sqrt(smooth),'same')
        v*=g*np.exp(-decay*t)*np.minimum(1,t*450)*np.clip((length-t)*62,0,1)
        i=round(sr*at)
        a[i:i+len(t)]+=np.outer(v,[1-pan,1+pan])
    for k in range(15):
        t=.222+k*.6
        cue(t,.10,987,.119,6)
        cue(t,.26,62,.32,19)
        cue(t+.14,.22,86,.18,25)
        cue(t,.12,0,.06,33,48)
    cue(0,8.5,0,.008,0,88)
    for t,pan in [(1.08,-.42),(2.47,.36),(3.08,-.32),(4.34,.53)]:
        cue(t,.53,0,.043,7,24,pan)
    for t in (3.09,5.04,5.29,7.23):
        cue(t,.12,0,.11,34,4)
        cue(t,.3,87,.24,16)
    cue(5.27,1.98,0,.039,.41,7,.21)
    for i in range(16):
        cue(7.46+i*.06,.40,0,.005+.004*i,5,110-i*6,.23*math.sin(i*.68))
    with wave.open('ward.wav','wb') as out:
        out.setparams((2,2,sr,0,'NONE',''))
        out.writeframes((np.clip(a,-1,1)*32700).astype('<i2').tobytes())
def master():
    sound()
    decoder=sp.Popen(['ffmpeg','-v','error','-ss','4.35','-i','artery-pulse.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=sp.PIPE)
    encoder=sp.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','60','-i','-',
        '-i','ward.wav','-ss','4.20','-i','artery-pulse.mp4','-filter_complex',
        '[1:a]atrim=end=8.55[a];[a][2:a]acrossfade=d=0.15,volume=1.19,alimiter=limit=0.78:level=false:latency=1[m]',
        '-map','0:v','-map','[m]','-c:v','libx264','-preset','veryfast','-threads','5','-crf','16','-pix_fmt','yuv420p',
        '-c:a','aac','-b:a','256k','-movflags','+faststart','artery-theatre.mp4'],stdin=sp.PIPE)
    for k in range(513):
        if k%2==0:b=Image.open(f'ward/{k//2:03}.png').convert('RGB')
        encoder.stdin.write(intro(k,b).tobytes())
    for k in range(261,1836):
        raw=decoder.stdout.read(W*H*3)
        a=grade(Image.frombytes('RGB',(W,H),raw),k/60)
        encoder.stdin.write(a.tobytes())
    encoder.stdin.close()
    if decoder.wait() or encoder.wait():raise RuntimeError('Film export failed')
if __name__=='__main__':
    if 'proof' in sys.argv:
        sheet=Image.new('RGB',(1440,810))
        for j,t in enumerate([8.32,9.7,10.8,12.5,14.4,29.9]):
            sheet.paste(grade(shadow,t).resize((480,270)),(480*(j%3),270*(j//3)))
        sheet.crop((0,0,1440,540)).save('type-proof.jpg',quality=92)
    else:master()
