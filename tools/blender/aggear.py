# Снаряжение агентов. Вещь собирается на плоскости (x — вправо, y — вверх, z — наружу) из деталей gunkit и надевается на карту поверхности тела.
from agcloth import *
import gunkit as K
from gunkit import G,ext,box,rc,lathe,rod,screw,ring_mesh,bev,raw_ext,cut,tb,slot,curvemag
import bmesh
from collections import defaultdict
X_,Y_,Z_=np.eye(3)
def gauss2(a,s,wrap=False):
    if s<=0: return a
    r=int(3*s)+1;k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum()
    for ax in(0,1): p=np.pad(a,[(r,r) if i==ax else (0,0) for i in(0,1)],mode='wrap' if wrap and ax==0 else 'edge');a=np.apply_along_axis(lambda q:np.convolve(q,k,'valid'),ax,p)
    return a
class Map: # сетка точек поверхности: ray(u,v)→(начало, направление внутрь)
    def __init__(s,trees,ray,ur,vr,step=.01,smooth=1.5,grow=0,wrap=False,lift=0,miss=None):
        nu=int((ur[1]-ur[0])/step)+1;nv=int((vr[1]-vr[0])/step)+1;s.u=np.linspace(*ur,nu);s.v=np.linspace(*vr,nv);O=np.zeros((nu,nv,3));D=np.zeros((nu,nv,3));H=np.full((nu,nv),np.nan)
        for i,u in enumerate(s.u):
            for j,v in enumerate(s.v):
                o,d=ray(u,v);d=np.asarray(d,float)/np.linalg.norm(d);O[i,j]=o;D[i,j]=d
                for t in trees:
                    q=t.ray_cast(Vector(o),Vector(d),2.)
                    if q[0] is not None: H[i,j]=np.nanmin([H[i,j],q[3]])
        if miss is not None: H[:]=miss
        for _ in range(200): # пробелы — от соседей
            b=np.isnan(H)
            if not b.any(): break
            p=np.pad(H,1,mode='edge');n=np.stack([p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:]]);
            with np.errstate(all='ignore'):
                import warnings;warnings.simplefilter('ignore');H=np.where(b,np.nanmean(n,0),H)
        for _ in range(grow): p=np.pad(H,1,mode='edge');H=np.minimum.reduce([p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:],H])
        H=gauss2(H,smooth,wrap)-lift;s.P=O+D*H[...,None];du=np.gradient(s.P,axis=0);dv=np.gradient(s.P,axis=1);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=2,keepdims=True)+1e-12;f=np.sign((N*-D).sum(2).mean());s.N=N*f;s.du=du
    def _s(s,A,u,v):
        a=np.clip((np.asarray(u)-s.u[0])/(s.u[1]-s.u[0]),0,len(s.u)-1.001);b=np.clip((np.asarray(v)-s.v[0])/(s.v[1]-s.v[0]),0,len(s.v)-1.001);i=a.astype(int);j=b.astype(int);f=(a-i)[...,None];g=(b-j)[...,None];return (A[i,j]*(1-f)+A[i+1,j]*f)*(1-g)+(A[i,j+1]*(1-f)+A[i+1,j+1]*f)*g
    def at(s,Q): Q=np.asarray(Q,float);n=s._s(s.N,Q[:,0],Q[:,1]);n/=np.linalg.norm(n,axis=1,keepdims=True);return s._s(s.P,Q[:,0],Q[:,1])+n*Q[:,2:3]
    def frame(s,u,v,tw=0): # жёсткая посадка: матрица 3×3 (столбцы — право, верх, наружу) и точка
        p=s._s(s.P,[u],[v])[0];n=s._s(s.N,[u],[v])[0];n/=np.linalg.norm(n);r=s._s(s.du,[u],[v])[0];r-=n*(r@n);r/=np.linalg.norm(r);t=np.cross(n,r);R=np.stack([r,t,n],1);return (R@axis_rot((0,0,1),tw) if tw else R),p
def dirs(az,el): return np.array([math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)])
def sub(o,su=.02,sv=.02): # плоская деталь режется сеткой, чтобы гнуться
    if len(o.modifiers): apply(o)
    b=bmesh.new();b.from_mesh(o.data)
    for ax,st in((0,su),(1,sv)):
        if not st: continue
        c=[v.co[ax] for v in b.verts];lo,hi=min(c),max(c);n=int((hi-lo)/st)
        for k in range(1,n+1):
            p=[0,0,0];p[ax]=lo+(hi-lo)*k/(n+1);nn=[0,0,0];nn[ax]=1;bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=p,plane_no=nn,dist=1e-5)
    b.to_mesh(o.data);b.free();o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def grid(P,close_u=False,close_v=False,flip=False): # сетка точек [i][j] → грани
    P=np.asarray(P,float);a,b=P.shape[:2];F=[]
    for i in range(a if close_u else a-1):
        for j in range(b if close_v else b-1): q=[i*b+j,((i+1)%a)*b+j,((i+1)%a)*b+(j+1)%b,i*b+(j+1)%b];F.append(q[::-1] if flip else q)
    return P.reshape(-1,3),F
