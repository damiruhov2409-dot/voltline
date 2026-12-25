# Одежда агентов: выкройка надевается на тело в исходной позе, тело переходит в стойку с оружием, ткань считается физикой Blender.
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from vb import *
from mathutils.bvhtree import BVHTree
import struct
g2b=np.array([[1,0,0],[0,0,-1],[0,1,0]],float);G4=np.eye(4);G4[:3,:3]=g2b
def quat(R): return np.array(Matrix(R.tolist()).to_quaternion())
def slerp(a,b,t):
    d=a@b
    if d<0:b=-b;d=-d
    if d>.9995: q=a+(b-a)*t;return q/np.linalg.norm(q)
    h=math.acos(d);return (a*math.sin((1-t)*h)+b*math.sin(t*h))/math.sin(h)
def rotq(q): w,x,y,z=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
class Skel:
    def __init__(s,path):
        J=json.load(open(path));s.n=J['names'];s.par=J['parent'];mm=lambda a:G4@np.array(a).reshape(4,4).T@np.linalg.inv(G4);s.bind=np.array([G4@np.array(a).reshape(4,4).T for a in J['bind']]);s.binv=np.linalg.inv(s.bind);s.sk={k:np.array([mm(a) for a in J[k]]) for k in('aim','rest','pistol')};s.J={n:s.bind[i][:3,3] for i,n in enumerate(s.n)}
        s.loc={'bind':s.local(s.bind)};s.loc.update({k:s.local(m@s.bind) for k,m in s.sk.items()});s.sk['mid']=s.pose('rest','aim',.55)
    def local(s,G): return [np.linalg.inv(G[p])@g if p>=0 else g for g,p in zip(G,s.par)]
    def pose(s,a,b,t): # матрицы кожи между двумя стойками
        G=[None]*len(s.n)
        for i,p in enumerate(s.par):
            A,B=s.loc[a][i],s.loc[b][i];M=np.eye(4);sc=np.linalg.norm(A[:3,0]);M[:3,:3]=rotq(slerp(quat(A[:3,:3]/sc),quat(B[:3,:3]/np.linalg.norm(B[:3,0])),t))*sc;M[:3,3]=A[:3,3]*(1-t)+B[:3,3]*t;G[i]=G[p]@M if p>=0 else M
        return np.array(G)@s.binv
def lbs(P,W,M): return np.einsum('vij,vj->vi',np.einsum('vb,bij->vij',W,M),np.c_[P,np.ones(len(P))])[:,:3]
def unlbs(Q,W,M): return np.einsum('vij,vj->vi',np.linalg.inv(np.einsum('vb,bij->vij',W,M)),np.c_[Q,np.ones(len(Q))])[:,:3]
def top4(W): # как в файле модели: четыре кости, веса в 1/255
    i,w=quant_w(W);o=np.zeros_like(W);np.put_along_axis(o,i,w/255,1);return o
def faces(F): return [[i for i in f if i>=0] for f in F.tolist()]
def edges(o): a=np.empty(len(o.data.edges)*2,np.int32);o.data.edges.foreach_get('vertices',a);return a.reshape(-1,2)
def lap(P,E,w,it,a=.5,b=-.52):
    n=len(P);cnt=np.bincount(E.ravel(),minlength=n).astype(float);cnt[cnt==0]=1;w=np.broadcast_to(np.asarray(w,float),(n,))[:,None]
    for _ in range(it):
        for lam in(a,b):
            if lam==0: continue
            s=np.stack([np.bincount(E[:,0],P[E[:,1],k],n)+np.bincount(E[:,1],P[E[:,0],k],n) for k in range(P.shape[1])],1);P=P+(s/cnt[:,None]-P)*lam*w
    return P
