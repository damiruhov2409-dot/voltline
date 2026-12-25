# Тело агента: анатомическая заготовка (Blender Human Base Meshes, CC0) садится на игровой скелет.
# blender -b --factory-startup -P tools/blender/agbody.py -- <заготовки.blend> <bones.json> <папка> [m|f]
# Оси Blender: x — влево, y — назад, z — вверх. В игре: x, y=z, z=-y.
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from vb import *
SRC,BONES,TMP,SEX=args()[:4];reset();BJ=json.load(open(BONES));NM=BJ['names'];g2b=np.array([[1,0,0],[0,0,-1],[0,1,0]],float)
def mat(a): return np.array(a).reshape(4,4).T
J={n:g2b@mat(m)[:3,3] for n,m in zip(NM,BJ['bind'])} # суставы игрового скелета в осях Blender
nm='GEO-body_male_realistic' if SEX=='m' else 'GEO-body_female_realistic'
L=append(SRC,[nm,nm+'.eye.L',nm+'.eye.R']);o=L[0]
mr=o.modifiers[0];mr.levels=mr.render_levels=3;bpy.context.view_layer.update();hm=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();HP=np.empty(len(hm.vertices)*3,np.float32);hm.vertices.foreach_get('co',HP);HP=HP.reshape(-1,3).astype(float)@np.array(o.matrix_world)[:3,:3].T;HF=np.empty(len(hm.loops),np.int32);hm.loops.foreach_get('vertex_index',HF);HF=HF.reshape(-1,4)
for m in o.modifiers: m.levels=m.render_levels=1
c0=np.array(o.matrix_world.translation);o.location=(0,0,0);apply(o);bpy.context.view_layer.update()
def world(q): M=np.array(q.matrix_world);P=co(q);return P@M[:3,:3].T+M[:3,3]
P0=world(o);off=(P0.min(0)+P0.max(0))[0]/2;HP=HP-np.array([off,0,0]);P0[:,0]-=off;EY=[]
for q in L[1:]:
    e=world(q);e[:,0]-=c0[0]*(0 if q.parent else 1)+off;EY.append((e,polys(q)))
print('глаза',[e[0].mean(0).round(3).tolist() for e in EY])
H=P0[:,2].max();k=H/1.684
# суставы заготовки: оценка, затем центр сечения
A={'hip':(.088,.0,.862),'knee':(.140,-.015,.437),'ankle':(.180,.03,.085),'toe':(.205,-.09,.02),'sh':(.163,.015,1.335),'el':(.280,.02,1.118),'wr':(.375,-.02,.885),'kn':(.405,-.055,.80)} if SEX=='m' else {'hip':(.090,.0,.850),'knee':(.115,-.01,.440),'ankle':(.135,.035,.080),'toe':(.150,-.09,.02),'sh':(.142,.015,1.312),'el':(.245,.02,1.092),'wr':(.345,-.01,.875),'kn':(.375,-.045,.80)}
A={n:np.array(v) for n,v in A.items()}
def ring(p,d,r):
    d=d/np.linalg.norm(d);q=P0-p;s=q@d;m=(np.abs(s)<.012)&(np.linalg.norm(q,axis=1)<r);R=P0[m]
    lo,hi=R.min(0),R.max(0);c=(lo+hi)/2;return c-d*((c-p)@d)
