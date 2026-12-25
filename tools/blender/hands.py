# Кисть в перчатке из анатомической заготовки (Blender Human Base Meshes, CC0).
# blender -b --factory-startup -P tools/blender/hands.py -- <заготовки.blend> <папка для промежуточных файлов>
# Оси кисти (левая): x вдоль пальцев от запястья, y — тыльная сторона, z — к большому пальцу. Правая получается отражением в игре.
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from vb import *
SRC,TMP=args()[:2];ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));reset()
FN=['index','middle','ring','pinky','thumb'];SEG={'index':(19,16,3),'middle':(18,15,4),'ring':(17,14,5),'pinky':(13,12,11),'thumb':(23,22,21)}
o,=append(SRC,['Hand  - Realistic']);o.modifiers['Multires'].levels=1 if 'Multires' in o.modifiers else 0
for m in o.modifiers: m.levels=m.total_levels
fs0=np.empty(len(o.data.polygons),int);o.data.attributes['.sculpt_face_set'].data.foreach_get('value',fs0)
C0=co(o);can=lambda c:np.stack([-c[:,2],-c[:,1],c[:,0]],1);K0=can(C0)
VS={};[VS.setdefault(int(f),set()).update(p.vertices) for p,f in zip(o.data.polygons,fs0)]
seam=lambda a,b:K0[list(VS[a]&VS[b])].mean(0);tipset=VS[10];J={}
for n in FN:
    a,b,c=SEG[n];p2=seam(a,b);p3=seam(b,c);t=K0[list(VS[c])];d=p3-p2;d/=np.linalg.norm(d);far=K0[list(VS[c]|{i for i in tipset if np.linalg.norm(K0[i]-t.mean(0))<.026})];tip=p3+d*0;q=(far-p3)@d;tip=far[q>q.max()-.004].mean(0)
    if n=='thumb': J[n]=[np.array([.026,-.010,.021]),p2+(p2-p3)*.10,p3,tip]
    else: b0=seam(a,24);e=p2-b0;e/=np.linalg.norm(e);J[n]=[p2-e*np.linalg.norm(p3-p2)*1.52,p2,p3,tip]
apply(o);P0=can(co(o));F0=[p[::-1] for p in polys(o)];fs=np.empty(len(o.data.polygons),int);o.data.attributes['.sculpt_face_set'].data.foreach_get('value',fs)
uv0=np.empty(len(o.data.loops)*2,np.float32);o.data.uv_layers.active.data.foreach_get('uv',uv0);uv0=uv0.reshape(-1,2);uv=np.concatenate([uv0[p.loop_start:p.loop_start+p.loop_total][::-1] for p in o.data.polygons]);bpy.data.objects.remove(o)
wr=np.array([.004,.011,.0]);w_c=P0[np.abs(P0[:,0]-.004)<.006].mean(0);wr[1:]=w_c[1:];print('запястье',wr.round(4))
h=mesh('hand',P0,F0,uv)
# веса от костей: тепловая привязка Blender на исходной позе
ar=bpy.data.armatures.new('a');A=link(bpy.data.objects.new('a',ar));active(A);bpy.ops.object.mode_set(mode='EDIT');eb={}
def bone(n,a,b,par=None): q=ar.edit_bones.new(n);q.head=a;q.tail=b;eb[n]=q;q.parent=eb.get(par);return q
bone('lowerarm',(-.25,wr[1],wr[2]),wr);bone('hand',wr,(J['middle'][0]+J['ring'][0])/2-np.array([.006,0,0]),'lowerarm')
for n in FN:
    for i in range(3): bone(f'{n}_0{i+1}',J[n][i],J[n][i+1],f'{n}_0{i}' if i else 'hand')