class Body:
    def __init__(s,path):
        d=np.load(path,allow_pickle=True);s.P=d['P'];s.F=d['F'];s.W=d['W'];s.uv=d['uv'];s.eye=d['eye'];s.eyeF=d['eyeF'];s.names=[str(x) for x in d['names']];s.polys=faces(s.F);s.tree=BVHTree.FromPolygons([tuple(p) for p in s.P],s.polys);o=mesh('tmp',s.P,s.polys);s.N=vnor(o);s.E=edges(o);bpy.data.objects.remove(o)
    def near(s,Q,P=None): # ближайшая точка тела: расстояние со знаком, нормаль, веса
        W=np.zeros((len(Q),s.W.shape[1]));D=np.zeros(len(Q));N=np.zeros((len(Q),3));C=np.zeros((len(Q),3))
        for i,q in enumerate(Q):
            c,n,fi,_=s.tree.find_nearest(q);v=s.polys[fi];c=np.array(c);w=1/(np.linalg.norm(s.P[v]-c,axis=1)+1e-3);w/=w.sum();W[i]=w@s.W[v];nn=w@s.N[v];nn/=np.linalg.norm(nn);D[i]=np.linalg.norm(q-c)*(1 if (q-c)@nn>0 else -1);N[i]=nn;C[i]=c
        return D,N,W,C
    def back(s,Q,t,M): # точки у стоящего тела → исходная поза
        R=np.zeros_like(Q);W=np.zeros((len(Q),s.W.shape[1]));P=lbs(s.P,s.W,M)
        for i,q in enumerate(Q):
            c,_,fi,_=t.find_nearest(q);v=s.polys[fi];w=1/(np.linalg.norm(P[v]-np.array(c),axis=1)+1e-3);W[i]=(w/w.sum())@s.W[v]
        s.lastW=W;return unlbs(Q,W,M)
