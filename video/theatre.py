"""Blender 4.3 / Cycles. Dimensions in metres. Frame 0..256 at 30 Hz."""
import bpy as b, sys, os, math
from mathutils import Vector as V
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=int(os.getenv('SAMPLES','3'))
s.cycles.use_denoising=True
s.cycles.max_bounces=2
s.render.resolution_x=1920
s.render.resolution_y=1080
s.render.resolution_percentage=int(os.getenv('SIZE','50'))
s.render.fps=30
s.frame_end=256
s.render.image_settings.file_format='PNG'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Midnight')
s.world.color=(.035,.056,.11)
def mat(name,h,metal=0,light=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    col=tuple((u/255)**2.2 for u in bytes.fromhex(h))+(1,)
    p['Base Color'].default_value=col
    p['Roughness'].default_value=.31
    p['Metallic'].default_value=metal
    p['Emission Color'].default_value=col
    p['Emission Strength'].default_value=light
    return m
ice=mat('Porcelain','e1edf0')
steel=mat('Steel','95b7c8',.8)
black=mat('Rubber','101428')
dark=mat('Bed','233950')
blue=mat('Gown','277fc2')
teal=mat('Surgical','087b85')
trim=mat('Trim','36babe')
glove=mat('Nitrile','6dcafa')
skin=mat('Skin','df8861')
doc=mat('Clinician','98533b')
hair=mat('Hair','30202b')
pink=mat('Mouth','973532')
red=mat('Dose','ec0025',0,1.3)
mint=mat('Trace','49ffb6',0,4)
lamp=mat('Task light','ffce8b',0,5)
tile=mat('Tile','263b50',.2)
bed=mat('Sheet','80a7c7')
def finish(m,parent=None):
    o=b.context.object
    o.data.materials.append(m)
    o.parent=parent
    return o
def group(pos,angle=(0,0,0),parent=None):
    o=b.data.objects.new('Joint',None)
    s.collection.objects.link(o)
    o.parent=parent
    o.location=pos
    o.rotation_euler=angle
    return o
def ball(x,r,m,parent=None):
    b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=x)
    o=finish(m,parent)
    o.scale=r if isinstance(r,tuple) else (r,)*3
    for f in o.data.polygons:f.use_smooth=True
    return o
def box(x,d,m,r=.025,parent=None):
    b.ops.mesh.primitive_cube_add(size=1,location=x)
    o=finish(m,parent)
    o.dimensions=d
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if r:
        mod=o.modifiers.new('Edges','BEVEL')
        mod.width=r
        mod.segments=4
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def rod(a,z,r,m,parent=None):
    v=V(z)-V(a)
    b.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=v.length,location=V(a)+v*.5)
    o=finish(m,parent)
    for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o
def line(points,r,m,parent=None):
    c=b.data.curves.new('Cable','CURVE')
    c.dimensions='3D'
    c.bevel_depth=r
    c.bevel_resolution=3
    sp=c.splines.new('POLY')
    sp.points.add(len(points)-1)
    for p,x in zip(sp.points,points):p.co=(*x,1)
    o=b.data.objects.new('Cable',c)
    s.collection.objects.link(o)
    o.parent=parent
    c.materials.append(m)
    return o
def light(x,target,power,color,size):
    b.ops.object.light_add(type='AREA',location=x)
    o=b.context.object
    o.rotation_euler=(V(target)-V(x)).to_track_quat('-Z','Y').to_euler()
    o.data.energy=power
    o.data.color=color
    o.data.size=size
    return o
light((-2,-1,4),(0,0,1),235,(1,.72,.52),2.6)
light((2,2,3),(0,0,1),360,(.26,.65,1),1.6)
light((-1,2.2,2.5),(0,0,1),210,(1,.36,.15),1.2)
light((1,-2,2),(0,0,1),75,(.56,.74,1),2)
# Tiled room, service cabinets, rail lighting, wheeled instrument cart.
box((0,0,-.05),(10,9,.1),tile)
for i in range(-7,8):
    box((i*.6,0,0),(.009,9,.004),black,0)
    box((0,i*.6,0),(10,.009,.004),black,0)