bpy.ops.object.mode_set(mode='OBJECT');active(h);A.select_set(True);bpy.context.view_layer.objects.active=A;bpy.ops.object.parent_set(type='ARMATURE_AUTO')
BN=['hand','lowerarm']+[f'{n}_0{i}' for n in FN for i in(1,2,3)];gi={g.index:BN.index(g.name) for g in h.vertex_groups};W=np.zeros((len(P0),len(BN)))
for v in h.data.vertices:
    for g in v.groups: W[v.index,gi[g.group]]=g.weight
W/=np.maximum(W.sum(1,keepdims=True),1e-9);h.modifiers.clear();h.parent=None;print('без весов',int((W.sum(1)<.5).sum()),'наибольшие веса',dict(zip(BN,W.max(0).round(2).tolist())))
# исходная поза (пальцы врозь) нужна для запекания затенения
# ---------- поза привязки: пальцы прямые, почти параллельные
D={'index':(1,0,.035),'middle':(1,0,.0),'ring':(1,0,-.035),'pinky':(1,0,-.085)};X=np.eye(4)[None].repeat(len(BN),0);NJ={};nail=vnor(h)
def about(R,p,q): m=np.eye(4);m[:3,:3]=R;m[:3,3]=q-R@p;return m
for n in FN:
    j=J[n];tgt=np.array(D[n],float) if n!='thumb' else (j[1]-j[0]);tgt/=np.linalg.norm(tgt);cur=j[0].copy();NJ[n]=[cur];prevR=np.eye(3)
    for i in range(3):
        L=np.linalg.norm(j[i+1]-j[i]);d=prevR@((j[i+1]-j[i])/L);R=rot_to(d,tgt)@prevR;X[BN.index(f'{n}_0{i+1}')]=about(R,j[i],cur);cur=cur+tgt*L;NJ[n].append(cur);prevR=R
hP=np.c_[P0,np.ones(len(P0))];P=np.einsum('vb,bij,vj->vi',W,X,hP)[:,:3]
# сгладить следы распрямления у суставов
E=np.array([e.vertices[:] for e in h.data.edges]);
def smooth(P,w,it):
    cnt=np.zeros(len(P));np.add.at(cnt,E[:,0],1);np.add.at(cnt,E[:,1],1)
    for _ in range(it):
        for lam in(.5,-.53):
            s=np.zeros_like(P);np.add.at(s,E[:,0],P[E[:,1]]);np.add.at(s,E[:,1],P[E[:,0]]);P=P+(s/cnt[:,None]-P)*lam*w[:,None]
    return P
jw=np.zeros(len(P))
for n in FN:
    for i in range(3): jw=np.maximum(jw,np.exp(-(np.linalg.norm(P-NJ[n][i],axis=1)/.013)**4))
P=smooth(P,jw,6)
# ---------- веса: доля пальца от тепловой карты, вдоль пальца — точные переходы и кость-помощник в суставе (половинный угол)
AB=BN+[f'{n}_0{i}x' for n in FN for i in(1,2,3)];WW=np.zeros((len(P),len(AB)));WW[:,1]=W[:,1]
low=sm(.012,-.045,P[:,0]);arm=W[:,0]+W[:,1];WW[:,0]=arm*(1-low);WW[:,1]=arm*low
for k,n in enumerate(FN):
    f=W[:,2+k*3:5+k*3].sum(1);d=NJ[n][3]-NJ[n][0];d/=np.linalg.norm(d);up=np.array([0,1.,0]) if n!='thumb' else None;s=(P-NJ[n][0])@d;L=[(NJ[n][i]-NJ[n][0])@d for i in range(4)];ix=[AB.index(f'{n}_0{i}') for i in(1,2,3)];hx=[AB.index(f'{n}_0{i}x') for i in(1,2,3)]
    y=(P[:,1]-NJ[n][0][1])*(0 if n=='thumb' else 1);r=.0095 if n!='pinky' else .008
    t=[None]*3
    for i in(1,2):
        c=L[i]+np.clip(y,-.008,.008)*.10;u=np.clip((s-c)/r,-1,1);t[i]=u
    a1=np.ones(len(P));c2=np.where(t[1]>0,sm(0,1,t[1]),0);h2=np.where(t[1]>0,1-sm(0,1,t[1]),sm(-1,0,t[1]));p2=1-c2-h2;c3=np.where(t[2]>0,sm(0,1,t[2]),0);h3=np.where(t[2]>0,1-sm(0,1,t[2]),sm(-1,0,t[2]));p3=1-c3-h3
    WW[:,ix[0]]+=f*p2;WW[:,hx[1]]+=f*h2;WW[:,ix[1]]+=f*c2*p3;WW[:,hx[2]]+=f*c2*h3;WW[:,ix[2]]+=f*c2*c3
    # основание пальца: часть веса уходит помощнику, чтобы костяшка не проваливалась
    b=f*np.minimum(1,arm*2.2)*sm(.03,.004,s);WW[:,ix[0]]-=b*p2*.8;WW[:,hx[0]]+=b*p2*.8
