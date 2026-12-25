# Рукав: расчёт ткани — труба сжимается вдоль руки и ложится настоящими складками.
# blender -b --factory-startup -P tools/blender/sleeves.py -- <папка> <loose|tight>
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from vb import *
TMP,KIND=args()[:2];reset();sc=bpy.context.scene
NA,NL=(88,210);K=dict(loose=dict(ease=.0075,comp=.21,bend=1.6,st=8,seed=3,arm=1.0,core=.80,tw=.42,g=.12),tight=dict(ease=.0025,comp=.11,bend=.55,st=14,seed=8,arm=.95,core=.90,tw=.25,g=.08),soft=dict(ease=.0065,comp=.28,bend=.7,st=6,seed=21,arm=.98,core=.82,tw=-.5,g=.1))[KIND];EL=-.2726
# сечение руки в одежде по расстоянию от запястья (м): высота, ширина, центр
def sec(d): # d>0 к локтю
    f=np.interp;ry=f(d,[0,.03,.06,.12,.18,.25,.29,.36,.45,.6],[.0295,.0310,.0335,.0395,.0435,.0430,.0440,.0475,.0510,.056]);rz=f(d,[0,.03,.06,.12,.18,.25,.29,.36,.45,.6],[.0350,.0365,.0385,.0435,.0465,.0440,.0445,.0470,.0500,.055]);return ry*K['arm'],rz*K['arm']
x0,x1=.020,.545;L0=x1-x0;cl_=lambda d:np.interp(d,[0,.06,.6],[-.003,.0,.004])
# исходная труба длиннее нужной
def tube(d0,d1,extra,name,na,nl,core=1.,tw=0.):
    t=np.linspace(0,1,nl);dd=d0+(d1-d0)*t;a0=np.arange(na)/na*2*np.pi;ref=x0+(x1-x0)*t;P=[]
    for x,q,u in zip(dd,ref,t): a=a0+tw*(1-u);ry,rz=[v*core for v in sec(q)];r=extra(q) if callable(extra) else extra;P.append(np.c_[np.full(na,-x),np.sin(a)*(ry+r),cl_(q)+np.cos(a)*(rz+r)])
    F=[(i*na+j,i*na+(j+1)%na,(i+1)*na+(j+1)%na,(i+1)*na+j) for i in range(nl-1) for j in range(na)];return mesh(name,np.concatenate(P),F)
ease=lambda q:K['ease']*(.25+.75*sm(.0,.05,q-x0))*(1+.35*np.exp(-((q-.27)/.07)**2))
o=tube(x0-L0*K['comp']*.62,x1+L0*K['comp']*.38,ease,'sl',NA,NL);end=co(tube(x0,x1,ease,'end',NA,NL,tw=K['tw']));bpy.data.objects['end'].hide_render=True
rng=np.random.default_rng(K['seed']);P=co(o);dv=P.copy();a=np.arctan2(P[:,1],P[:,2]);dst=-P[:,0];n=sum(np.sin(dst*w+a*k+p)*g for w,k,p,g in zip(rng.uniform(50,150,14),rng.integers(-3,4,14),rng.uniform(0,6.3,14),rng.uniform(.3,1,14)))/6;u=np.c_[np.zeros(len(P)),np.sin(a),np.cos(a)];w=sm(0,.05,dst-dst.min())*sm(0,.05,dst.max()-dst);setco(o,P+u*(n*w*.0045)[:,None])
o.shape_key_add(name='Basis');k=o.shape_key_add(name='end');k.data.foreach_set('co',end.astype(np.float32).ravel());T1=36;k.value=0;k.keyframe_insert('value',frame=1);k.value=1;k.keyframe_insert('value',frame=T1)
g=o.vertex_groups.new(name='pin');g.add(list(range(NA*3))+list(range(NA*(NL-3),NA*NL)),1,'REPLACE')
arm=tube(.0,.62,0,'arm',48,60,core=K['core']);active(arm);bpy.ops.object.modifier_add(type='COLLISION');arm.collision.thickness_outer=.0015;arm.collision.cloth_friction=6
c=mod(o,'CLOTH');s=c.settings;s.quality=4;s.mass=.18;s.tension_stiffness=s.compression_stiffness=K['st'];s.shear_stiffness=5;s.bending_stiffness=K['bend'];s.tension_damping=s.compression_damping=s.shear_damping=6;s.bending_damping=.5;s.vertex_group_mass='pin';s.pin_stiffness=1;s.air_damping=2;s.use_dynamic_mesh=False
s.effector_weights.gravity=K['g'];c.collision_settings.use_collision=True;c.collision_settings.distance_min=.0015;c.collision_settings.collision_quality=2;c.collision_settings.use_self_collision=False;sc.gravity=(0,-9.8,0);E=46;c.point_cache.frame_end=E;sc.frame_end=E
import time;t0=time.time()
for f in range(1,E+1):
    sc.frame_set(f)
    if f%10==0:print("кадр",f,round(time.time()-t0,1),flush=True)
ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=ev.to_mesh();q=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',q);q=q.reshape(NL,NA,3);print('сдвиг',np.abs(q-end.reshape(NL,NA,3)).max(),q[...,0].min(),q[...,0].max())
np.save(TMP+f'/sleeve_{KIND}.npy',q)
R=mesh('sleeve',q.reshape(-1,3),polys(o));subsurf(R,1);bpy.ops.wm.save_as_mainfile(filepath=TMP+f'/sleeve_{KIND}.blend',compress=True)
