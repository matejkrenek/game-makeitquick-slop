# python render.py <folder> <pixels> <samples> [ids]   realistic pictures on a clear background, `render.py out 256 12 fire` is a quick look, 448 48 is what the game has.
# An id is looked for in models.py (upgrades, all of them without ids), then in achievements.py and loadout.py (parts of the loadout in the menu, part-*). look.py shows them small, sheet.py puts the upgrades into the game
import bpy, sys, os, math
from mathutils import Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *; import models; I,TURN=dict(models.I),dict(models.TURN)
OUT,SIZE,SAMP=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ids=sys.argv[4:] or list(I)
if any(i not in I for i in ids): import loadout as more; I,TURN={**more.I,**I},{**more.TURN,**TURN}   # it brings the achievements too
os.makedirs(OUT,exist_ok=True)
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def lin(h): return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in(int(h[i:i+2],16)/255 for i in(1,3,5)))+(1,)
# colour, metal, roughness, wear: 0 none, else how much bare steel shows through the paint
M=dict(steel=('#8d9296',1,.24,0),blued=('#9aa0a4',1,.3,0),gun=('#74797e',1,.33,0),dark=('#0c0d0c',0,.6,0),brass=('#f0bb55',1,.21,0),copper=('#d9552b',1,.2,0),gold=('#f2b233',1,.17,0),lead=('#6d6a66',.6,.5,0),iron=('#77706a',1,.42,0),
 paint=('#b3170f',0,.3,1),white=('#ece8dc',0,.35,1),olive=('#566038',0,.42,1),yellow=('#e9ae12',0,.36,1),blue=('#1f6fae',0,.28,0),navy=('#123f66',0,.35,0),chrome=('#c9ccce',1,.13,0),rubber=('#1f201f',0,.55,0),red=('#b8140e',0,.24,0),
 bone=('#ddd0ae',0,.5,0,1),wood=('#9a6433',0,.55,0,1),plank=('#6f4522',0,.6,0,1),canvas=('#77704a',0,.9,0,1),strap=('#2f3126',0,.85,0,1),leather=('#5b3018',0,.42,0,1),paper=('#dcc592',0,.8,0,1),card=('#c79a5e',0,.8,0,1),ink=('#2a1c12',0,.8,0),gauze=('#ebe7da',0,.9,0,1),concrete=('#8f8d86',0,.85,0,1),brick=('#97412a',0,.85,0,1),mortar=('#8a857a',0,.95,0,1),pink=('#e28a95',0,.18,0),shoe=('#e9e6dc',0,.55,0,1),cash=('#6d8f5c',0,.75,0,1),cashdark=('#2f4d2c',0,.75,0),cloth=('#b3201a',0,.85,0,1),sink=('#d3d7d8',1,.3,0),ivory=('#f0ece0',0,.22,0),leaf=('#3f8a2a',0,.45,0),stem=('#8fbf62',0,.5,0),
 tan=('#b58d5a',0,.6,0,1),cap=('#b3201a',0,.8,0,1),capdark=('#6e1410',0,.8,0,1),wool=('#76808d',0,.95,0,1),wooldark=('#4b535e',0,.95,0,1),skin=('#c08a66',0,.6,0),hood=('#d08a24',0,.9,0,1),hooddark=('#a3661a',0,.9,0,1),denim=('#3a659c',0,.85,0,1),denimlight=('#9db6cf',0,.85,0,1))
