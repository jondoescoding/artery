"""From the Bloodshot checkout: uv run --with numpy --with pillow python pulse.py"""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageChops
from pathlib import Path
import wave

root=Path('target/icu')
root.mkdir(exist_ok=True,parents=True)
W,H=1920,1080
mint='#76ffda'
white='#fff0e4'
red='#ff4337'
def clear():
    global a,d
    a=Image.new('RGBA',(W,H))
    d=ImageDraw.Draw(a)
def save(n,glow=False):
    b=a
    if glow:
        light=a.filter(ImageFilter.GaussianBlur(23))
        b=Image.alpha_composite(Image.alpha_composite(light,light),a)
    b.save(root/f'{n}.png',compress_level=2)
    clear()
def oval(box,c): d.ellipse(box,c)
def box(coords,c,r=0): d.rounded_rectangle(coords,r,c)
def poly(c,*xy): d.polygon(xy,c)
def ln(c,w,*xy): d.line(xy,c,w,joint='curve')
def label(s,x,y,size,c=white,width=None,anchor=.5):
    f=ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf' if width else 'assets/fonts/ibm-plex-mono-400.ttf',450 if width else size)
    l,t,b,h=f.getbbox(s)
    m=Image.new('L',(b-l+8,h-t+8))
    ImageDraw.Draw(m).text((4-l,4-t),s,255,font=f)
    if width:m=m.crop(m.getbbox()).resize((width,size),Image.Resampling.LANCZOS)
    a.paste(c,(int(x-anchor*m.width),int(y-m.height/2)),m)
def trace(x,y,w,h,c,thickness):
    pts=[(0,0),(.09,0),(.13,-.09),(.18,0),(.28,0),(.32,.18),(.37,-1),(.41,.44),(.46,0),(.61,0),(.7,-.19),(.8,0),(1,0)]
    ln(c,thickness,*[(x+u*w,y+v*h) for u,v in pts])
clear()
# Operating bay, window slats, overhead light, monitor, IV stand.
box((0,0,W,H),'#102237')
for x in range(0,1920,220):
    box((x,0,x+211,734),'#26536a')
    for y in range(0,660,54): box((x,y,x+211,y+14),'#193748')
for x in [80,920,1710]:box((x,0,x+19,800),'#091c2a')
for x in [430,1320]:
    oval((x-367,-210,x+367,80),'#071421')
    oval((x-330,-205,x+330,54),'#affaff')
ln('#bbdfe3',12,(800,791),(800,79),(691,79),(691,116))
box((633,115,753,309),'#d0ebeb',25)
box((645,196,741,298),'#7fbccc',14)
ln('#c0eef3',6,(693,308),(693,550),(784,780))
a=a.filter(ImageFilter.GaussianBlur(10))
d=ImageDraw.Draw(a)
box((258,508,339,750),'#051322')
box((37,160,590,570),'#091421',38)
box((52,176,573,550),'#466c7b',24)
box((66,190,560,510),'#020e17',17)
for y in range(221,499,26):ln('#112e35',1,(85,y),(540,y))
for x in range(90,545,26):ln('#112e35',1,(x,210),(x,488))
label('ECG   II',152,229,24,mint)
label('100',482,285,60,mint)
label('SpO2',133,383,21,'#65cbfa')
label('99',499,431,50,'#65cbfa')
for i in range(3):trace(92+i*110,435,110,33,'#65cbfa',4)
for x in range(440,560,32):oval((x,520,x+13,533),mint)
# Clinician leaning over the bed.
poly('#06303f',(1020,760),(1100,492),(1320,328),(1690,278),(1920,436),(1920,900))
poly('#108387',(1240,721),(1330,384),(1610,313),(1820,360),(1920,477),(1920,770))
poly('#034154',(1455,402),(1640,305),(1680,341),(1490,564))
poly('#21a4a5',(1540,497),(1695,333),(1740,371))
ln('#0e1725',20,(1390,357),(1370,477),(1426,600),(1550,614),(1670,455),(1658,330))
oval((1471,564,1556,649),'#9abebe')
oval((1482,575,1545,638),'#18344b')
oval((1239,-90,1657,442),'#93534b')
poly('#df926e',(1254,147),(1486,53),(1548,211),(1450,401),(1300,385),(1213,260))
oval((1133,-112,1658,183),'#3ba9b4')
poly('#074856',(1140,107),(1514,20),(1644,98),(1622,195),(1464,108),(1206,190))
ln('#86ebdf',10,(1171,166),(1413,102),(1518,99))
for x,y in [(1252,214),(1375,187)]:
    ln('#2b1922',16,(x-23,y-23),(x+34,y-17))
    ln('#f4d0b2',13,(x-21,y+6),(x+32,y))
    oval((x-13,y-5,x+6,y+14),'#151722')