for n,a,b,r in(('knee','hip','ankle',.11),('ankle','knee','ankle',.075),('el','sh','wr',.085),('wr','el','kn',.06)): A[n]=ring(A[n],A[b]-A[a] if a!=b else A[b],r)
print({n:v.round(3).tolist() for n,v in A.items()})
sc=1.827/H if SEX=='m' else 1.765/H;dy=.020
T0=lambda p:np.asarray(p)*sc+np.array([0,dy,0]);print('масштаб',round(sc,3))
inv0=lambda p:(np.asarray(p)-np.array([0,dy,0]))/sc
# каркас в позе заготовки: туловище — прямым пересчётом, конечности — по найденным суставам
o2=mesh('b',P0,polys(o));uv=np.empty(len(o.data.loops)*2,np.float32);o.data.uv_layers.active.data.foreach_get('uv',uv);F=np.array([list(p.vertices)+[-1]*(4-len(p.vertices)) for p in o.data.polygons])
ar=bpy.data.armatures.new('a');AR=link(bpy.data.objects.new('a',ar));active(AR);bpy.ops.object.mode_set(mode='EDIT');E={}
def bone(n,a,b): q=ar.edit_bones.new(n);q.head=a;q.tail=b;E[n]=(np.array(a,float),np.array(b,float))
m1=lambda v:v*np.array([-1,1,1]);sp=['pelvis','spine_01','spine_02','spine_03','neck_01','Head']
tj={n:inv0(J[n]) for n in sp};tj['pelvis']=inv0(J['pelvis']+np.array([0,-.03,0]))
for i,n in enumerate(sp): bone(n,tj[n],tj[sp[i+1]] if i<5 else tj[n]+np.array([0,-.01,.20]))
for s,f in(('_l',lambda v:v),('_r',m1)):
    cl=f(inv0(J['clavicle_l']));bone('clavicle'+s,cl,f(A['sh'])-(f(A['sh'])-cl)*.12);bone('upperarm'+s,f(A['sh']),f(A['el']));bone('lowerarm'+s,f(A['el']),f(A['wr']));bone('hand'+s,f(A['wr']),f(A['wr'])+(f(A['kn'])-f(A['wr']))*2)
    bone('thigh'+s,f(A['hip']),f(A['knee']));bone('calf'+s,f(A['knee']),f(A['ankle']));bone('foot'+s,f(A['ankle']),f(A['toe']));bone('ball'+s,f(A['toe']),f(A['toe'])+np.array([0,-.06,0]))
bpy.ops.object.mode_set(mode='OBJECT');active(o2);AR.select_set(True);bpy.context.view_layer.objects.active=AR;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
if not len(o2.vertex_groups) or not any(len(v.groups) for v in o2.data.vertices[:200]): # тепло не разошлось: считаем на ровной копии и переносим
    from mathutils.bvhtree import BVHTree
    o3=mesh('v',P0,polys(o));mod(o3,'REMESH',mode='VOXEL',voxel_size=.009);apply(o3);active(o3);AR.select_set(True);bpy.context.view_layer.objects.active=AR;bpy.ops.object.parent_set(type='ARMATURE_AUTO');Q=co(o3);W3=np.zeros((len(Q),len(NM)));g3={g.index:NM.index(g.name) for g in o3.vertex_groups}
    for v in o3.data.vertices:
        for g in v.groups: W3[v.index,g3[g.group]]=g.weight
    print('на ровной копии без весов',int((W3.sum(1)<.5).sum()));t=BVHTree.FromPolygons([tuple(p) for p in Q],polys(o3));W=np.zeros((len(P0),len(NM)));pl=polys(o3)
    for i,p in enumerate(P0):
        _,_,fi,_=t.find_nearest(p);v=pl[fi];d=1/(np.linalg.norm(Q[v]-p,axis=1)+1e-4);W[i]=(W3[v]*d[:,None]).sum(0)/d.sum()
else: W=None
gi={g.index:NM.index(g.name) for g in o2.vertex_groups};W0=W;W=np.zeros((len(P0),len(NM))) if W is None else W
for v in (o2.data.vertices if W0 is None else ()):
    for g in v.groups: W[v.index,gi[g.group]]=g.weight
print('без весов',int((W.sum(1)<.5).sum()));W/=np.maximum(W.sum(1,keepdims=True),1e-9)
# перенос каждой кости: туловище и голова — подобие, конечности — поворот и растяжение вдоль кости
def seg(a,b,a1,b1,rad):
    d=(b-a);l=np.linalg.norm(d);d/=l;d1=b1-a1;l1=np.linalg.norm(d1);d1/=l1;R=rot_to(d,d1);Sx=np.eye(3)*rad+np.outer(d,d)*(l1/l-rad);M=np.eye(4);M[:3,:3]=R@Sx;M[:3,3]=a1-M[:3,:3]@a;return M