def mat(n,plain=False):
    f,me,ro,we,di=(*M[n],0)[:5]; m=bpy.data.materials.new(n); m.use_nodes=True; N,K=m.node_tree.nodes,m.node_tree.links; b=N['Principled BSDF']; co=N.new('ShaderNodeTexCoord')
    def noise(sc,de=8,ro=.6,st=(1,1,1)):
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=st; K.new(co.outputs['Object'],mp.inputs[0]); q=N.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=sc; q.inputs['Detail'].default_value=de; q.inputs['Roughness'].default_value=ro; K.new(mp.outputs[0],q.inputs['Vector']); return q.outputs[0]
    def rng(v,a,b,c,d):
        q=N.new('ShaderNodeMapRange'); [q.inputs.__getitem__(i+1).__setattr__('default_value',x) for i,x in enumerate((a,b,c,d))]; K.new(v,q.inputs[0]); return q.outputs[0]
    b.inputs['Metallic'].default_value=me
    K.new(rng(noise(.7),.35,.7,ro*.7,ro*1.25),b.inputs['Roughness'])
    hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=lin(f); K.new(rng(noise(.45),.38,.6,(.88 if me else .74),1.05),hs.inputs['Value']); col=hs.outputs[0]
    if di:
        ao=N.new('ShaderNodeAmbientOcclusion'); ao.samples=6; ao.inputs['Distance'].default_value=1.8; dk=N.new('ShaderNodeMix'); dk.data_type='RGBA'; dk.blend_type='MULTIPLY'; dk.inputs[0].default_value=1; K.new(col,dk.inputs[6]); rp=N.new('ShaderNodeMix'); rp.data_type='RGBA'; rp.inputs[6].default_value=(.2,.13,.07,1); rp.inputs[7].default_value=(1,1,1,1); K.new(rng(ao.outputs['AO'],.35,.85,0,1),rp.inputs[0]); K.new(rp.outputs[2],dk.inputs[7]); col=dk.outputs[2]
    if we:   # chips: on the edges first, a few in the middle
        ge=N.new('ShaderNodeBevel'); ge.inputs['Radius'].default_value=.55; ge.samples=6; gn=N.new('ShaderNodeNewGeometry'); dt=N.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; K.new(ge.outputs[0],dt.inputs[0]); K.new(gn.outputs['True Normal'],dt.inputs[1])
        ed=rng(dt.outputs['Value'],.8,1,.2,0); ad=N.new('ShaderNodeMath'); ad.operation='ADD'; K.new(noise(.9,10,.68),ad.inputs[0]); K.new(ed,ad.inputs[1]); chip=rng(ad.outputs[0],.635,.65,0,1)
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(chip,mx.inputs[0]); K.new(col,mx.inputs[6]); mx.inputs[7].default_value=lin('#77736b'); col=mx.outputs[2]; K.new(chip,b.inputs['Metallic'])
    K.new(col,b.inputs['Base Color'])
    bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35 if di else .1; bu.inputs['Distance'].default_value=.06; K.new(noise(3,8,.65) if di else noise(5,6,.6,(1,.12,1)),bu.inputs['Height']); K.new(bu.outputs[0],b.inputs['Normal'])
    return m
MAT={n:mat(n) for n in M}; ROUND=MAT
def special(n,fn):
    m=bpy.data.materials.new(n); m.use_nodes=True; fn(m.node_tree.nodes,m.node_tree.links,m.node_tree.nodes['Principled BSDF']); MAT[n]=m
def glass(tint,ro=.03):
    def f(N,K,b): b.inputs['Base Color'].default_value=lin(tint); b.inputs['Transmission Weight'].default_value=1; b.inputs['Roughness'].default_value=ro; b.inputs['IOR'].default_value=1.38
    return f