class Kit:
    def __init__(s,B,sk,cloth=()): # cloth — [(точки, грани)] одежды в исходной позе
        s.B=B;s.sk=sk;s.J=sk.J;s.out=[];s.team=None;s.ni={n:i for i,n in enumerate(B.names)};s.cl=[(np.asarray(P),F) for P,F in cloth];s.mirr=False;s.T={};s.C=np.array([0,B.P[B.P[:,2]>1.62][:,1].mean(),1.705 if B.P[:,2].max()>1.8 else 1.655])
        tr=lambda P:lambda f:all((abs(P[i][0])<.225 or P[i][2]<1.24) and P[i][2]<1.535 for i in f)
        s.trunk=s.trees(tr);s.limb=s.trees(lambda P:lambda f:True);cz=s.C[2];s.skin=[BVHTree.FromPolygons([tuple(p) for p in B.P],[f for f in B.polys if all(B.P[i][2]>cz-.155 and abs(B.P[i][0])<.115 for i in f)])]
        yc=.02;s.yc=yc;s.r0=.16
        s.M=lambda k,**a:s.T.setdefault((k,tuple(sorted(a.items()))),s.make(k,**a))
    def trees(s,flt):
        o=[]
        for P,F in [(s.B.P,s.B.polys)]+s.cl:
            q=flt(P);f=[x for x in F if q(x)]
            if f: o.append(BVHTree.FromPolygons([tuple(p) for p in P],f))
        return o
    def make(s,k,smooth=1.5,grow=0,lift=0):
        a=dict(smooth=smooth,grow=grow,lift=lift);r=s.r0;yc=s.yc;J=s.J
        if k=='front': return Map(s.trunk,lambda u,v:((u,-1,v),Y_),(-.24,.24),(.80,1.50),**a)
        if k=='back': return Map(s.trunk,lambda u,v:((-u,1,v),-Y_),(-.24,.24),(.80,1.50),**a)
        if k=='waist': return Map(s.trunk,lambda u,v:((math.sin(u/r)*.8,yc-math.cos(u/r)*.8,v),(-math.sin(u/r),math.cos(u/r),0)),(-math.pi*r*1.12,math.pi*r*1.12),(.80,1.30),**a)
        if k=='over': return Map(s.trees(lambda P:lambda f:all(P[i][2]<1.50 and (abs(P[i][0])>.055 or P[i][2]<1.45) for i in f)),lambda u,v:((u,.005-math.cos(v/.13)*.6,1.33+math.sin(v/.13)*.6),(0,math.cos(v/.13),-math.sin(v/.13))),(.02,.20),(-.10,.51),**a) # через левое плечо, спереди назад
        if k=='neck': # вокруг шеи: расстояние изнутри наружу, не шире ворота
            def ray(u,v):
                d=np.array([math.sin(u/.075),-math.cos(u/.075),0]);c=np.array([0,yc-.006-(v-1.5)*.30,v]);q=s.B.tree.ray_cast(Vector(c),Vector(d),.3);r=min(max(q[3] if q[0] is not None else .06,.050),.074);return c+d*(r+lift+.1),-d
            m=Map([],ray,(-math.pi*.0825,math.pi*.0825),(1.44,1.62),miss=.1,smooth=0);H=np.linalg.norm(m.P-np.array([0,yc,0])-np.stack([0*m.P[...,0],-.006-(m.P[...,2]-1.5)*.30,m.P[...,2]],-1),axis=2);H=gauss2(H,2,True);A_=np.stack([np.sin(m.u/.075),-np.cos(m.u/.075),0*m.u],1)[:,None];m.P=np.stack([0*H,yc-.006-(m.v[None]-1.5)*.30+0*H,m.v[None]+0*H],-1)+A_*H[...,None];m.N=np.broadcast_to(A_,m.P.shape).copy();m.du=np.gradient(m.P,axis=0);return m
        if k in('thigh','calf','arm','fore'):
            A,Bp={'thigh':('thigh_l','calf_l'),'calf':('calf_l','foot_l'),'arm':('upperarm_l','lowerarm_l'),'fore':('lowerarm_l','hand_l')}[k];A,Bp=J[A],J[Bp];L=np.linalg.norm(Bp-A);d=(A-Bp)/L;e0=np.array([1.,0,0]) if k in('thigh','calf') else np.array([0,0,1.]);e0=e0-d*(e0@d);e0/=np.linalg.norm(e0);e1=np.cross(d,e0);R=.075 if k=='thigh' else .055 if k=='calf' else .05
            t=s.trees(lambda P:lambda f:all(P[i][0]>.004 for i in f)) if k in('thigh','calf') else s.limb # u — вокруг (0 — наружная сторона), v — вдоль от нижнего сустава вверх
            return Map(t,lambda u,v:(tuple(Bp+d*v+(e0*math.cos(u/R)+e1*math.sin(u/R))*.4),-(e0*math.cos(u/R)+e1*math.sin(u/R))),(-math.pi*R,math.pi*R),(0,L),**a)
    # запись детали
    def add(s,P,F,role,bones=None,W=None,soft=0,edge=38,hi=None):
        P=np.asarray(P,float)
        if W is None: W=s.weights(P,bones)
        s.out.append(dict(P=P,F=[list(map(int,f)) for f in F],role=role,W=W,team=s.team,soft=soft,edge=edge,hi=hi))
    def weights(s,P,bones=None):
        if isinstance(bones,str): W=np.zeros((len(P),len(s.ni)));W[:,s.ni[bones]]=1;return W
        if isinstance(bones,dict): W=np.zeros((len(P),len(s.ni)));[W.__setitem__((slice(None),s.ni[k]),v) for k,v in bones.items()];return W/W.sum(1,keepdims=True)
        W=s.B.near(P)[2]
        if bones: # только перечисленные кости
            m=np.zeros(len(s.ni));m[[s.ni[b] for b in bones]]=1;W=W*m;b=W.sum(1)<.05;W[b]=0;W[b,s.ni[bones[0]]]=1;W/=W.sum(1,keepdims=True)
        return W
    def flush(s,fn,bones=None,rigid=None,soft=0,mirror=False,su=None,sv=None): # всё, что собрано gunkit, → на тело через fn(точки)
        L=G.out;G.out=[]
        for o,_,role in L:
            if su or sv: sub(o,su,sv)
            elif len(o.modifiers): apply(o)
            P=fn(co(o));F=polys(o)
            if len(F)>420 and role in('nylon','poly','poly2','leather'): setco(o,P);decimate(o,max(.45,min(.75,300/len(F))));P=co(o);F=polys(o)
            W=s.weights(rigid[None],bones)[[0]*len(P)] if rigid is not None else None;s.add(P,F,role,bones,W,soft)
            if mirror: s.mirror(1)
            bpy.data.objects.remove(o)
    def mirror(s,n): # отражение последних n деталей на правую сторону
        sw=[s.ni.get(x[:-2]+'_r' if x.endswith('_l') else x[:-2]+'_l' if x.endswith('_r') else x) for x in s.B.names]
        for d in s.out[-n:]: s.out.append({**d,'twin':d,'P':d['P']*np.array([-1,1,1]),'F':[f[::-1] for f in d['F']],'W':d['W'][:,sw],'hi':None if d['hi'] is None else (d['hi'][0]*np.array([-1,1,1]),[f[::-1] for f in d['hi'][1]])})
    def on(s,m,bones=None,**k): s.flush(m.at,bones,**k) # облегает
    def stick(s,m,u,v,bones=None,tw=0,h=0,tilt=0,**k): # жёстко в точке карты
        R,p=m.frame(u,v,tw)
        if tilt: R=R@axis_rot((1,0,0),tilt)
        s.flush(lambda Q:Q@R.T+p+R[:,2]*h,bones,rigid=p,**k)
    # ---------- плоские заготовки