# выкройка: тело, раздутое на припуск ease(P) и обрезанное keep(P)→bool; voxel — шаг сетки
# M — матрицы стойки: штаны кроятся на расставленных ногах, иначе штанины срастаются; ease и keep всегда считаются в исходной позе
def pattern(B,ease,keep,voxel=.009,smooth=6,name='cloth',M=None):
    P=B.P;N=B.N;t=None
    if M is not None: P=lbs(P,B.W,M);q=mesh('q',P,B.polys);N=vnor(q);bpy.data.objects.remove(q);t=BVHTree.FromPolygons([tuple(p) for p in P],B.polys)
    P=P+N*ease(B.P)[:,None];P=lap(P,B.E,1,smooth,.5,0);o=mesh(name,P,B.polys);mod(o,'REMESH',mode='VOXEL',voxel_size=voxel);apply(o);Q=co(o);E=edges(o);Q=lap(Q,E,1,5,.5,-.4);q0=Q if t is None else B.back(Q,t,M);k=keep(q0);F=[f for f in polys(o) if all(k[i] for i in f)];used=np.unique(np.concatenate([np.array(f) for f in F]));mp=-np.ones(len(Q),int);mp[used]=np.arange(len(used));bpy.data.objects.remove(o);Q=Q[used];F=[[int(mp[i]) for i in f] for f in F]
    # оставить только крупные куски
    par=np.arange(len(Q))
    def find(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    for f in F:
        a=find(f[0])
        for i in f[1:]: par[find(i)]=a
    root=np.array([find(i) for i in range(len(Q))]);r,c=np.unique(root,return_counts=True);big=set(r[c>400]);k=np.array([x in big for x in root]);mp=-np.ones(len(Q),int);mp[k]=np.arange(k.sum());F=[[int(mp[i]) for i in f] for f in F if k[f[0]]];return Q[k],F
def border(F,n):
    from collections import Counter
    c=Counter();[c.update([tuple(sorted((f[i],f[(i+1)%len(f)])))]) for f in F for i in range(len(f))];e=[k for k,v in c.items() if v==1];b=np.zeros(n,bool);b[np.array(e).ravel()]=True;return b,e
# симуляция: тело сразу стоит в стойке to; rest(P) — раскрой (длиннее тела), pin(P)→0…1 — где ткань притянута (пояс, манжеты, ворот)
def pushout(X,t,polyN,d,it,E,hold=None):
    for _ in range(it):
        for i,q in enumerate(X):
            c,n,fi,l=t.find_nearest(q)
            if c is None: continue
            c=np.array(c);n=np.array(n);s=(q-c)@n;m=d if np.isscalar(d) else d[i]
            if s<m and l<.06: X[i]=c+n*m if s<0 or l<1e-6 else c+(q-c)/l*m if s>.7*l else c+n*m
        X=lap(X,E,1 if hold is None else hold,2,.5,-.2)
    return X
def simulate(B,sk,Q,F,rest,pin,TMP,name,to='aim',frames=46,bend=3.,tens=18,mass=.35,selfc=True,grav=1,gap=.006,body_ex=None,posed=False,slack=1.05):
    import time;t0=time.time();X0=None
    if posed: M=sk.sk[to];X0=Q;t=BVHTree.FromPolygons([tuple(p) for p in lbs(B.P,B.W,M)],B.polys);Q=B.back(Q,t,M);W=B.lastW;D=np.full(len(Q),gap)
    else: D,N,W,_=B.near(Q)
    ob=mesh(name,Q,F);E=edges(ob);W=top4(np.maximum(lap(W,E,1,10,.5,0),0))
    M=sk.sk[to] if to!='bind' else np.repeat(np.eye(4)[None],len(sk.n),0);bp=lbs(B.P,B.W,M) if body_ex is None else body_ex;X=lbs(Q,W,M) if X0 is None else X0.copy();pw=np.clip(pin(Q),0,1)
    t=BVHTree.FromPolygons([tuple(p) for p in bp],B.polys);X=pushout(X,t,None,np.minimum(gap,np.maximum(D,.003)),4,E,1-pw*.9)
    body=mesh('body',bp,B.polys);mod(body,'DECIMATE',ratio=.3,use_collapse_triangulate=True);apply(body);mod(body,'COLLISION');body.collision.thickness_outer=.003;body.collision.thickness_inner=.03;body.collision.cloth_friction=8;body.collision.damping=.5
    setco(ob,X);ob.shape_key_add(name='Basis');kb=ob.shape_key_add(name='rest');kb.data.foreach_set('co',np.asarray(rest(Q) if rest else (Q if X0 is None else X0)*slack,np.float32).ravel());kb.value=0
    vg=ob.vertex_groups.new(name='pin');r=np.round(pw,2)
    for w in np.unique(r):
        if w>0: vg.add(np.nonzero(r==w)[0].tolist(),float(w),'REPLACE')
    cl=mod(ob,'CLOTH');s=cl.settings;s.quality=6;s.mass=mass;s.tension_stiffness=tens;s.compression_stiffness=tens;s.shear_stiffness=tens*.4;s.bending_stiffness=bend;s.tension_damping=s.compression_damping=8;s.shear_damping=6;s.bending_damping=1;s.air_damping=2;s.vertex_group_mass='pin';s.pin_stiffness=2;s.rest_shape_key=kb;s.effector_weights.gravity=grav
    k=cl.collision_settings;k.collision_quality=3;k.distance_min=.003;k.use_self_collision=selfc;k.self_distance_min=.003;k.self_friction=4
    S=bpy.context.scene;S.frame_start=1;S.frame_end=frames;cl.point_cache.frame_start=1;cl.point_cache.frame_end=frames
    for f in range(1,frames+1): S.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();m=ob.evaluated_get(dg).to_mesh();a=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',a);Y=a.reshape(-1,3).astype(float)
    Y=pushout(Y,t,None,.0025,1,E,1-pw);print(name,'точек',len(Q),'симуляция',round(time.time()-t0,1),'с, нечисла',int(np.isnan(Y).sum()),'сдвиг',round(float(np.abs(Y-X).max()),3))
    bpy.data.objects.remove(ob);bpy.data.objects.remove(body);return Y,W,M
def render(path,objs,view=((0,-6,.95),(0,0,.95),2.1),res=(900,900)):
    s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='MATCAP';s.display.shading.show_cavity=True;s.display.shading.color_type='OBJECT';s.render.resolution_x,s.render.resolution_y=res
    cam=bpy.data.cameras.get('_cam') or bpy.data.cameras.new('_cam');cam.type='ORTHO';C=bpy.data.objects.get('_cam') or link(bpy.data.objects.new('_cam',cam));s.camera=C;p,t,cam.ortho_scale=view;C.location=p;C.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();s.render.filepath=path;bpy.ops.render.render(write_still=True)