for i in range(-4,5):
    x=i*.65
    box((x,2.16,.52),(.64,.62,1.04),dark)
    for j in range(3):
        box((x,1.836,.23+.31*j),(.60,.05,.27),teal,.01)
        box((x,1.79,.3+.31*j),(.21,.04,.025),steel)
    box((x,2.16,1.07),(.65,.68,.07),ice)
    box((x,1.83,.083),(.63,.028,.022),lamp)
for x in [-2.4,-1.7,1.45,2.05]:
    for j in range(3):
        rod((x+.08*j,2.1,1.1),(x+.08*j,2.1,1.26),.035,ice)
        rod((x+.08*j,2.1,1.26),(x+.08*j,2.1,1.29),.032,red if j==0 else teal)
for x in [-1,1]:
    for y in [-.46,.46]:
        ball((x,y,.11),(.1,.05,.1),black)
        rod((x,y,.14),(x,y,.65),.04,steel)
    box((x*1.41,0,.8),(.09,1.27,.59),ice,.04)
    box((x*1.41,0,1.10),(.1,1.25,.075),teal)
box((0,0,.61),(2.87,1.28,.2),dark,.08)
box((0,0,.78),(2.75,1.23,.22),ice,.1)
box((-.976,0,.92),(.65,.90,.21),bed,.1)
for y in [-.624,.624]:
    for x in [-1.14,1.14]:rod((x,y,.6),(x,y,1.05),.022,steel)
    rod((-1.14,y,1.05),(1.14,y,1.05),.028,steel)
    rod((-.73,y,1.05),(.73,y,1.05),.035,dark)
for x in [1.73,2.38]:
    for y in [-.98,-.21]:
        rod((x,y,.1),(x,y,1.03),.02,steel)
        ball((x,y,.08),.075,black)
for z in [.26,.92]:box((2.055,-.595,z),(.75,.85,.063),steel)
for i in range(4):
    x=1.84+.13*i
    rod((x,-.36,.96),(x,-.36,1.1),.05,ice)
    rod((x,-.36,1.09),(x,-.36,1.14),.04,teal)
box((2,-.77,1),(.48,.26,.1),ice)
for i in range(3):rod((1.84,-.84+.055*i,1.06),(2.16,-.84+.055*i,1.06),.013,steel)
# Monitor, IV bag and leads.
rod((-1.86,.46,0),(-1.86,.46,1.44),.055,steel)
mon=group((-1.86,.46,1.44),(-.98,0,.46))
box((0,0,0),(.85,.21,.65),ice,.05,mon)
box((0,-.111,.025),(.77,.03,.5),black,.018,mon)
for j,m in enumerate([mint,glove,red]):
    line([(-.34+.16*(i+u),-.134,.16-.125*j+v*.063) for i in range(4) for u,v in [(0,0),(.18,0),(.28,-.35),(.34,1),(.43,-.5),(.53,0),(.69,.24),(.86,0)]],.005,m,mon)
for i in range(5):ball((.08+.06*i,-.118,-.265),.018,mint if i==4 else dark,mon)
rod((-1.45,1.03,0),(-1.45,1.03,2.08),.018,steel)
rod((-1.46,1.03,2.08),(-1.15,1.03,2.08),.02,steel)
box((-1.24,1.03,1.88),(.19,.084,.37),ice,.04)
box((-1.24,.986,1.82),(.16,.015,.19),trim)
line([(-1.24,1.03,1.7),(-1.24,1,.69),(-.56,.8,.57),(-.43,.34,1.01)],.009,ice)
# Faces are built looking down local -Y.
def head(pos,angle,doctor):
    h=group(pos,angle)
    m=doc if doctor else skin
    ball((0,0,0),(.226,.206,.245),m,h)
    for side in (-1,1):
        x=side*.09
        ball((side*.214,0,0),(.047,.035,.063),m,h)
        ball((x,-.19,.024),(.019,.012,.026 if doctor else .005),black,h)
        if doctor:ball((x-.005,-.201,.031),.005,ice,h)
        ball((x,-.177,.075),(.043,.013,.011),hair,h).rotation_euler.y=-side*.22
    ball((0,-.205,-.016),(.033,.035,.032),m,h)
    if doctor:
        ball((0,.018,.151),(.257,.235,.164),teal,h)
        ball((0,.019,.115),(.25,.234,.058),trim,h)
        box((0,-.18,-.086),(.345,.117,.199),ice,.054,h)
        for i in range(3):box((0,-.239,-.045-.043*i),(.263,.007,.008),bed,.003,h)
        for k in (-1,1):
            line([(k*.15,-.20,-.014),(k*.234,-.025,.034),(k*.15,-.19,-.138)],.007,ice,h)
    else:
        ball((0,.033,.145),(.239,.204,.156),hair,h)
        for i in range(7):
            ball((-.15+.05*i,-.108,.163+sin(i*.7)*.025),.069,hair,h)
        ball((0,-.19,-.091),(.049,.009,.008),pink,h)
    return h