def slab(w,h,t,role,r=.008,b=.003,x=0,y=0,z=0,ch=0,seg=2,pts=None): # подушка/пластина от z до z+t
    p=pts or ([(-w/2,-h/2,r),(w/2,-h/2,r),(w/2,h/2,r),(-w/2,h/2,r)] if not ch else [(-w/2,-h/2,r),(w/2,-h/2,r),(w/2,h/2-ch,r),(w/2-ch*.8,h/2,r),(-w/2+ch*.8,h/2,r),(-w/2,h/2-ch,r)])
    return ext([(q[0]+x,q[1]+y,*q[2:]) for q in p],t,role,z=z+t/2,bv=min(b,t*.48),seg=seg)
def web(x0,x1,y,w=.025,z=0,role='web',loop=.038,h=.0026,n=2): # стропа, прошитая петлями
    m=max(1,round((x1-x0)/loop)) if loop else 1;xs=[];hs=[]
    for i in range(m):
        for k in range(n): f=k/n;xs.append(x0+(x1-x0)*(i+f)/m);hs.append(.0009+(h-.0009)*math.sin(math.pi*f)**.6 if loop else h)
    xs.append(x1);hs.append(.0009 if loop else h);R=[]
    for x,q in zip(xs,hs): R.append([(x,y-w/2,z),(x,y-w/2+.0009,z+q),(x,y+w/2-.0009,z+q),(x,y+w/2,z)])
    P,F=grid(R);o=mesh('w',P,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.z for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(o.data);bm.free();return K.put(o,role)
def strapv(x,y0,y1,w=.025,t=.0022,role='web',z=0): return box(x-w/2,x+w/2,y0,y1,t,role,z=z+t/2,bv=.0007,seg=1)
def buckle(x,y,w=.030,h=.034,role='poly',z=0,rot=0): # фастекс
    n=len(G.out);ext([(x-w*.5,y-h*.05,.003),(x-w*.38,y-h*.5,.003),(x+w*.38,y-h*.5,.003),(x+w*.5,y-h*.05,.003)],.0085,role,z=z+.0048,bv=.0018,seg=1,n=2);ext([(x-w*.46,y,.002),(x+w*.46,y,.002),(x+w*.42,y+h*.45,.003),(x-w*.42,y+h*.45,.003)],.0075,role,z=z+.0044,bv=.0016,seg=1,n=2,cuts=[slot(x-w*.30,x+w*.30,y+h*.22,y+h*.34,.03,z)])
    for s_ in(-1,1): box(x+s_*w*.42-.003,x+s_*w*.42+.003,y-h*.22,y+h*.02,.0095,role,z=z+.0048,bv=.0012,seg=1)
    if rot:
        c=math.cos(rot);d=math.sin(rot)
        for o,_,_ in G.out[n:]:
            if len(o.modifiers): apply(o)
            P=co(o);a=P[:,0]-x;b=P[:,1]-y;P[:,0]=x+a*c-b*d;P[:,1]=y+a*d+b*c;setco(o,P)
def moved(n,dx=0,dy=0,dz=0,R=None): # сдвиг/поворот деталей, добавленных после n
    for o,_,_ in G.out[n:]:
        if len(o.modifiers): apply(o)
        P=co(o);P=P if R is None else P@R.T;setco(o,P+np.array([dx,dy,dz]))
def magtop(x,y,z,w=.062,d=.021,h=.05,role='poly'): # магазин, торчащий из подсумка
    ext([(x-w/2,y,.004),(x+w/2,y,.004),(x+w/2,y+h,.006),(x-w/2,y+h,.006)],d,role,z=z,bv=.0022,seg=2);ext([(x-w/2-.002,y+h-.009,.003),(x+w/2+.002,y+h-.009,.003),(x+w/2+.002,y+h,.004),(x-w/2-.002,y+h,.004)],d+.004,role,z=z,bv=.0016)
    for i in range(4): box(x-w*.40+i*w*.23,x-w*.40+i*w*.23+w*.10,y,y+h*.72,d+.0022,role,z=z,bv=.0009,seg=1)
def pouch_mag(x,y,w=.074,h=.125,d=.030,n=1,flap=False,role='nylon',mag=True): # подсумок на магазин; x — середина, y — низ
    slab(w,h,d,role,r=.010,b=.006,x=x,y=y+h/2);box(x-w/2+.003,x+w/2-.003,y+h*.70,y+h*.70+.020,.0016,'web',z=d+.0004,bv=.0006,seg=1);box(x-.0125,x+.0125,y+h*.06,y+h*(.70),.0018,'web',z=d+.0005,bv=.0007,seg=1)
    if flap: # клапан с пряжкой
        n0=len(G.out);slab(w+.006,h*.42,.0045,role,r=.012,b=.002,x=x,y=y+h*.84,z=d-.001);slab(w+.004,d*1.02,.004,role,r=.004,b=.0015,x=x,y=0);moved(len(G.out)-1,0,y+h*1.05,d*.5,axis_rot((1,0,0),-math.pi/2));strapv(x,y+h*.40,y+h*.98,.024,.002,'web',d+.003);buckle(x,y+h*.52,.028,.030,'poly',d+.002)
    elif mag:
        magtop(x,y+h-.012,d*.5,w*.82,d*.70,.046);strapv(x,y+h*.86,y+h+.030,.010,.0022,'web',d-.001)
def pouch_box(x,y,w,h,d,role='nylon',zip_=True,flap=0): # утилитарный подсумок
    slab(w,h,d,role,r=.012,b=.007,x=x,y=y+h/2)
    if zip_:
        for f in(.004,): # молния по кромке
            p=rc([(x-w/2+f,y+h*.45),(x-w/2+f,y+h-f,.014),(x+w/2-f,y+h-f,.014),(x+w/2-f,y+h*.45)],4);q=[np.array(a) for a in p];c=np.array([x,y+h*.5]);ext([tuple(a) for a in q]+[tuple(c+(a-c)*.955) for a in q[::-1]],.0024,'poly',z=d-.0016,bv=.0007,seg=1)
        box(x+w/2-.006,x+w/2-.002,y+h*.36,y+h*.46,.003,'metal',z=d*.8,bv=.0008,seg=1)
    for f in(.30,.68): web(x-w*.42,x+w*.42,y+h*f,.020,d,'web',.030,.0022,3) if not flap else None
    if flap: slab(w+.006,h*flap,.0045,role,r=.014,b=.002,x=x,y=y+h*(1-flap/2)+.003,z=d-.001);strapv(x,y+h*.18,y+h*.9,.022,.002,'web',d+.003);buckle(x,y+h*.34,.026,.028,'poly',d+.002)
def radio(x,y,ant=.20,role='poly'): # рация в чехле с антенной
    slab(.062,.100,.034,'nylon',r=.008,b=.005,x=x,y=y+.05);box(x-.027,x+.027,y+.07,y+.140,.028,role,z=.017,bv=.0035,seg=2,r=.004);box(x-.020,x+.012,y+.104,y+.130,.030,'poly2',z=.0175,bv=.001);
    n=len(G.out);lathe([(0,.0075),(.010,.0075),(.011,.006),(.014,.006)],role,x+.014,.015,14,'y');lathe([(0,.0062),(.030,.0058),(.032,.0040),(ant,.0032),(ant+.004,.0022)],'rubber',x-.016,.015,12,'y');[None for _ in(0,)]
    for o,_,_ in G.out[n:]: P=co(o) if not len(o.modifiers) else co(apply(o));setco(o,P+np.array([0,y+.139,0]))
    strapv(x,y+.05,y+.135,.016,.002,'web',.033)
def patch(x,y,w,h,z=0,role='mark'): slab(w,h,.0016,role,r=.004,b=.0006,x=x,y=y,z=z,seg=1)
def bolt3(m): # эмблема игры — молния, плоская
    pass
# ---------- кривые, трубки, ленты
def spline(P,n):
    P=np.asarray(P,float);k=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,k[-1],n);o=[]
    for x in t:
        i=min(max(np.searchsorted(k,x)-1,0),len(P)-2);f=(x-k[i])/max(k[i+1]-k[i],1e-9);a=P[max(i-1,0)];b=P[i];c=P[i+1];d=P[min(i+2,len(P)-1)];o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f**3))
    return np.array(o)