ln('#e4ffff',6,(1420,265),(1598,175),(1439,390))
poly('#a9e3ea',(1206,268),(1287,232),(1460,258),(1465,384),(1315,470),(1231,402))
poly('#5496ab',(1287,250),(1460,267),(1465,384),(1315,470))
for y in [295,327,359]:ln('#407e97',5,(1244,y),(1296,y-16),(1435,y))
# Pillow, patient profile and forearm.
box((-80,603,2040,1120),'#99bcca',120)
poly('#446d86',(0,780),(1730,635),(1920,930),(1920,1080),(0,1080))
oval((-115,560,332,886),'#291e2d')
poly('#cb805d',(16,724),(150,611),(218,634),(278,598),(286,656),(362,672),(394,759),(467,810),(236,905))
ln('#392024',9,(143,675),(169,679),(193,662))
ln('#693537',6,(309,682),(335,677))
poly('#164265',(0,862),(381,747),(561,616),(773,675),(853,1080),(0,1080))
poly('#4a99b6',(207,884),(460,739),(605,637),(679,651),(543,813))
box((553,687,1710,900),'#a45645',105)
poly('#eea17a',(571,701),(737,650),(1246,716),(1619,729),(1681,808),(1334,814),(668,845))
poly('#ffbd91',(573,709),(751,662),(1344,728),(900,716))
poly('#2b7397',(463,684),(676,622),(747,868),(590,912))
ln('#6cbcd2',18,(647,646),(713,869))
ln('#aa675e',7,(777,759),(933,719),(1114,740),(1370,762))
box((1489,705,1558,895),'#e6f4f3',10)
for i in range(7):ln('#335263',4,(1503+i*6,759),(1503+i*6,798))
poly('#12364e',(0,967),(453,870),(1054,944),(1657,863),(1920,759),(1920,1080),(0,1080))
save(1)
for i in range(3):trace(93+108*i,307,108,52,mint,4)
save(2,True)
# Syringe and gloved hand; the contact point is (960,720).
poly('#06445e',(1530,453),(1920,360),(1920,654),(1630,661))
poly('#139fa2',(1630,442),(1920,360),(1920,571),(1750,608))
ln('#183343',8,(961,724),(1079,606))
ln('#f3ffff',4,(960,720),(1076,604))
ln('#11aaba',30,(1056,624),(1100,580))
ln('#083653',104,(1104,576),(1371,309))
ln('#bae5eb',93,(1104,576),(1371,309))
ln('#fff',12,(1078,552),(1343,287))
for i in range(11):
    x=1110+i*22
    ln('#183447',4,(x,1680-x+9),(x+13,1680-x+22))
ln('#faf8ea',18,(1305,239),(1440,374))
poly('#0e5477',(1321,382),(1498,328),(1652,396),(1830,545),(1644,669),(1461,553),(1320,517))
for i in range(3):
    x,y=1203+i*64,475-i*64
    ln('#112e4d',79,(x,y),(x+71,y+78),(x+197,y+69))
    ln('#47bddd',67,(x,y),(x+71,y+74),(x+197,y+63))
    oval((x-33,y-33,x+33,y+33),'#66d4e6')
    ln('#99eff7',7,(x-15,y-13),(x+50,y+48))
save(3)
ln('#dd1426',37,(1104,576),(1353,327))
save(4,True)
ln('#e1ffff',35,(1352,328),(1547,133))
ln('#1d2b37',59,(1333,347),(1356,324))
ln('#d1f6fd',19,(1485,71),(1609,195))
ln('#2c97bb',88,(1586,111),(1703,210),(1793,429))
oval((1536,64,1630,161),'#65cde0')
save(5)
# Depth sheets. The red wall has irregular folds and a transparent lumen.
rng=np.random.default_rng(42)
def rgba(r,g,b,alpha):
    return Image.fromarray(np.clip(np.stack(np.broadcast_arrays(r,g,b,alpha),axis=-1),0,255).astype('uint8'))
def grid(n):
    return np.meshgrid(*([np.linspace(-1,1,n,dtype=np.float32)]*2))
def soft(x):return np.clip(x,0,1)
x,y=grid(1200)
p=np.arctan2(y,x)
for j in range(3):
    rad=np.hypot(x,y)+.045*np.sin(5*p+j*3)+.025*np.sin(9*p+j)+.015*np.cos(17*p+j)
    veins=np.sin(p*29+6*np.sin(p*8+rad*4)+j)
    fold=rad-.61+.012*veins
    wet=np.exp(-((fold-.018)/.011)**2)*(.55+.45*np.sin(11*p+rad*23))
    lum=(.58+.28*np.sin(4*p+j)+.12*veins)*np.exp(-(fold/.15)**2)
    grain=rng.normal(0,4,x.shape)
    a=rgba(45+185*lum+95*wet+grain,2+24*lum+74*wet,10+16*lum+46*wet,255*soft((fold+.09)*12)*soft((.38-fold)*5))
    save(6+j)