head((-.976,0,1.175),(-pi/2,0,pi/2),False)
ball((-.73,0,1.038),(.25,.147,.117),skin)
body=ball((-.287,0,1),(.46,.305,.178),blue)
for k in [-1,1]:
    ball((-.465,k*.294,1.008),(.22,.123,.115),blue)
    rod((-.36,k*.351,1.001),(.28,k*.351,1.001),.099,skin)
    ball((.31,k*.351,1),(.131,.098,.064),skin)
    for j in range(4):ball((.422,k*.351+.043*(j-1.5),1),(.078,.024,.037),skin)
    rod((.166,k*.351,1),(.224,k*.351,1),.103,ice)
    ball((1.16,k*.173,.985),(.123,.107,.166),bed)
box((.636,0,1),(.999,.605,.281),bed,.128)
box((.124,0,1.067),(.16,.61,.215),ice,.073)
for i in range(3):ball((-.5+.13*i,0,1.18),.017,ice)
# Clinician, lanyard and two articulated arms.
for k in [-1,1]:
    x=k*.19
    rod((x,1.08,.12),(x,1.08,1.12),.132,dark)
    ball((x,.99,.1),(.14,.226,.103),ice)
ball((0,1.042,1.259),(.444,.289,.553),teal)
headjoint=head((-.197,.796,1.944),(-.53,0,.19),True)
line([(.288*cos(i*pi/32),.745,1.64-.347*sin(i*pi/32)) for i in range(33)],.019,black)
rod((.156,.737,1.352),(.156,.698,1.352),.06,steel)
box((.304,.814,1.47),(.119,.032,.17),ice)
box((.304,.794,1.51),(.104,.01,.036),blue)
target=V((0,.351,1.1))
axis=V((.72,.34,.62)).normalized()
grip=group(target,axis.to_track_quat('Z','Y').to_euler())
def barrel(z1,z2,r,m,parent=grip):
    return rod((0,0,z1),(0,0,z2),r,m,parent)
barrel(0,.142,.004,steel)
barrel(.139,.19,.018,trim)
barrel(.19,.213,.043,ice)
barrel(.21,.51,.035,black)
dose=barrel(.21,.51,.037,red)
for i in range(11):
    z=.22+i*.026
    barrel(z,z+.003,.038,ice)
barrel(.502,.525,.072,ice)
press=group((0,0,0),parent=grip)
barrel(.498,.746,.019,steel,press)
barrel(.729,.755,.062,ice,press)
ball((0,0,.792),(.07,.061,.043),glove,press)
thumb=ball((0,0,0),1,glove,grip)
ball((.077,.026,.566),(.094,.082,.134),glove,grip)
for i in range(3):
    z=.478-i*.051
    ball((.029,-.027,z),(.071,.044,.032),glove,grip)
    ball((-.032,-.022,z),(.031,.041,.031),glove,grip)
support=group((-.219,.396,1.14))
ball((0,.044,.043),(.091,.105,.068),glove,support)
for i in range(4):
    ball((-.073+i*.046,-.036,.002),(.026,.079,.04),glove,support)
ball((.076,.042,0),(.06,.046,.048),glove,support)
arms=[]
for k in [-1,1]:
    shoulder=V((k*.369,1.009,1.514))
    ball(shoulder,.162,teal)
    arms.append((shoulder,ball(shoulder,1,teal),ball(shoulder,.123,teal),ball(shoulder,1,teal),ball(shoulder,1,glove)))