X=np.zeros((len(NM),4,4));base=np.eye(4);base[:3,:3]*=sc;base[:3,3]=(0,dy,0);X[:]=base
TJ=lambda n,s:J[n+s]
for s,f in(('_l',lambda v:v),('_r',m1)):
    q=lambda a:f(A[a]);up=seg(q('sh'),q('el'),TJ('upperarm',s),TJ('lowerarm',s),sc*1.0);lo=seg(q('el'),q('wr'),TJ('lowerarm',s),TJ('hand',s),sc*1.0)
    X[NM.index('upperarm'+s)]=up;X[NM.index('lowerarm'+s)]=lo;h=seg(q('wr'),q('kn'),TJ('hand',s),TJ('hand',s)+(TJ('middle_01',s)-TJ('hand',s))/np.linalg.norm(TJ('middle_01',s)-TJ('hand',s))*np.linalg.norm(q('kn')-q('wr'))*sc,sc);X[NM.index('hand'+s)]=h
    X[NM.index('thigh'+s)]=seg(q('hip'),q('knee'),TJ('thigh',s),TJ('calf',s),sc);X[NM.index('calf'+s)]=seg(q('knee'),q('ankle'),TJ('calf',s),TJ('foot',s),sc)
    # стопа: носок вперёд
    a,t=q('ankle'),q('toe');d=(t-a)*np.array([1,1,0]);R=rot_to(d,np.array([0,-1.,0]));M=np.eye(4);M[:3,:3]=R*sc;M[:3,3]=TJ('foot',s)-M[:3,:3]@a;M[2,3]+=0;X[NM.index('foot'+s)]=X[NM.index('ball'+s)]=M
hP=np.c_[P0,np.ones(len(P0))];P=np.einsum('vb,bij,vj->vi',W,X,hP)[:,:3]
Ed=np.array([e.vertices[:] for e in o2.data.edges])
def smooth(P,w,it,Ed=Ed):
    cnt=np.zeros(len(P));np.add.at(cnt,Ed[:,0],1);np.add.at(cnt,Ed[:,1],1)
    for _ in range(it):
        for lam in(.5,-.52):
            s=np.zeros_like(P);np.add.at(s,Ed[:,0],P[Ed[:,1]]);np.add.at(s,Ed[:,1],P[Ed[:,0]]);P=P+(s/cnt[:,None]-P)*lam*w[:,None]
    return P
jw=np.zeros(len(P))
for n,r in(('upperarm',.10),('lowerarm',.05),('thigh',.12),('calf',.05),('foot',.04)):
    for s in('_l','_r'): jw=np.maximum(jw,np.exp(-(np.linalg.norm(P-J[n+s],axis=1)/r)**4))
P=smooth(P,jw,10)
ex=np.concatenate([(e[0]*sc+np.array([0,dy,0]))[None] for e in EY]);z=P[:,2]
print('рост',P.min(0).round(3),P.max(0).round(3));HP=HP*sc+np.array([0,dy,0]);q=(HP[:,2]>1.44)&(np.abs(HP[:,0])<.16);HF=HF[q[HF].all(1)];u_=np.unique(HF);mp=-np.ones(len(HP),int);mp[u_]=np.arange(len(u_));HP=HP[u_];HF=mp[HF];print('голова подробно',len(HP));np.savez(f'{TMP}/body_{SEX}_.npz',HP=HP,HF=HF,P=P,F=F,uv=uv.reshape(-1,2),W=W,eye=ex,eyeF=np.array(EY[0][1],dtype=object),names=np.array(NM),jaw=0,allow_pickle=True)
os.replace(f'{TMP}/body_{SEX}_.npz',f'{TMP}/body_{SEX}.npz')
# проверка: привязка и стойка
MA=np.array([mat(m) for m in BJ['aim']]);G=np.eye(4);G[:3,:3]=g2b;MA=np.array([G@m@np.linalg.inv(G) for m in MA]);Pa=np.einsum('vb,bij,vj->vi',W,MA,np.c_[P,np.ones(len(P))])[:,:3]
for q in list(bpy.context.scene.objects): bpy.data.objects.remove(q)
FF=[[i for i in f if i>=0] for f in F.tolist()];a=mesh('bind',P,FF);b=mesh('aim',Pa+np.array([1.4,0,0]),FF);b2=mesh('aim2',Pa@axis_rot((0,0,1),1.3).T+np.array([2.6,0,0]),FF)
s=bpy.context.scene;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='MATCAP';s.display.shading.show_cavity=True;s.render.resolution_x=1500;s.render.resolution_y=800
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=3.8;C=link(bpy.data.objects.new('c',cam));s.camera=C;C.location=(1.1,-6,.95);C.rotation_euler=(math.pi/2,0,0);s.render.filepath=f'{TMP}/body_{SEX}.png';bpy.ops.render.render(write_still=True)
