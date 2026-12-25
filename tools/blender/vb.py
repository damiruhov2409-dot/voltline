# Общие функции сборки моделей в Blender: сетки ↔ массивы, развёртка, запекание затенения, запись .bin для игры.
import bpy,json,struct,sys,os,math,numpy as np
from mathutils import Vector,Matrix
from binfmt import *
def args(): return sys.argv[sys.argv.index('--')+1:]
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True);gpu()
def gpu():
    p=bpy.context.preferences.addons.get('cycles')
    if not p: return
    p=p.preferences
    for t in('OPTIX','CUDA'):
        try:
            p.compute_device_type=t;p.get_devices();ok=False
            for d in p.devices: d.use=d.type==t;ok|=d.use
            if ok: break
        except Exception: pass
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='GPU'
def append(path,names):
    with bpy.data.libraries.load(path,link=False) as (a,b): b.objects=[n for n in a.objects if n in names]
    for n in names: link(bpy.data.objects[n])
    bpy.context.view_layer.update();return [bpy.data.objects[n] for n in names]
def link(o): bpy.context.scene.collection.objects.link(o) if o.name not in bpy.context.scene.collection.objects else None;return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT') if bpy.context.view_layer.objects.active is None or bpy.context.mode=='OBJECT' else None
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o;return o
def co(o): m=o.data;a=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',a);return a.reshape(-1,3).astype(float)
def setco(o,a): o.data.vertices.foreach_set('co',np.asarray(a,np.float32).ravel());o.data.update()
def vnor(o): m=o.data;a=np.empty(len(m.vertices)*3,np.float32);m.vertex_normals.foreach_get('vector',a);return a.reshape(-1,3).astype(float)
def polys(o): return [list(p.vertices) for p in o.data.polygons]
def mesh(name,P,F,uv=None):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,p)) for p in P],[],[tuple(int(i) for i in f) for f in F]);m.update()
    if uv is not None: l=m.uv_layers.new(name='UVMap');l.data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));return link(bpy.data.objects.new(name,m))
def apply(o,*mods):
    active(o)
    for n in (mods or [m.name for m in o.modifiers]): bpy.ops.object.modifier_apply(modifier=n)
    return o
def mod(o,t,**k):
    m=o.modifiers.new(t.lower(),t)
    for a,b in k.items(): setattr(m,a,b)
    return m
def subsurf(o,n=1): mod(o,'SUBSURF',levels=n,render_levels=n);return apply(o)
def join(L):
    active(L[0])
    for o in L[1:]: o.select_set(True)
    bpy.ops.object.join();return L[0]
def edit(o,f):
    active(o);bpy.ops.object.mode_set(mode='EDIT')
    try: return f()
    finally: bpy.ops.object.mode_set(mode='OBJECT')
def sel_all(): bpy.ops.mesh.select_all(action='SELECT')
def recalc(o): edit(o,lambda:(sel_all(),bpy.ops.mesh.normals_make_consistent(inside=False)));return o
# ровная плотность развёртки и упаковка островов
def pack(o,margin=.004,avg=True,rotate=True):
    def f():
        sel_all();bpy.ops.uv.select_all(action='SELECT')
        if avg: bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(margin=margin,rotate=rotate)
    edit(o,f);return o
def bake_ao(o,path,size=2048,samples=64,dist=.05,occ=()):
    s=bpy.context.scene;s.cycles.samples=samples;w=s.world or bpy.data.worlds.new('w');s.world=w;w.light_settings.distance=dist
    img=bpy.data.images.new('ao',size,size);img.colorspace_settings.name='Non-Color';mt=bpy.data.materials.new('ao');mt.use_nodes=True;n=mt.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;mt.node_tree.nodes.active=n
    hid=[q for q in s.objects if q is not o and q not in occ and not q.hide_render]
    for q in hid:q.hide_render=True
    old=[m for m in o.data.materials];o.data.materials.clear();o.data.materials.append(mt);active(o);s.render.bake.margin=16;s.render.bake.use_selected_to_active=False
    bpy.ops.object.bake(type='AO');img.filepath_raw=path;img.file_format='PNG';img.save();o.data.materials.clear()
    for m in old:o.data.materials.append(m)
    bpy.data.images.remove(img)
    for q in hid:q.hide_render=False
# вершины сетки, разделённые по развёртке и касательным: то, что рисует видеокарта
def corners(o,mirror=False,extra=None):
    m=o.data;m.calc_loop_triangles();has=len(m.uv_layers)>0
    if has: m.calc_tangents()
    nl=len(m.loops);vi=np.empty(nl,np.int32);m.loops.foreach_get('vertex_index',vi);N=np.empty(nl*3,np.float32);m.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3)
    uv=np.zeros((nl,2),np.float32);T=np.zeros((nl,4),np.float32);T[:,3]=1
    if has:
        a=np.empty(nl*2,np.float32);m.uv_layers.active.data.foreach_get('uv',a);uv=a.reshape(-1,2);t=np.empty(nl*3,np.float32);m.loops.foreach_get('tangent',t);b=np.empty(nl,np.float32);m.loops.foreach_get('bitangent_sign',b);T=np.c_[t.reshape(-1,3),b]
    nt=len(m.loop_triangles);tl=np.empty(nt*3,np.int32);m.loop_triangles.foreach_get('loops',tl);pi=np.empty(nt,np.int32);m.loop_triangles.foreach_get('polygon_index',pi)
    key=np.c_[vi,np.round(uv*16384).astype(np.int64),np.round(N*200).astype(np.int64),np.sign(T[:,3]).astype(np.int64)];
    if extra is not None: key=np.c_[key,extra]
    _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    P=co(o)[vi[first]];tri=inv[tl].reshape(-1,3);return dict(P=P,N=N[first].astype(float),T=T[first].astype(float),uv=uv[first].astype(float),I=tri,v=vi[first],poly=pi,loop=first)
def decimate(o,ratio): mod(o,'DECIMATE',ratio=ratio,use_collapse_triangulate=True);return apply(o)
def dup(o,name=None): q=o.copy();q.data=o.data.copy();q.name=name or o.name+'_';return link(q)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def rot_to(a,b): # поворот, переводящий направление a в b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b
    if c>.999999: return np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def axis_rot(ax,t): ax=np.asarray(ax,float)/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