x,y=grid(420)
rad=np.hypot(x,y)
z=np.sqrt(soft(1-(rad/.95)**2))*(.22+.9*rad**2)
dy,dx=np.gradient(z,2/420)
light=soft((dx+dy+.5)/np.sqrt(2.25*(dx**2+dy**2+1)))
spec=light**13
a=rgba(97+160*light,3+31*light+130*spec,10+19*light+78*spec,255*soft((.95-rad)*65))
save(9)
for i in range(730):
    u,v=rng.integers([0,0],[1920,1080])
    k=int(rng.integers(1,6))
    oval((u,v,u+k,v+k),'#ffb399')
save(10)
def hero(slot,title,sub,w=1200,c=white):
    label(title,960,495,282,c,w)
    label(sub,960,737,51)
    save(slot,True)
hero(11,'ARTERY','HTTP FRAMEWORK  /  WRITTEN IN BLOOD',1330)
hero(12,'3,575','FastAPI   /   REQUESTS PER SECOND',806)
hero(13,'51,370','artery   /   REQUESTS PER SECOND',1000,'#ffb59a')
hero(14,'14.36×','THROUGHPUT   /   30 PAIRED RUNS',1060)
hero(15,'1.27×','WITH 1 ms OF EXTRA CPU WORK PER REQUEST',780)
hero(16,'ARTERY','THE PULSE OF YOUR API',1330)
def frame(slot,left,right):
    label(left,119,108,38,mint,anchor=0)
    label(right,1801,108,35,anchor=1)
    ln('#db8473',2,(120,158),(1800,158))
    save(slot)
frame(17,'GET /items/57','1 CORE EACH   /   64 CONNECTIONS')
frame(18,'artery  /  FastAPI','THROUGHPUT   /   30 PAIRS EACH')
frame(19,'CPU TEST','SAME WORK IN BOTH SERVERS')
for i,(name,num) in enumerate(zip(['GET /health','GET /items/57','GET /items?page=3','POST /orders'],['13.25','14.36','13.00','16.49'])):
    yy=286+165*i
    label(name,140,yy,48,anchor=0)
    label(num+'×',1780,yy,113,white,326,1)
    save(20+i)
for i in range(7):trace(120+240*i,969,240,64,mint,5)
save(24,True)
for i,c in enumerate(['#080109','#ff3723',mint]):
    box((0,0,W,H),c)
    save(25+i)
oval((0,0,W,H),red)
save(28,True)
ln('#820c26',38,(777,759),(933,719),(1114,740),(1370,762))
ln('#ff3723',21,(777,759),(933,719),(1114,740),(1370,762))
ln('#ffbc9b',4,(777,752),(933,712),(1114,733),(1370,755))
save(29,True)
frame(30,'@derive(artery.Api)','MATCHED SHOP APPS   /   37 LINES EACH')
for i,(title,sub) in enumerate([('01    ROUTES','Typed parameters'),('02    VALIDATION','Request bodies'),('03    OPENAPI','Interactive docs')]):
    yy=310+212*i
    label(title,150,yy,57,mint,anchor=0)
    label(sub,1770,yy,70,white,665,1)
    ln('#e37963',2,(150,yy+97),(1770,yy+97))
    save(31+i,True)
# Stereo monitor, heart valves, hydraulic hiss and rushing fluid.
sr=48000
mix=np.zeros((round(sr*30.6),2))
def cue(at,length,freq,amp,decay,noise=0,pan=0):
    t=np.arange(round(length*sr))/sr
    env=amp*np.minimum(t*400,1)*np.exp(-decay*t)*soft((length-t)*70)
    sig=np.sin(2*np.pi*freq*t)
    if noise:
        sig=np.convolve(rng.normal(size=len(t)),np.ones(noise)/np.sqrt(noise),'same')
    i=round(sr*at)
    mix[i:i+len(t)]+=np.outer(sig*env,[1-pan,1+pan])
for i in range(51):
    t=.222+.6*i
    cue(t,.099,987,.118 if i<7 else .054,6)
    cue(t,.26,62,.32,19)
    cue(t+.14,.22,86,.18,25)
    cue(t,.12,0,.06,33,48)
cue(2.08,.14,0,.14,25,3)
cue(2.39,1.31,0,.047,1,6)
for t in [3.58,4.24,4.94,7.43,8.63,9.83,11.03,13.43,16.43,18.83,23.63,27.23]:
    cue(t,.54,0,.08,6,71,-.25)
    cue(t+.1,.44,0,.045,7,18,.4)
for i in range(7,50):cue(.6*i,.58,0,.021,5,121,.32*np.sin(i))
with wave.open(str(root/'monitor.wav'),'wb') as out:
    out.setparams((2,2,sr,0,'NONE',''))
    out.writeframes((mix*30000).astype('<i2').tobytes())