special('glass',glass('#eef6f0')); special('lens',lambda N,K,b:(b.inputs['Base Color'].__setattr__('default_value',lin('#6fb7c4')),b.inputs['Roughness'].__setattr__('default_value',.12),b.inputs['Alpha'].__setattr__('default_value',.55))); special('redglass',glass('#ff8a78')); special('serum',lambda N,K,b:(b.inputs['Base Color'].__setattr__('default_value',lin('#f0a51c')),b.inputs['Roughness'].__setattr__('default_value',.15),b.inputs['Emission Color'].__setattr__('default_value',lin('#f0a51c')),b.inputs['Emission Strength'].__setattr__('default_value',.45)))
def flame(N,K,b):   # white at the root, red at the tips, see-through at the edge
    t=N.new('ShaderNodeTexCoord'); x=N.new('ShaderNodeSeparateXYZ'); K.new(t.outputs['Generated'],x.inputs[0]); r=N.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].color=(1,.45,.05,1); e[1].color=(.5,.012,0,1); q=e.new(.45); q.color=(1,.13,.005,1); K.new(x.outputs[1],r.inputs[0])
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.55; mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.inputs[7].default_value=(.55,.012,0,1); K.new(lw.outputs['Facing'],mx.inputs[0]); K.new(r.outputs[0],mx.inputs[6])
    em=N.new('ShaderNodeEmission'); em.inputs[1].default_value=1.5; K.new(mx.outputs[2],em.inputs[0]); tr=N.new('ShaderNodeBsdfTransparent'); ms=N.new('ShaderNodeMixShader'); ms.inputs[0].default_value=.82; K.new(tr.outputs[0],ms.inputs[1]); K.new(em.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],N['Material Output'].inputs[0])
special('flame',flame)
def glow(c,p):
    def f(N,K,b): em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=lin(c); em.inputs[1].default_value=p; K.new(em.outputs[0],N['Material Output'].inputs[0])
    return f
special('core',glow('#ffd873',1.6)); special('arc',glow('#8fd8ff',2.2)); special('arcside',glow('#2f8fe8',1.6))
special('alarm',lambda N,K,b:(b.inputs['Base Color'].__setattr__('default_value',lin('#e01208')),b.inputs['Roughness'].__setattr__('default_value',.12),b.inputs['Emission Color'].__setattr__('default_value',lin('#ff2a10')),b.inputs['Emission Strength'].__setattr__('default_value',.55)))
SHEAR=0
def layer(g,m,z0,z1,b,root):
    g=A.affine_transform(g,[1,SHEAR,0,1,0,0]).simplify(.012)
    for p in(g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon' or p.area<.02: continue
        cu=bpy.data.curves.new('l','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; h=(z1-z0)/2; cu.extrude=max(.01,h-b); cu.bevel_depth=b; cu.offset=-b; cu.bevel_resolution=8
        for r in[p.exterior,*p.interiors]:
            c=list(r.coords)[:-1]; s=cu.splines.new('POLY'); s.points.add(len(c)-1); s.use_cyclic_u=True; s.use_smooth=False
            for q,(x,y) in zip(s.points,c): q.co=(x,y,0,1)
        o=bpy.data.objects.new('l',cu); cu.materials.append(MAT[m]); S.collection.objects.link(o); o.parent=root; o.location=(0,0,(z0+z1)/2)
def lathe(prof,m,root,mx):
    n=72;v=[];f=[]
    for r,y in prof: v+=[(r*math.cos(2*pi*i/n),y,r*math.sin(2*pi*i/n)) for i in range(n)]
    for k in range(len(prof)-1): f+=[(k*n+i,(k+1)*n+i,(k+1)*n+(i+1)%n,k*n+(i+1)%n) for i in range(n)]
    me=bpy.data.meshes.new('b'); me.from_pydata(v,[],f); me.update(); me.shade_smooth(); me.set_sharp_from_angle(angle=radians(28)); me.materials.append(ROUND[m]); o=bpy.data.objects.new('b',me); S.collection.objects.link(o); o.parent=root; o.matrix_local=mx
def wire(pts,r,m,root):
    cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=10; q=cu.splines.new('NURBS'); q.points.add(len(pts)-1); q.use_endpoint_u=True; q.order_u=3
    for p,c in zip(q.points,pts): p.co=(*c,1)
    o=bpy.data.objects.new('w',cu); cu.materials.append(MAT[m]); S.collection.objects.link(o); o.parent=root
# Light: a big soft one in front, green from above, warm from the left, as on the logo
def area(loc,size,e,c):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=e; l.color=c; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=loc; d=-o.location; o.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); return o
def strip(loc,x,y,e,c):
    o=area(loc,x,e,c); o.data.shape='RECTANGLE'; o.data.size_y=y
strip((-26,14,34),10,46,26000,(1,.96,.88)); strip((30,4,26),7,50,9000,(.86,.94,1)); strip((2,42,16),46,14,11000,(1,.98,.94)); strip((6,-30,30),40,8,2600,(1,.8,.62)); strip((4,6,70),30,30,7500,(1,1,1))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.52,1); w.node_tree.nodes['Background'].inputs[1].default_value=.3
def raw(v,f,m,mx,root):
    me=bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float,q)) for q in v],[],[tuple(map(int,q)) for q in f]); me.update(); me.shade_smooth(); me.set_sharp_from_angle(angle=radians(50)); me.materials.append(MAT[m]); o=bpy.data.objects.new('m',me); S.collection.objects.link(o); o.parent=root
    if mx: o.matrix_local=mx