def limb(o,a,z,r):
    o.location=(a+z)*.5
    o.scale=(r,r,(z-a).length*.5+r*.56)
    o.rotation_euler=(z-a).to_track_quat('Z','Y').to_euler()
flash=light((0,.33,1.24),target,0,(1,.005,.012),.22)
b.ops.object.camera_add()
cam=s.camera=b.context.object
cam.data.clip_start=.001
cam.data.lens=42
def ease(t,a,z):
    u=max(0,min(1,(t-a)/(z-a)))
    return u*u*(3-2*u)
def pose(f):
    t=f/30
    s.frame_set(f)
    approach=ease(t,1.1,4.52)
    touch=ease(t,4.52,5.08)
    inject=ease(t,5.24,7.26)
    headjoint.rotation_euler.x=-.3-.35*ease(t,.6,3.8)+.035*sin(3*t)
    headjoint.rotation_euler.z=.04+.28*approach
    body.scale.z=.18+.007*sin(t*3)
    support.location=V((-.219,.396,1.14))+V((-.29,.25,.35))*(1-ease(t,.47,3.1))
    grip.location=target+V((.22,.19,.355))*(1-approach)+axis*(.046-.064*touch)
    press.location.z=-.233*inject
    limb(thumb,V((.105,.036,.614)),V((.042,.016,.79+press.location.z)),.044)
    dose.scale.z=1-.78*inject
    dose.location.z=.36-.117*inject
    flash.data.energy=inject*(.54+.28*sin(10.47*t))+5*ease(t,8,8.52)
    for i,(sh,upper,joint,lower,cuff) in enumerate(arms):
        hand=grip.location+axis*.59+V((.005,.069,.012)) if i else support.location+V((0,.089,.056))
        elbow=V((.69 if i else -.58,.868,1.246))+V((.07,.06,.22))*(1-approach)
        joint.location=elbow
        limb(upper,sh,elbow,.139)
        limb(lower,elbow,hand,.105)
        limb(cuff,elbow.lerp(hand,.79),hand,.089)
    move=ease(t,0,5.3)
    close=ease(t,3.7,7.64)
    dive=max(0,(t-7.5)/1.05)**3
    focus=V((-.12,.31,1.16)).lerp(grip.location+axis*.292,move).lerp(target,close*.73+.27*dive)
    dist=(6.92-3.98*move-1.91*close)*(1-.98*dive)
    offset=V((-.26+.51*move-.47*close,-.46-.49*move+.49*close,1)).normalized()
    cam.location=focus+offset*dist
    cam.rotation_euler=(-offset).to_track_quat('-Z','Y').to_euler()
    cam.rotation_euler.rotate_axis('Z',-.13+.23*move-.13*close+.39*dive)
    cam.data.lens=42+11*close+14*dive
def editable():
    s.frame_start=0
    for name,obj in [('Dive camera',cam),('Doctor',headjoint),('Gloved hand',support),
                     ('Needle',grip),('Plunger',press),('Thumb',thumb),('Dose',dose),
                     ('Patient breathing',body),('Injection light',flash)]:
        obj.name=name
    for f,name in [(0,'Ward'),(93,'Brace'),(152,'Contact'),(157,'Inject'),(218,'Empty'),(225,'Dive')]:
        s.timeline_markers.new(name,frame=f)
    for f in range(257):
        pose(f)
        for obj in [cam,headjoint,support,grip,press,thumb,dose,body]+[part for arm in arms for part in arm[1:]]:
            for prop in ['location','rotation_euler','scale']:
                obj.keyframe_insert(data_path=prop,frame=f)
        cam.data.keyframe_insert(data_path='lens',frame=f)
        flash.data.keyframe_insert(data_path='energy',frame=f)
    s.frame_set(82)
    s.render.filepath='//ward/'
    b.ops.wm.save_as_mainfile(filepath=os.path.abspath('artery-theatre.blend'),compress=True)

if '--blend' in sys.argv:
    editable()
else:
    os.makedirs('ward',exist_ok=True)
    for f in (map(int,sys.argv[1:]) if len(sys.argv)>1 else range(257)):
        pose(f)
        s.render.filepath=os.path.abspath(f'ward/{f:03}.png')
        b.ops.render.render(write_still=True)
