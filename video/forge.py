"""Run from the Bloodshot checkout with Python 3 and Pillow. Generate original plates."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageChops
from math import cos, sin, pi
from pathlib import Path
import random

r = random.Random(731)
W,H = 1920,1080
red, bone, black = '#ff281d','#f3e8d5','#0d0608'
serif = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
mono = 'assets/fonts/ibm-plex-mono-400.ttf'
Path('target/plates').mkdir(parents=True,exist_ok=True)
def clear():
    global im,d
    im = Image.new('RGBA',(W,H))
    d = ImageDraw.Draw(im)
def save(n, glow=False):
    a = im
    if glow:
        mask = a.getchannel('A')
        halo = Image.new('RGBA',im.size,(255,8,2))
        halo.putalpha(ImageChops.add(mask.filter(ImageFilter.GaussianBlur(12)).point(lambda x:x*.48),
                                    mask.filter(ImageFilter.GaussianBlur(47)).point(lambda x:x*.68)))
        a = Image.alpha_composite(halo,a)
    a.save(f'target/plates/{n}.png',compress_level=2)
    clear()
def text(s,x,y,height,c=bone,width=None,align=.5):
    font = ImageFont.truetype(serif if width else mono,420 if width else height)
    box = font.getbbox(s)
    m = Image.new('L',(box[2]-box[0]+8,box[3]-box[1]+8))
    ImageDraw.Draw(m).text((4-box[0],4-box[1]),s,255,font=font)
    if width:
        m=m.crop(m.getbbox()).resize((width,height),Image.Resampling.LANCZOS)
    im.paste(c,(int(x-align*m.width),int(y-m.height/2)),m)
def line(points,c,w=2): d.line(points,c,w,joint='curve')
def head(left,right,c=bone):
    text(left,124,102,34,c,align=0)
    text(right,1796,102,32,c,align=1)
    for y in [150,930]:
        line([(128,y),(1792,y)],c)
        d.polygon([(943,y),(960,y-8),(977,y),(960,y+8)],c)
def footer(s,c=bone): text(s,960,980,32,c)
def noise(w,h):
    return Image.frombytes('L',(w,h),r.randbytes(w*h)).resize((W,H),Image.Resampling.BICUBIC)
clear()
# Turbulent capillaries and suspended droplets, with separate parallax layers.
field=noise(6,5)
for k in (12,24,48,96,192,384,768,1536):
    field=Image.blend(field,noise(k,k//2),.42*(12/k)**.43)
field=ImageOps.autocontrast(field)
for slot in [1,2]:
    if slot==1:
        im=ImageOps.colorize(field,'#060507','#680019','#15060b',65,238,156).convert('RGBA')
    else:
        im.putalpha(field.point(lambda x:max(0,75-abs(x-147)*6)))
        im.paste('#95030b',(0,0,W,H),im.getchannel('A'))
    d=ImageDraw.Draw(im)
    for i in range(1200):
        x,y=r.randrange(W),r.randrange(H)
        a=r.random()**6*9+1
        d.ellipse((x,y,x+a,y+a*1.35),r.choice(['#ac1117','#420411','#0c0506','#f3442b']))
    save(slot)
# A bronze shield with a Greek key rim. Each motif turns with the ring.
for rad in (447,455,510,512): d.ellipse((960-rad,540-rad,960+rad,540+rad),outline=red,width=3)
for i in range(48):
    def polar(x,y):
        t=(i+x/60)*pi/24
        return (960+(462+y)*cos(t),540+(462+y)*sin(t))
    line([polar(x,y) for x,y in [(0,0),(50,0),(50,31),(20,31),(20,19),(37,19),(37,12),(10,12),(10,43),(60,43),(60,0)]],red,5)
save(3)
# Hand-cut Corinthian helm. The negative space forms the eye slits.
for i in range(-95,96):
    t=i*.008
    def plume(a,b): return (960+b*sin(a),634-b*cos(a))
    tip=r.uniform(562,592)
    d.polygon([plume(t,429),plume(t-.004,tip),plume(t+.005,tip),plume(t+.008,429)],r.choice([red,'#e3190c','#971014']))
for sign in [-1,1]:
    def facet(coords,c): d.polygon([(960+sign*x,y) for x,y in coords],c)
    facet([(0,219),(132,239),(216,303),(269,398),(293,548),(265,621),(309,844),(119,1003),(94,681),(196,642),(210,590),(145,590),(63,629),(54,763),(0,810)],bone)
    facet([(0,222),(132,242),(216,306),(264,396),(286,527),(66,573),(0,521)],'#a98869' if sign==1 else '#e4d7ba')
    facet([(0,222),(44,286),(66,573),(0,521)],'#f9f2df' if sign==-1 else '#61402e')
    facet([(66,573),(286,527),(148,512)],black)
    facet([(123,691),(248,644),(291,835),(142,966)],'#b49672')
    facet([(142,966),(162,704),(249,645)],'#704735')
    facet([(0,521),(55,624),(46,760),(0,810)],'#573927' if sign==1 else '#ede2ca')
    facet([(75,638),(194,610),(149,632)],red)
im.putalpha(ImageChops.multiply(im.getchannel('A'),ImageChops.add(field,noise(W,H),2,85)))
save(4)
line([(160,540),(675,540),(733,508),(779,540),(855,540),(897,635),(957,297),(1006,754),(1054,540),(1110,540),(1187,480),(1246,540),(1760,540)],red,8)
save(5,True)
text('GET /health',960,825,48)
save(6)
text('ARTERY',960,528,316,red,1400)
line([(262,727),(1658,727)],red,5)
save(7,True)
footer('A WEB FRAMEWORK WRITTEN IN BLOOD')
save(8)
def poster(n,s):
    global im,d
    im=ImageOps.colorize(field,'#ac100c','#ff311c').convert('RGBA')
    d=ImageDraw.Draw(im)
    head('ARTERY   /   0.1.0','BLOOD   /   0.0.25',black)
    text(s,960,524,282,black,1450)
    line([(864,747),(1056,747)],black,6)
    footer('HTTP   /   BENCHMARK',black)
    save(n)
poster(9,'ONE CORE.')
poster(10,'THE LIMIT.')
head('SHOP API','4 ROUTES')
text('FastAPI',490,470,220,bone,660)
text('VS',960,476,50)
text('37 LINES',490,701,50)
save(11)
text('ARTERY',1430,470,220,red,670)
text('37 LINES',1430,701,50,red)
save(12,True)
head('GET /items/57','MEDIAN REQUESTS / SEC')
for y,name,num in [(688,'FastAPI','3,575'),(820,'ARTERY','51,370')]:
    text(name,130,y,38,align=0)
    text(num,1790,y,38,align=1)
    d.rectangle((130,y+36,1790,y+71),outline='#823339',width=2)
footer('64 CONNECTIONS   /   30 PAIRED RUNS')
save(13)
text('3,575',960,403,327,bone,829)
save(14)
text('51,370',960,403,327,red,1024)
save(15,True)
head('ARTERY  /  FastAPI','THROUGHPUT')
footer('GEOMETRIC MEAN   /   30 PAIRS PER ROUTE')
save(16)
for i,(label,gain) in enumerate(zip(['GET /health','GET /items/57','GET /items?page=3','POST /orders'],['13.25','14.36','13.00','16.49'])):
    y=261+i*177
    text(label,128,y,44,align=0)
    text(gain+'×',1788,y,105,red,289,1)
    line([(128,y+83),(1792,y+83)],'#623237')
    save(17+i)
head('EXTRA CPU WORK PER REQUEST','THROUGHPUT GAIN')
footer('SAME WORK IN BOTH SERVERS')
for i,(label,gain) in enumerate(zip(['NONE','5 µs','20 µs','100 µs','1 ms'],['14.75','10.84','6.50','2.81','1.27'])):
    x=310+i*325
    text(label,x,853,44)
    text(gain+'×',x,670-int(float(gain)*25),91,red if i<2 else bone,251)
line([(150,785),(1770,785)],bone)
save(21)
text('WRITTEN IN BLOOD',960,835,50)
text('artery   /   v0.1.0',960,929,34,'#c7a498')
save(22)
d.rectangle((0,0,W,H),red)
save(23)
d.rectangle((0,0,W,H),bone)
save(24)
d.rectangle((0,0,W,H),'#050306')
save(25)