def tube(P,r,seg=8,closed=False,cap=True): # трубка по точкам; r — число или список
    P=np.asarray(P,float);n=len(P);r=np.broadcast_to(r,(n,));T=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12;u=np.cross(T[0],[.3,.5,.81]);u/=np.linalg.norm(u);R=[]
    for i in range(n): u=u-T[i]*(u@T[i]);u/=np.linalg.norm(u);v=np.cross(T[i],u);a=np.arange(seg)/seg*2*np.pi;R.append(P[i]+(np.cos(a)[:,None]*u+np.sin(a)[:,None]*v)*r[i])
    Q,F=grid(R,close_u=closed,close_v=True,flip=True)
    if cap and not closed: F+=[list(range(seg)),[(n-1)*seg+i for i in range(seg)][::-1]]
    return Q,F
def ribbon(P,N,w,t,closed=False): # лента: точки, нормали поверхности, ширина, толщина
    P=np.asarray(P,float);N=np.asarray(N,float);n=len(P);T=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0);S=np.cross(N,T);S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-12;w=np.broadcast_to(w,(n,))[:,None]/2;e=.0008
    R=np.stack([P-S*w,P-S*(w-e)+N*t,P+S*(w-e)+N*t,P+S*w,],1);Q,F=grid(R,close_u=closed,flip=False);a=np.cross(Q[F[1][1]]-Q[F[1][0]],Q[F[1][3]]-Q[F[1][0]])@N[0]
    return Q,(F if a>0 else [f[::-1] for f in F])
def thick(P,F,t,N=None): # тонкая оболочка → с толщиной внутрь и бортом
    o=mesh('t',P,F);N=vnor(o) if N is None else N;bpy.data.objects.remove(o);n=len(P);_,e=border(F,n);dirs_={}
    for f in F:
        for i in range(len(f)): dirs_[(f[i],f[(i+1)%len(f)])]=1
    G_=[list(f) for f in F]+[[i+n for i in f][::-1] for f in F]
    for a,b in e:
        if (a,b) not in dirs_: a,b=b,a
        G_.append([b,a,a+n,b+n])
    return np.r_[P,np.asarray(P)-N*t],G_