def place(t,root):
    k=t[0]
    if k=='G':
        e=bpy.data.objects.new('g',None); S.collection.objects.link(e); e.parent=root; e.matrix_local=t[1]
        for q in t[2]: place(q,e)
    elif k=='M': raw(*t[1:],root)
    elif k=='T': lathe(t[1],t[2],root,Matrix.Translation(t[3])@Matrix.Rotation(radians(t[4]),4,'X')@Matrix.Rotation(radians(t[5]),4,'Z'))
    elif k=='W': wire(t[1],t[2],t[3],root)
    elif k=='L': layer(*t[1:],root)
    else: raise ValueError(k)
from bpy_extras.object_utils import world_to_camera_view as seen
def fit(root):   # as large as the picture lets it be, in the middle
    for _ in range(3):
        bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); P=[]
        for o in root.children_recursive:
            if o.type=='EMPTY': continue
            e=o.evaluated_get(dg); me=e.to_mesh(); n=len(me.vertices); a=np.empty(n*3,np.float32); me.vertices.foreach_get('co',a); a=a.reshape(-1,3)[::max(1,n//3000)]; w=np.array(e.matrix_world); P.append(a@w[:3,:3].T+w[:3,3]); e.to_mesh_clear()
        P=np.concatenate(P); d=co.location.z-P[:,2]; h=2*math.tan(cam.angle/2); x=P[:,0]/d/h; y=P[:,1]/d/h
        s=.94/max(np.ptp(x),np.ptp(y)); root.scale=tuple(q*s for q in root.scale); D=co.location.z-root.location.z
        root.location.x=(root.location.x-(x.max()+x.min())/2*D*h)*s if _==0 else root.location.x-(x.max()+x.min())/2*D*h; root.location.y=root.location.y-(y.max()+y.min())/2*D*h
cam=bpy.data.cameras.new('c'); cam.lens_unit='FOV'; cam.angle=radians(15.200); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); co.location=(0,0,98); S.camera=co
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=SAMP; S.cycles.use_denoising=True; S.cycles.max_bounces=7; S.render.film_transparent=True; S.cycles.film_transparent_glass=True; S.cycles.transmission_bounces=6
S.render.resolution_x=S.render.resolution_y=SIZE; S.render.use_persistent_data=False; S.view_settings.view_transform='Standard'
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
for id in ids:
    try: parts=I[id]()
    except Exception as e: import traceback; traceback.print_exc(); print('ERR',id); continue
    root=bpy.data.objects.new('root',None); S.collection.objects.link(root)
    for t in parts: place(t,root)
    root.rotation_euler=tuple(map(radians,TURN.get(id,(18,30,2)))); fit(root)
    S.render.filepath=f'{OUT}/{id}.png'; bpy.ops.render.render(write_still=True)
    for o in [*root.children_recursive,root]: bpy.data.objects.remove(o)
    print('done',id,flush=True)