WW=np.clip(WW,0,None);WW/=WW.sum(1,keepdims=True)
keepx=-.060;kf=[i for i,f in enumerate(F0) if max(P0[f][:,0])>keepx and len(f)<9]
# ---------- развёртка: пальцы отдельными островами, чтобы у них была та же плотность
finger=np.array([next((k for k,n in enumerate(FN) if f in SEG[n] and not(n=='thumb' and f==23)),-1) for f in fs]);tips=np.where(fs==10)[0]
for i in tips: c=P0[F0[i]].mean(0);finger[i]=int(np.argmin([np.linalg.norm(c-J[n][3]) for n in FN]))
setco(h,P0);import bmesh
bm=bmesh.new();bm.from_mesh(h.data);bm.faces.ensure_lookup_table();ul=bm.loops.layers.uv.active
for e in bm.edges:
    if len(e.link_faces)!=2: e.seam=True;continue
    a,b=e.link_faces;dif=any((next(l for l in a.loops if l.vert==v)[ul].uv-next(l for l in b.loops if l.vert==v)[ul].uv).length>1e-4 for v in e.verts);e.seam=bool(dif or finger[a.index]!=finger[b.index])
bmesh.ops.delete(bm,geom=[f for i,f in enumerate(list(bm.faces)) if i not in set(kf)],context='FACES_ONLY');bm.to_mesh(h.data);bm.free()
edit(h,lambda:(sel_all(),bpy.ops.uv.unwrap(method='ANGLE_BASED',margin=.004)));pack(h,.0035)
# подразделение: гладкие контуры вблизи; веса и позы переносятся тем же подразделением
def sub(P,name):
    q=dup(h,name);setco(q,P);return subsurf(q,1)
bake=sub(P0,'bake');low=sub(P,'low');PW=[]
for k in range(0,len(AB),3):
    a=np.zeros((len(P),3));c=WW[:,k:k+3];a[:,:c.shape[1]]=c;q=sub(a,'w');PW.append(co(q));bpy.data.objects.remove(q)
Wf=np.clip(np.concatenate(PW,1)[:,:len(AB)],0,None)
bake_ao(bake,TMP+'/hand_ao.png',1024,128,.022)
Pl=co(low);Nl=vnor(low)
meta={'bones':AB,'joints':{n:[p.round(5).tolist() for p in NJ[n]] for n in FN},'wrist':wr.round(5).tolist()}
json.dump({**meta,'spread':{n:[p.round(5).tolist() for p in J[n]] for n in FN}},open(TMP+'/hand.json','w'))
g=corners(low);np.savez(TMP+'/hand.npz',P=g['P'],N=g['N'],T=g['T'],uv=g['uv'],I=g['I'],W=Wf[g['v']],v=g['v'],P0=co(bake)[g['v']]);bpy.ops.wm.save_as_mainfile(filepath=TMP+'/hand.blend',compress=True);print('вершин',len(Pl),'граней',len(low.data.polygons))