# ---------- голова
class Head:
    def __init__(s,k,trees=None,smooth=2.5,grow=0,rmin=None):
        s.k=k;s.C=k.C;na,ne=121,61;s.az=np.linspace(-math.pi,math.pi,na);s.el=np.linspace(-1.15,math.pi/2,ne);R=np.zeros((na,ne));tr=trees or k.skin
        for i,a in enumerate(s.az):
            for j,e in enumerate(s.el):
                d=dirs(a,e);h=[q[3] for t in tr for q in [t.ray_cast(Vector(s.C+d*.6),Vector(-d),.6)] if q[0] is not None];R[i,j]=.6-min(h) if h else .082
        for _ in range(grow): p=np.pad(R,1,mode='edge');R=np.maximum.reduce([p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:],R])
        if rmin: R=np.maximum(R,rmin)
        s.R=gauss2(R,smooth,True)
        for j,e in enumerate(s.el): # у макушки меридианы сходятся: сглаживание шире
            if e>.7: f=np.fft.rfftfreq(na-1)*(na-1);g=np.fft.irfft(np.fft.rfft(s.R[:-1,j])*np.exp(-.5*(f*2*np.pi/(na-1)*min(1.6/max(math.cos(e),.02),60))**2),na-1);s.R[:-1,j]=g;s.R[-1,j]=g[0]
    def r(s,az,el): a=np.clip((np.asarray(az)+math.pi)/(2*math.pi)*(len(s.az)-1),0,len(s.az)-1.001);b=np.clip((np.asarray(el)+1.15)/(math.pi/2+1.15)*(len(s.el)-1),0,len(s.el)-1.001);i=a.astype(int);j=b.astype(int);f=a-i;g=b-j;return (s.R[i,j]*(1-f)+s.R[i+1,j]*f)*(1-g)+(s.R[i,j+1]*(1-f)+s.R[i+1,j+1]*f)*g
    def p(s,az,el,off=0): az=np.asarray(az,float);el=np.asarray(el,float);d=np.stack([np.sin(az)*np.cos(el),-np.cos(az)*np.cos(el),np.sin(el)],-1);return s.C+d*(s.r(az,el)+off)[...,None]
    def d(s,D,off=0): D=np.asarray(D,float);D=D/np.linalg.norm(D,axis=-1,keepdims=True);return s.p(np.arctan2(D[...,0],-D[...,1]),np.arcsin(np.clip(D[...,2],-1,1)),off),D
    def frame(s,az,el,off=0,tw=0): n=dirs(az,el);p=s.p(az,el,off);r=np.array([math.cos(az),math.sin(az),0]);t=np.cross(n,r);R=np.stack([r,t,n],1);return (R@axis_rot((0,0,1),tw)),p
    def stick(s,az,el,off=0,tw=0,role=None,bones='Head',tilt=0): R,p=s.frame(az,el,off,tw);R=R@axis_rot((1,0,0),tilt) if tilt else R;s.k.flush(lambda Q:Q@R.T+p,bones)
    def shell(s,brim,off,th,role,na=64,ne=16,bones='Head',top=1.555,rim=None): # колпак от кромки brim(az) до макушки
        az=np.linspace(-math.pi,math.pi,na,endpoint=False);P=[]
        for a in az: e=brim(a);t=np.linspace(0,1,ne)**.9;el=e+(top-e)*t;P.append(s.p(np.full(ne,a),el,off(a,el) if callable(off) else off))
        Q,F=grid(P,close_u=True);F.append([i*ne+ne-1 for i in range(na)]);A=np.array(P);I=[A[:,0]-np.array([dirs(a,brim(a)) for a in az])*th,A[:,3]-np.array([dirs(a,brim(a)+.1) for a in az])*(th+.004)];n0=len(Q);Q2=np.r_[Q,I[0],I[1]];F2=F+[f for i in range(na) for f in([i*ne,(i+1)%na*ne,n0+(i+1)%na,n0+i][::-1],[n0+i,n0+(i+1)%na,n0+na+(i+1)%na,n0+na+i][::-1])];s.k.add(Q2,F2,role,bones);e=np.array([p[0] for p in P])
        if rim: d=np.array([dirs(a,brim(a)) for a in az]);T=tube(e-d*th*.5,rim[1],6,True);s.k.add(*T,rim[0],bones)
        return e
    def pane(s,outline,off,th,role,n=40,m=14,bones='Head',bulge=0): # стекло: ровная сетка без сходящихся линий
        t=np.arange(720)/720;c=np.array([outline(x) for x in t]);o=c[:,0].mean();a0,a1=c[:,0].min(),c[:,0].max();az=(a0+a1)/2+(a1-a0)/2*.998*np.sin(np.linspace(-1,1,n)*math.pi/2);up=c[t<.5];lo=c[t>=.5];f=lambda L:np.interp(az,L[np.argsort(L[:,0]),0],L[np.argsort(L[:,0]),1]);e1,e0=f(up),f(lo);R=[]
        for v in np.linspace(0,1,m): q=np.c_[az,e0+(e1-e0)*v];x=(az-(a0+a1)/2)/((a1-a0)/2);R.append(s.p(q[:,0],q[:,1],(off(q) if callable(off) else off)+bulge*np.clip(1-x**2,0,1)*(1-(2*v-1)**2)))
        Q,F=grid(np.array(R));i=F[len(F)//2];a=np.cross(Q[i[1]]-Q[i[0]],Q[i[2]]-Q[i[0]])@(Q[i[0]]-s.C);F=F if a>0 else [g[::-1] for g in F];s.k.add(*thick(Q,F,th),role,bones)
    def panel(s,outline,off,th,role,n=40,m=8,bones='Head',bulge=0):
        if role=='glass': return s.pane(outline,off,th,role,max(n//2,20),14,bones,bulge)
        return s.panel0(outline,off,th,role,n,m,bones,bulge)
    def panel0(s,outline,off,th,role,n=40,m=8,bones='Head',bulge=0): # щиток: outline(t)→(az,el) — замкнутый контур, центр — среднее
        t=np.arange(n)/n;c=np.array([outline(x) for x in t]);o=c.mean(0);R=[]
        for k in range(m+1): f=1-(k/m)**1.25*.97 if k else 1;q=o+(c-o)*f;R.append(s.p(q[:,0],q[:,1],(off(q) if callable(off) else off)+bulge*(1-f**2)))
        Q,F=grid(np.array(R),close_v=True,flip=False);F.append([m*n+i for i in range(n)]);a=np.cross(Q[F[0][1]]-Q[F[0][0]],Q[F[0][2]]-Q[F[0][0]])@(Q[F[0][0]]-s.C)
        if a<0: F=[f[::-1] for f in F]
        if (np.cross(Q[F[-1][1]]-Q[F[-1][0]],Q[F[-1][2]]-Q[F[-1][0]])@(Q[F[-1][0]]-s.C))<0: F[-1]=F[-1][::-1]
        Q2,F2=thick(Q,F,th);s.k.add(Q2,F2,role,bones);return R[0]
    def strap(s,pts,w=.018,t=.0022,off=.001,role='web',n=26,bones='Head',closed=False): # ремешок по (az,el)
        q=spline(np.array(pts,float),n);P=s.p(q[:,0],q[:,1],off);N=P-s.C;N/=np.linalg.norm(N,axis=1,keepdims=True);s.k.add(*ribbon(P,N,w,t,closed),role,bones)
    def helmet(s,role='shell',off=.019,front=.36,side=.26,back=-.24,rails=True,shroud=True,cover=None,sm_=0):
        def brim(a):
            x=abs(a)/math.pi;return front+(side-front)*sm(.22,.40,x)+(back-side)*sm(.55,.72,x)
        s.shell(brim,lambda a,el:off+.0035*np.cos(el*2)*0,.007,role,72,18,rim=('rubber',.0034))
        if rails:
            for sg in(1,-1):
                ext([(-.052,-.010,.004),(.050,-.010,.004),(.044,.012,.004),(.010,.016,.004),(-.046,.012,.004)],.0075,'poly',z=.0035,bv=.0014,cuts=[slot(-.040,-.012,-.003,.006,.03,0),slot(.004,.034,-.003,.006,.03,0)]);[screw(x,.004,.007,1,.0036) for x in(-.047,.045)];sub(G.out[0][0],.018,0);s.stick(sg*1.52,.40,off,tw=-sg*.10)
        if shroud:
            ext([(-.024,-.020,.004),(.024,-.020,.004),(.020,.022,.006),(-.020,.022,.006)],.008,'poly',z=.003,bv=.0016,cuts=[raw_ext([(-.009,-.010),(.009,-.010),(.009,.012),(-.009,.012)],.003,.02)]);[screw(x,y,.007,1,.003) for x,y in((-.017,-.014),(.017,-.014),(0,.018))];s.stick(0,.72,off)
        G.out=[]
        for a,e,w,h in((0,1.20,.066,.042),(1.05,.98,.05,.05),(-1.05,.98,.05,.05),(math.pi,.62,.085,.045)): s.drape(a,e,off,lambda:slab(w,h,.0040,'velcro',r=.008,b=.0006,seg=1))
        # подвеска: ремешки к подбородку
        for sg in(1,-1): s.strap([(sg*1.15,.30),(sg*1.02,-.20),(sg*.72,-.62),(sg*.30,-.88),(0,-.96)],.016,off=.003);s.strap([(sg*2.15,.10),(sg*1.75,-.38),(sg*1.02,-.55)],.015,off=.004)
        slab(.030,.020,.007,'poly',r=.005,b=.002);s.stick(.78,-.60,.003,tw=.8)
        return brim
    def drape(s,a,e,off,fn,bones='Head',step=.016): # гибкая накладка на колпак: плоскость → направления
        fn();R,p=s.frame(a,e);r0=float(s.r(a,e))+off
        def f(Q): D=R[:,2]*r0+Q[:,:1]*R[:,0]+Q[:,1:2]*R[:,1];q,_=s.d(D,off);d=D/np.linalg.norm(D,axis=1,keepdims=True);return q+d*Q[:,2:3]
        s.k.flush(f,bones,su=step,sv=step)
    def headset(s,az=1.60,el=-.06,off=.004,band=True,mic=1,role='poly2',cup=1.): # активные наушники с микрофоном
        for sg in(1,-1):
            ext([(-.026*cup,-.034*cup,.016),(.026*cup,-.034*cup,.016),(.024*cup,.036*cup,.018),(-.024*cup,.036*cup,.018)],.016,'rubber',z=.006,bv=.005,seg=3);ext([(-.024*cup,-.032*cup,.014),(.024*cup,-.032*cup,.014),(.021*cup,.034*cup,.016),(-.021*cup,.034*cup,.016)],.018,role,z=.020,bv=.006,seg=4);ext([(-.014,-.020,.007),(.014,-.020,.007),(.012,.018,.007),(-.012,.018,.007)],.004,'poly',z=.029,bv=.0014);[box(-.010,.010,y,y+.003,.003,'poly2',z=.031,bv=.0008,seg=1) for y in(-.012,-.004,.004)];rod(-.016,.004,.0042,'rubber',y=.030,z=.026,seg=12);s.stick(sg*az,el,off)
        if band:
            t=np.linspace(-1.50,1.50,34);D=np.stack([np.sin(t),np.full(34,-.06),np.cos(t)],1);P,N=s.d(D,off+.004);s.k.add(*ribbon(P,N,.026,.007),'rubber','Head')
        if mic:
            P=spline([s.p(1.42,-.20,off+.022),s.p(1.05,-.40,.026),s.p(.62,-.42,.022),s.p(.36,-.40,.020)],16);s.k.add(*tube(P,.0022,6),'poly','Head');a=P[-1];b=P[-2];d=(a-b)/np.linalg.norm(a-b);s.k.add(*tube([a-d*.004,a,a+d*.016,a+d*.020],[.004,.0072,.0072,.004],10),'rubber','Head')
    def goggles(s,off=.020,lens='glass',frame='rubber',w=.92,e0=.03,h=.25,strap=True,so=.004): # очки-маска
        def ol(k): return lambda t:(math.copysign(abs(math.cos(t*2*math.pi))**.62,math.cos(t*2*math.pi))*w*k,e0+math.copysign(abs(math.sin(t*2*math.pi))**.70,math.sin(t*2*math.pi))*h*k+.075*math.exp(-((t-.75)/.045)**2))
        s.panel(ol(.90),off,.004,lens,48,7,bulge=.006)
        t=np.arange(48)/48;c=np.array([ol(1.0)(x) for x in t]);P=s.p(c[:,0],c[:,1],off-.004);s.k.add(*tube(P,.0062,8,True),frame,'Head');P=s.p(c[:,0]*1.02,c[:,1],np.full(48,.004));s.k.add(*tube(P,.0068,6,True),'foam','Head')
        a=s.p(c[:,0],c[:,1],off-.006);b=s.p(c[:,0]*1.02,c[:,1],np.full(48,.003));Q,F=grid([a,b],close_v=True);s.k.add(Q,F,frame,'Head');s.k.add(Q,[f[::-1] for f in F],frame,'Head')
        if strap: s.strap([(sg_*.0+a_,e) for sg_ in(1,) for a_,e in((w*.98,e0),(1.45,e0+.02),(2.2,e0+.06),(math.pi-.001,e0+.08))],.030,.003,so);s.strap([(-a_,e) for a_,e in((w*.98,e0),(1.45,e0+.02),(2.2,e0+.06),(math.pi-.001,e0+.08))],.030,.003,so)
# ---------- мягкие вещи из тела
def closed_sub(B,sel): # часть тела, закрытая по срезу
    i=np.nonzero(sel)[0];mp=-np.ones(len(B.P),int);mp[i]=np.arange(len(i));F=[[int(mp[a]) for a in f] for f in B.polys if all(mp[a]>=0 for a in f)];o=mesh('cs',B.P[i],F);b=bmesh.new();b.from_mesh(o.data);bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');bmesh.ops.holes_fill(b,edges=[e for e in b.edges if e.is_boundary]);bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4]);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free();return o
def hug(B,sel,ease,voxel,smooth,keep): # облегающая деталь по телу: маска, ботинок, балаклава
    o=closed_sub(B,sel);P=co(o);N=vnor(o);setco(o,P+N*(ease(P)[:,None] if callable(ease) else ease));mod(o,'REMESH',mode='VOXEL',voxel_size=voxel);apply(o);Q=lap(co(o),edges(o),1,smooth,.5,-.35);F=polys(o);bpy.data.objects.remove(o);k=keep(Q);F=[f for f in F if all(k[i] for i in f)];u=np.unique(np.concatenate([np.array(f) for f in F]));mp=-np.ones(len(Q),int);mp[u]=np.arange(len(u));F=[[int(mp[i]) for i in f] for f in F];return fair(Q[u],F),F
def fair(P,F,it=14): # ровный край среза
    b,e=border(F,len(P));e=np.array(e);return lap(P,e,b.astype(float),it,.5,-.46)
def dec(P,F,ratio): o=mesh('d',P,F);decimate(o,ratio);r=co(o),polys(o);bpy.data.objects.remove(o);return r
def boots(k,*a,**q): n=len(k.out);boot1(k,*a,**q);k.mirror(len(k.out)-n)
def boot1(k,top=.235,role='boot',sole='rubber',lace='web',h=.030,bulk=0,tris=1500,strap=0): # ботинки: голенище по ноге, рант, подошва с грунтозацепами, шнуровка
    B=k.B;z0=B.P[:,2].min();sel=(B.P[:,0]>.004)&(B.P[:,2]<top+.05)
    def ease(P): z=P[:,2]-z0;return .009+bulk+.004*sm(.10,.03,z)+.004*sm(.14,.2,z)
    Q,F=hug(B,sel,ease,.0055,14,lambda P:(P[:,2]<top)&(P[:,2]>-1));Q=Q-np.array([0,0,0]);lo=h*.80;t=sm(.085,.0,Q[:,2]-z0);Q[:,2]=np.maximum(Q[:,2],lo+.12*(Q[:,2]-lo)*(Q[:,2]<lo));toe=sm(-.10,-.19,Q[:,1])*sm(.10,.05,Q[:,2]);Q[:,2]+=toe*.010;E_=None;hi=(Q,F);P2,F2=dec(Q,F,min(1,tris/(2*len(F))));tb_=[BVHTree.FromPolygons([tuple(p) for p in Q],F)];k.add(P2,F2,role,['calf_l','foot_l','ball_l'],soft=2,hi=hi)
    # подошва по контуру следа
    from mathutils.geometry import convex_hull_2d
    NS=84
    low=Q[Q[:,2]<.075][:,:2];hull=low[convex_hull_2d([tuple(p) for p in low])];c=hull.mean(0);a=np.linspace(-np.pi,np.pi,NS,endpoint=False);d=np.stack([np.cos(a),np.sin(a)],1);n_=np.array([hull[i]-c for i in range(len(hull))]);
    cr=lambda a,b:a[...,0]*b[...,1]-a[...,1]*b[...,0];rad=[]
    for x in d: e=np.roll(n_,-1,0)-n_;q=cr(np.broadcast_to(x,e.shape),e);w=np.where(np.abs(q)>1e-12,cr(n_,e)/np.where(np.abs(q)>1e-12,q,1),9);rad.append(w[w>0].min())
    rad=np.array(rad);y=c[1]+d[:,1]*rad;yn=(y-y.min())/(y.max()-y.min());x=c[0]+d[:,0]*rad;xw=np.exp(-((yn-.58)/.13)**2);x=c[0]+(x-c[0])*(1-.13*xw)
    ol=np.stack([x,y],1);s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ol,axis=0,append=ol[:1]),axis=1))][:NS];L=s_[-1]+np.linalg.norm(ol[0]-ol[-1]);tooth=(np.sin(s_/L*2*np.pi*21)>0);nn=np.roll(ol,-1,0)-np.roll(ol,1,0);nn=np.stack([nn[:,1],-nn[:,0]],1);nn/=np.linalg.norm(nn,axis=1,keepdims=True);nn*=np.sign((nn*(ol-c)).sum(1))[:,None];R=[]
    arch=sm(.50,.57,yn)*sm(.72,.66,yn) # свод
    for z,g,tt in((0,-.004,1),(.002,.0012,1),(.013,.0022,1),(.0145,.001,0),(.017,.0010,0),(h-.004,.0035,0),(h+.004,.0040,0),(h+.0062,.001,0),(h+.0062,-.012,0)):
        q=ol+nn*(g-(.0042*(~tooth) if tt else 0))[:,None] if tt else ol+nn*g;zz=np.full(NS,z)+(arch*.010 if z<.012 else 0)+sm(.12,0,yn)*.007*(1-.3*(z>.02));R.append(np.c_[q,zz])
    P,F=grid(R,close_v=True);F+=[list(range(NS))];o=mesh('s',P,F);recalc(o);k.add(co(o),polys(o),sole,['foot_l','ball_l'],edge=30);bpy.data.objects.remove(o)
    # язык и шнуровка
    fx=float(B.P[sel&(B.P[:,2]>.12)][:,0].mean());fy=float(B.P[sel&(B.P[:,2]>.18)][:,1].mean());base=spline([(fx+.004,-.075,.020),(fx+.002,-.030,.060),(fx,fy-.012,.125),(fx,fy,.24)],60);dr=spline([(0,-.42,.90),(0,-.62,.78),(0,-.95,.30),(0,-1,.06)],60);VL=.21
    def ray(u,v): i=np.clip(v/VL,0,1)*59;b=base[int(i)]*(1-i%1)+base[min(int(i)+1,59)]*(i%1);e=dr[int(i)];e=e/np.linalg.norm(e);return (b[0]+u+e[0]*.3,b[1]+e[1]*.3,b[2]+e[2]*.3),-e
    m=Map(tb_,ray,(-.05,.05),(0,VL),.006,1.6);bn=['calf_l','foot_l'];slab(.040,VL*.97,.004,role+'2',r=.012,b=.0015,y=VL*.5);
    for sg in(1,-1): slab(.013,VL*.96,.0035,role,r=.005,b=.0012,x=sg*.0235,y=VL*.49,z=.0008)
    k.on(m,bn,su=.012,sv=.012);n=7
    for i in range(n):
        v=.012+i*(VL-.03)/(n-1)
        for sg in(1,-1): lathe([(.0040,.0040),(.0058,.0036),(.0060,.0018)],'metal',v,0,8,'z',at=sg*.0235)
        if i<n-1:
            v2=.012+(i+1)*(VL-.03)/(n-1)
            for sg in(1,-1): a=np.array([-sg*.0225,v]);b=np.array([sg*.0225,v2]);e=b-a;l=np.linalg.norm(e);e/=l;p=np.array([-e[1],e[0]])*.0019;raw=raw_ext([tuple(a+p),tuple(a-p),tuple(b-p),tuple(b+p)],.0046+(.0010 if sg>0 else 0),.0076+(.0010 if sg>0 else 0));K.put(bev(raw,.0009,1),lace)
    k.on(m,bn,su=.010,sv=0)
    if strap: k.M('calf');slab(.36,.030,.004,'web',r=.004,b=.001,y=top-.115+.0);k.on(k.M('calf',smooth=1.5,grow=1),['calf_l'],su=.012)
    return tb_
def tufts(P,D,L,r,seed=0,seg=3,bend=.35,mid=1): # пряди: корни, направления, длина, радиус → сужающиеся изогнутые шипы
    rs=np.random.default_rng(seed);V=[];F=[]
    for qi,(p,d) in enumerate(zip(P,D)):
        d=d/np.linalg.norm(d);l=(L if np.isscalar(L) else L[qi])*rs.uniform(.65,1.2);u=np.cross(d,rs.normal(size=3));u/=np.linalg.norm(u);v=np.cross(d,u);g=np.array([0,0,-1.])*bend;b=len(V)
        rr=((0,1),(.5,.72)) if mid else ((0,1),)
        for t,q in rr: c=p+d*l*t+g*l*t*t;[V.append(c+(u*math.cos(a)+v*math.sin(a))*r*q) for a in np.arange(seg)/seg*2*np.pi]
        V.append(p+d*l+g*l)
        for i in range(len(rr)-1):
            for j in range(seg): F.append([b+i*seg+j,b+i*seg+(j+1)%seg,b+(i+1)*seg+(j+1)%seg,b+(i+1)*seg+j])
        e=b+(len(rr)-1)*seg
        for j in range(seg): F.append([e+j,e+(j+1)%seg,b+len(rr)*seg])
    return np.array(V),F
