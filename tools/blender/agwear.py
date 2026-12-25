# Одежда (с кэшем симуляций) и составные вещи агентов.
from aggear import *
TMP=''
def cached(key,f):
    p=f'{TMP}/g_{key}.npz'
    if not os.path.exists(p): X,W,F=f();np.savez(p,X=X,W=W,F=np.array([a+[-1]*(4-len(a)) for a in F]))
    d=np.load(p);return d['X'],d['W'],faces(d['F'])
YC=.02
def jacket(B,sk,key,ease=.014,arm=.018,body=.016,hem=.80,cuff=.725,slack=1.05,bend=3.,vox=.0095,gather=1):
    def f():
        e=lambda P:(lambda x,z:ease+arm*sm(.18,.30,x)*(1-sm(.60,.71,x))+body*sm(1.32,1.02,z)*(x<.25)-min(.006,ease*.4)*sm(.68,.72,x))(np.abs(P[:,0]),P[:,2])
        nk=lambda P:np.hypot(P[:,0],P[:,1]-YC-.004)
        keep=lambda P:(P[:,2]<1.56)&((nk(P)>.080)|(P[:,2]<1.45))&(P[:,2]>hem)&(np.abs(P[:,0])<cuff)&~((P[:,2]<1.0)&(np.abs(P[:,0])>.30))
        pin=lambda P:np.maximum.reduce([sm(.098,.084,nk(P))*(P[:,2]>1.44),sm(cuff-.03,cuff-.01,np.abs(P[:,0])),(1-sm(hem,hem+.03,P[:,2]))*gather])
        Q,F=pattern(B,e,keep,vox);X,W,_=simulate(B,sk,Q,F,None,pin,TMP,key,to='mid',slack=slack,bend=bend);return X,W,F
    return cached(key,f)
def pants(B,sk,key,ease=.008,leg=.026,slack=1.05,bend=3.,cuff=.19,vox=.0095,knee=0):
    def f():
        def e(P): z=P[:,2];return ease+leg*sm(1.0,.80,z)*sm(cuff,cuff+.10,z)
        keep=lambda P:(P[:,2]<1.03)&(P[:,2]>cuff)&(np.abs(P[:,0])<.32);pin=lambda P:np.maximum(sm(.985,1.01,P[:,2]),1-sm(cuff,cuff+.035,P[:,2]))
        Q,F=pattern(B,e,keep,vox,M=sk.sk['mid']);X,W,_=simulate(B,sk,Q,F,None,pin,TMP,key,to='mid',posed=True,slack=slack,bend=bend);return X,W,F
    return cached(key,f)
def scarf(B,sk,key,jk,r0=.088,drop=.0,rows=30,turns=1.30,h=.24,z=1.60): # платок: широкое кольцо ткани оседает на плечи
    def f():
        n=120;a=np.linspace(-np.pi,np.pi,n,endpoint=False);rs=np.random.default_rng(3);ph=rs.uniform(0,6.28,12);R=[]
        for t in np.linspace(0,1,rows):
            w=.006*sum(np.sin(a*k+ph[k]+t*3*(k%3-1)) for k in(5,7,9))/2;r=r0+.016*np.sin(t*math.pi*3+.6*np.sin(a))+.045*t**1.4+w;front=np.exp(-(a/.9)**2);R.append(np.c_[np.sin(a)*r,YC+.004-np.cos(a)*r*(1.02+.25*t*front),z-t*(h*.45+drop*front)+.012*np.sin(a*2+1)])
        Q,F=grid(R,close_v=True);S=Q.copy();yc=YC+.004;S[:,:2]=(S[:,:2]-[0,yc])*turns+[0,yc];S[:,2]=z-(z-S[:,2])*1.75;C=[]
        bp=np.r_[B.P,jk[0]] if jk else B.P;bf=B.polys+([[i+len(B.P) for i in f] for f in jk[1]] if jk else [])
        body=mesh('body',bp,bf);k=(bp[:,2]>1.2)&(np.abs(bp[:,0])<.34);body2=mesh('b2',bp,[f for f in bf if all(k[i] for i in f)]);bpy.data.objects.remove(body);mod(body2,'COLLISION');body2.collision.thickness_outer=.004;body2.collision.cloth_friction=20;body2.collision.damping=.6
        o=mesh(key,Q,F);o.shape_key_add(name='Basis');kb=o.shape_key_add(name='rest');kb.data.foreach_set('co',np.asarray(S,np.float32).ravel());kb.value=0;vg=o.vertex_groups.new(name='pin');vg.add(list(range(n)),.5,'REPLACE');cl=mod(o,'CLOTH');s=cl.settings;s.quality=7;s.mass=.35;s.tension_stiffness=s.compression_stiffness=12;s.shear_stiffness=5;s.bending_stiffness=1.2;s.air_damping=2;s.vertex_group_mass='pin';s.pin_stiffness=.6;s.rest_shape_key=kb;c=cl.collision_settings;c.collision_quality=4;c.distance_min=.004;c.use_self_collision=True;c.self_distance_min=.0045;c.self_friction=12
        T_=55;S_=bpy.context.scene;S_.frame_start=1;S_.frame_end=T_;cl.point_cache.frame_end=T_;[S_.frame_set(i) for i in range(1,T_+1)];m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();q=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',q);X=q.reshape(-1,3).astype(float);[bpy.data.objects.remove(x) for x in(o,body2)];print(key,'платок',X.min(0).round(2),X.max(0).round(2));return X,np.zeros((len(X),1)),F
    X,_,F=cached(key,f);return X,F
def hoodup(B,sk,key,deep=0,ease=.030,trees=None): # поднятый капюшон: складки у шеи и по затылку
    def f():
        C=np.array([0,B.P[B.P[:,2]>1.62][:,1].mean(),1.705 if B.P[:,2].max()>1.8 else 1.655])
        def e(P): d=P-C;return ease+.012*sm(0,.1,P[:,2]-C[2])+.010*sm(-.02,.08,d[:,1])+.014*sm(C[2]-.05,C[2]-.14,P[:,2])
        sel=(B.P[:,2]>1.40)&(np.abs(B.P[:,0])<.20);nk=lambda P:np.hypot(P[:,0],P[:,1]-YC)
        def face(P): d=P-C;return (np.abs(d[:,0])/.135)**4+(np.abs(d[:,2]-.02)/.145)**4
        keep=lambda P:(P[:,2]>1.470)&(nk(P)<.150)&~((face(P)<1)&(P[:,1]<C[1]-.012+.10*(P[:,2]-C[2])))
        Q,F=hug(B,sel,e,.0075,22,keep);D=Q-C;fr=sm(.02,-.075,D[:,1])*sm(-.12,-.02,D[:,2]);Q=Q+np.outer(fr,[0,-1,0])*(.016+deep*.030)*sm(-.10,.05,D[:,2])[:,None]+np.outer(fr*sm(.03,.12,D[:,2]),[0,0,-1])*deep*.010
        o=mesh('q',Q,F);b,_=border(F,len(Q));E=edges(o);w=b.astype(float);w=lap(w[:,None],E,1,2,.5,0)[:,0];bpy.data.objects.remove(o);low=sm(1.50,1.478,Q[:,2])
        body=mesh('body',B.P,B.polys);mod(body,'COLLISION');body.collision.thickness_outer=.008;body.collision.cloth_friction=8;o=mesh(key,Q,F);o.shape_key_add(name='Basis');kb=o.shape_key_add(name='rest');S=Q.copy();S[:,2]=np.where(Q[:,2]<1.62,1.62-(1.62-Q[:,2])*1.34,S[:,2]);kb.data.foreach_set('co',np.asarray(S,np.float32).ravel());kb.value=0;vg=o.vertex_groups.new(name='pin');pw=np.maximum(np.clip(w*1.4,0,1)*.9,low);[vg.add([int(i)],float(p),'REPLACE') for i,p in enumerate(pw) if p>.02];cl=mod(o,'CLOTH');s=cl.settings;s.quality=6;s.mass=.3;s.tension_stiffness=s.compression_stiffness=16;s.shear_stiffness=6;s.bending_stiffness=7;s.air_damping=2;s.vertex_group_mass='pin';s.pin_stiffness=1.2;s.rest_shape_key=kb;c=cl.collision_settings;c.collision_quality=3;c.distance_min=.004;c.use_self_collision=True;c.self_distance_min=.004
        T_=36;S_=bpy.context.scene;S_.frame_start=1;S_.frame_end=T_;cl.point_cache.frame_end=T_;[S_.frame_set(i) for i in range(1,T_+1)];m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();q=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',q);X=q.reshape(-1,3).astype(float);[bpy.data.objects.remove(x) for x in(o,body)];print(key,'капюшон',len(X),X.min(0).round(2),X.max(0).round(2));return X,np.zeros((len(X),1)),F
    X,_,F=cached(key,f);b,_=border(F,len(X));q=b&(X[:,2]<1.52);X=X.copy();X[q,2]=1.462;X=fair(X,F,20);return X,F
TR=['spine_03','spine_02','spine_01'];LO=['pelvis','spine_01'];SH=['spine_03','clavicle_l','clavicle_r']
def garment(k,X,W,F,M,role,tris,chart): # ткань: простая сетка + подробная для карты нормалей
    P=unlbs(X,W,M);P=fair(P,F,10);b,_=border(F,len(P));x=np.abs(P[:,0]);sx=np.sign(P[:,0])
    if role=='cloth': # ровные срезы: подол, манжеты
        lo=P[b&(x<.3)&(P[:,2]<1.2)][:,2];h=np.median(lo);q=b&(x<.3)&(np.abs(P[:,2]-h)<.02);P[q,2]=h;q=b&(x>.6);c=np.median(x[q]);P[q,0]=sx[q]*c
    else: # штанины заправлены в ботинки, пояс ровный
        q=b&(P[:,2]>.9);P[q,2]=np.median(P[q,2]);h=np.median(P[b&(P[:,2]<.6)][:,2]);t=sm(h+.050,h+.012,P[:,2]);q=t>0;D,N,_,C_=k.B.near(P[q]);P[q]=P[q]*(1-t[q,None])+(C_+N*.004)*t[q,None]
    ps=role=='pants';Y=lbs(P,W,M) if ps else P;P2,F2=dec(Y,F,tris/(2*len(F)));t=BVHTree.FromPolygons([tuple(p) for p in Y],F);W2=np.zeros((len(P2),W.shape[1]))
    for i,q in enumerate(P2): _,_,fi,_=t.find_nearest(q);v=F[fi];w=1/(np.linalg.norm(Y[v]-q,axis=1)+1e-4);W2[i]=(w/w.sum())@W[v]
    if ps: W2=top4(W2);P2=unlbs(P2,W2,M)
    k.add(P2,F2,role,W=W2,soft=1,hi=(P,F));k.out[-1]['chart']=chart;return P,F
CH_J=lambda c,n:np.where(np.abs(c[:,0])<.20,np.where(c[:,1]<YC,0,1),np.where(c[:,0]>0,2,4)+(c[:,1]>-.02 if False else (c[:,2]<1.44)))
CH_P=lambda c,n:np.where(c[:,0]>0,0,2)+(c[:,1]>-.005)
def softset(k,X,F,role,tris,bones,chart=None,th=.0022,hi=True,W=None): # платок, капюшон: с изнанкой
    P2,F2=dec(X,F,tris/(4*len(F)));P3,F3=thick(P2,F2,th);k.add(P3,F3,role,bones,soft=1,hi=(X,F) if hi else None,W=None if W is None else W(P3));k.out[-1]['chart']=chart
# ---------- торс
def plate(k,side='front',w=.27,h=.33,y=1.215,t=.024,ch=.07,rows=range(4),r0=1.075,role='nylon',hard=0,rw=None,grow=2):
    m=k.M(side,smooth=3.2,grow=grow);slab(w,h,t,role,r=.02,b=.010 if not hard else .004,y=y,ch=ch,seg=4 if not hard else 2);slab(w-.012,h-.012,.0016,role,r=.018,b=.0008,y=y,ch=ch-.002,z=t-.0004,seg=1) if not hard else None
    for i in rows: rw_=rw or w-.05;web(-rw_/2,rw_/2,r0+i*.0385,z=t+.0006)
    k.on(m,TR,su=.026,sv=.03);k.out[-1-len(list(rows))-(0 if hard else 1)]['cover']=1;return m
def cummer(k,y=1.115,h=.13,u0=.13,u1=.37,rows=3,role='nylon',t=.012):
    m=k.M('waist',smooth=2.4,grow=2);w=u1-u0;slab(w,h,t,role,r=.012,b=.005,x=(u0+u1)/2,y=y)
    for i in range(rows): web(u0+.03,u1-.03,y-h/2+.028+i*.0385,z=t)
    k.on(m,TR,su=.018,sv=.04);n=len(k.out);k.out[-1-rows]['cover']=1;L=k.out[-1-rows:]
    k.mirror(1+rows)
def overs(k,x=.100,w=.046,v0=.015,v1=.43,pad=1,role='nylon',buck=1,t=.008):
    n0=len(k.out)
    m=k.M('over',smooth=2.6,grow=2);slab(w,v1-v0,t,role,r=.008,b=.003,x=x,y=(v0+v1)/2)
    if pad: slab(w+.012,.16,.011,role,r=.016,b=.005,x=x,y=(v0+v1)/2-.005,z=t-.004)
    strapv(x,v0,v0+.10,.025,.0025,'web',t);strapv(x,v1-.10,v1,.025,.0025,'web',t);buckle(x,v0+.055,.030,.032,'poly',t+.002) if buck else None
    k.on(m,SH,su=.02,sv=.018,mirror=True)
    for d in k.out[n0:]: d['dr']=1
def belt(k,y=.985,h=.046,role='web',buck='poly',t=.006,rows=1,grow=2):
    m=k.M('waist',smooth=2.4,grow=grow);L=math.pi*k.r0;slab(2*L*1.004,h,t,role,r=.003,b=.0016,y=y,seg=1);web(-L,L,y,.025,t,'web') if rows else None;k.on(m,LO,su=.014,sv=0)
    ext([(-.030,-.021,.006),(.030,-.021,.006),(.030,.021,.006),(-.030,.021,.006)],.009,buck,z=.005,bv=.003);box(-.017,.017,-.012,.012,.011,'metal',z=.0055,bv=.002);k.stick(m,0,y,LO,h=t+.001);return m
def holster(k,right=True,role='poly',v=.265): # набедренная кобура с пистолетом
    m=k.M('thigh',smooth=3,grow=1);n=len(k.out);slab(.105,.150,.007,role,r=.02,b=.003,y=0);k.stick(m,.0,v,['thigh_l','pelvis'])
    ext([(-.026,-.095,.008),(.020,-.095,.008),(.028,.050,.006),(.030,.075,.008),(-.034,.075,.008),(-.034,.030,.010)],.036,role,z=.024,bv=.005,seg=3);ext([(-.030,.072,.003),(.022,.072,.003),(.024,.088,.004),(-.030,.088,.004)],.027,'metal',z=.024,bv=.0025);ext([(-.028,.070,.004),(-.052,.112,.010),(-.090,.092,.008),(-.066,.056,.012)],.027,'poly2',z=.024,bv=.006,seg=3)
    for s_ in(-1,1): screw(s_*.018,.052,.042,1,.0038)
    box(-.034,.030,-.045,-.040,.0375,role,z=.024,bv=.001);k.stick(m,.0,v,['thigh_l','pelvis'],h=.006,tilt=0)
    for y in(v-.055,v+.040): slab(.462,.028,.0032,'web',r=.002,b=.001,y=y,seg=1);k.on(m,['thigh_l','pelvis'],su=.016)
    strapv(.0,v+.06,.40,.045,.004,'web');k.on(m,['thigh_l','pelvis'],sv=.02)
    if right: flip(k,n)
def flip(k,n): # детали с n-й — на правую сторону
    c=len(k.out)-n;k.mirror(c);del k.out[n:n+c]
def kneemap(k):
    if 'knee' not in k.T:
        x=.089;R=.062;k.T['knee']=Map(k.trees(lambda P:lambda f:all(P[i][0]>.004 for i in f)),lambda u,v:((x+math.sin(u/R)*.3,.0-math.cos(u/R)*.3,v),(-math.sin(u/R),math.cos(u/R),0)),(-math.pi*R,math.pi*R),(.34,.72),.01,2.4,1)
    return k.T['knee']
KN=['calf_l','thigh_l']
def kneepads(k,heavy=0,role='shell',one=0):
    m=kneemap(k);n=len(k.out);slab(.128,.185,.012,'nylon',r=.045,b=.006,y=.535);k.on(m,KN,su=.016,sv=.016);slab(.104,.135,.010,role,r=.042,b=.005,y=.540,z=.010,seg=3)
    for y in(.575,.540,.505): box(-.034,.034,y-.004,y+.004,.004,role,z=.0205,bv=.0014)
    if heavy: slab(.100,.120,.010,role,r=.022,b=.004,y=.420,z=.006,seg=2);slab(.112,.135,.008,'nylon',r=.03,b=.004,y=.420)
    k.on(m,{'calf_l':.62,'thigh_l':.38},su=.016,sv=.016)
    for y in(.60,.475): slab(.386,.022,.003,'web',r=.002,b=.001,y=y,seg=1);k.on(m,KN,su=.014)
    if not one: k.mirror(len(k.out)-n)
def armmap(k): return k.M('arm',smooth=2.6,grow=1)
def shoulder(k,role='shell',n=3,w=.150,soft='nylon',y0=.262): # наплечник: ламели внахлёст
    m=armmap(k);q=len(k.out);bn={'upperarm_l':.8,'clavicle_l':.2}
    slab(w*.92,.115,.007,soft,r=.02,b=.003,y=y0-.07);k.on(m,bn,su=.016,sv=.02)
    for i in range(n): ww=w*(1-.07*i);slab(ww,.062,.007,role,r=.016,b=.0032,y=y0-.012-i*.044,z=.006+.0045*(n-i),seg=2);[screw(sg*(ww/2-.016),y0-.012-i*.044,.013+.0045*(n-i),1,.0042) for sg in(1,-1)];k.on(m,bn,su=.014,sv=.02)
    slab(.30,.024,.003,'web',r=.002,b=.001,y=y0-.11,seg=1);k.on(m,['upperarm_l'],su=.014);k.mirror(len(k.out)-q)
def armband(k,y=.100,h=.046,team=None): # повязка стороны: у атаки сплошная, у защиты две полосы
    m=armmap(k);q=len(k.out);L=2*math.pi*.05
    k.team=0;slab(L*1.004,h,.0030,'accent',r=.002,b=.0012,y=y,seg=1);k.on(m,['upperarm_l'],su=.022);ext([(a*.018,y+b*.018) for a,b in((.15,1),(.55,1),(.28,.25),(.62,.25),(-.25,-1),(.02,-.12),(-.32,-.12))],.0012,'mark',z=.0036,bv=0);k.on(m,['upperarm_l'],su=.012)
    k.team=1;[(slab(L*1.004,h*.34,.0030,'accent',r=.002,b=.0012,y=y+d,seg=1)) for d in(-h*.32,h*.32)];k.on(m,['upperarm_l'],su=.022);slab(.036,.036,.0034,'accent',r=.018,b=.0012,y=y,seg=2);slab(.020,.020,.0012,'mark',r=.010,b=.0004,y=y,z=.0034,seg=1);k.on(m,['upperarm_l'],su=.012);k.team=None;k.mirror(len(k.out)-q)
def sleeve_pocket(k,role='cloth',y=.186):
    m=armmap(k);slab(.095,.105,.004,role,r=.008,b=.0018,y=y);slab(.099,.040,.0035,role,r=.008,b=.0014,y=y+.040,z=.0035,seg=1);slab(.050,.042,.0018,'velcro',r=.004,b=.0006,y=y-.018,z=.0038,seg=1);k.on(m,['upperarm_l'],su=.020,sv=.026,mirror=True)
def cargo(k,role='pants',v=.13,h=.165,w=.135,t=.012):
    m=k.M('thigh',smooth=2.4,grow=1);slab(w,h,t,role,r=.012,b=.005,y=v,seg=3);slab(w+.006,h*.36,.004,role,r=.010,b=.0016,y=v+h*.34,z=t-.0004);strapv(0,v-h*.44,v+h*.18,.012,.002,role,t-.0002)
    for s_ in(-1,1): K.put(K.screw(s_*w*.30,v+h*.24,t+.0034,1,.0052,h=.0012) and G.out.pop()[0],'poly')
    k.on(m,['thigh_l','pelvis'],su=.020,sv=.026,mirror=True)
def collar(k,h=.055,z=1.535,role='cloth',gap=.03,t=.006,flare=.006,smooth=2,bones=('neck_01','spine_03')): # воротник-стойка
    m=k.M('neck',smooth=smooth,grow=1,lift=.007);L=math.pi*.075;n=60;a=np.linspace(-L+.0001,L-.0001,n);
    u=np.linspace(gap,2*L-gap,n);u=np.where(u>L,u-2*L,u);R=[]
    tr=k.trees(lambda P:lambda f:max(P[i][2] for i in f)<1.56);az=u/.075;z1=z-h/2-.034;c0=np.array([0,YC+.004,z1]);r=np.zeros(n)
    for i,a_ in enumerate(az): d_=Vector((math.sin(a_),-math.cos(a_),0));hs=[q[3] for t_ in tr for q in[t_.ray_cast(Vector(c0),d_,.17)] if q[0] is not None];r[i]=min(max(hs) if hs else .10,.116)
    r=np.convolve(np.pad(r,4,mode='edge'),np.ones(9)/9,'valid')+.005;low=c0+np.c_[np.sin(az)*r,-np.cos(az)*r,0*az];R.append(low) # нижний край лежит на груди и спине
    for zz,g in((z-h/2-.012,.009),(z-h/2,.004),(z,flare*.5),(z+h/2-.004,flare),(z+h/2,flare+.001)): R.append(m.at(np.c_[u,np.full(n,zz),np.full(n,g)]))
    Q,F=grid(R);c=Q[F[0]].mean(0);nn=np.cross(Q[F[0][1]]-Q[F[0][0]],Q[F[0][2]]-Q[F[0][0]]);F=F if nn@(c-np.array([0,YC,c[2]]))>0 else [f[::-1] for f in F];P2,F2=thick(Q,F,t);k.add(P2,F2,role,list(bones),edge=50);k.out[-1]['collar']=1
def zipper(k,z0,z1,role='poly',m=None): # молния спереди
    m=m or k.M('front',smooth=1.8,grow=2);box(-.009,.009,z0,z1,.002,'cloth',z=.001,bv=.0006,seg=1);box(-.0028,.0028,z0,z1,.0032,role,z=.0022,bv=.0009,seg=1);k.on(m,TR+['pelvis'],sv=.015)
def cuffs(k,role='cloth',h=.036,v=.026):
    m=k.M('fore',smooth=1.6,grow=1);slab(2*math.pi*.05*1.004,h,.0042,role,r=.002,b=.0016,y=v,seg=1);slab(.050,h*.62,.0022,'velcro',r=.005,b=.0008,x=.02,y=v,z=.0040,seg=1);k.on(m,['lowerarm_l','hand_l'],su=.016,mirror=True)
def rigid(k): # жилет с подсумками, пояс и набедренное снаряжение — жёсткие узлы: каждый движется целиком
    n=k.ni;v=lambda **a:np.array([a.get(x,0) for x in k.B.names],float);vest=v(spine_02=.5,spine_03=.5);belt_=v(pelvis=.85,spine_01=.15);S=lambda *a:{n[x] for x in a}
    for d in k.out:
        if d['soft'] or d['role'] in('hair','fur','skin','eye'): continue
        W=d['W'];u=set(np.nonzero(W.max(0)>1e-4)[0]);m=len(W);z=d['P'][:,2]
        if u<=S('spine_01','spine_02','spine_03'): d['W']=np.tile(vest,(m,1))
        elif u<=S('pelvis','spine_01'): d['W']=np.tile(belt_,(m,1))
        elif u<=S('spine_03','clavicle_l','clavicle_r','spine_02','spine_01') and d.get('dr'): t=sm(1.30,1.43,z)[:,None];q=W.copy();c=[n['clavicle_l'],n['clavicle_r']];q[:,n['spine_03']]+=q[:,c].sum(1)*.45;q[:,c]*=.55;d['W']=vest*(1-t)+q/q.sum(1,keepdims=True)*t
        elif u<=S('thigh_l','pelvis'): d['W']=np.tile(v(thigh_l=.93,pelvis=.07),(m,1))
        elif u<=S('thigh_r','pelvis'): d['W']=np.tile(v(thigh_r=.93,pelvis=.07),(m,1))
def edges_of(F): e=np.array([(f[i],f[(i+1)%len(f)]) for f in F for i in range(len(f))]);e.sort(1);return np.unique(e,axis=0)
def settle(k): # ткань под снаряжением движется вместе с ним, чуть прижата и не рисуется там, где её не видно
    from mathutils.kdtree import KDTree
    g=[d for d in k.out if not d['soft'] and d['role'] not in('hair','fur','skin','eye')];P=np.concatenate([d['P'] for d in g]);W=np.concatenate([d['W'] for d in g]);kd=KDTree(len(P));[kd.insert(p,i) for i,p in enumerate(P)];kd.balance();n=0;Fg=[];
    for d in g: Fg+=[[i+n for i in f] for f in d['F']];n+=len(d['P'])
    t=BVHTree.FromPolygons([tuple(p) for p in P],Fg);cv=[d for d in g if d.get('cover')];tc=[BVHTree.FromPolygons([tuple(p) for p in d['P']],d['F']) for d in cv]
    def side(W): return W[:,ll].sum(1)-W[:,rr].sum(1)
    ll=[k.ni[x] for x in('thigh_l','calf_l','foot_l')];rr=[k.ni[x] for x in('thigh_r','calf_r','foot_r')];gs=side(W)
    al=[k.ni[x] for x in('upperarm_l','lowerarm_l','hand_l')];ar=[k.ni[x] for x in('upperarm_r','lowerarm_r','hand_r')]
    def group(W): return np.argmax(np.stack([1.02-W[:,al+ar+ll+rr].sum(1),W[:,al].sum(1),W[:,ar].sum(1),W[:,ll].sum(1),W[:,rr].sum(1)],1),1) # 0 туловище, руки, ноги
    def axis(P,gr): # ближайшая точка оси
        A=np.zeros_like(P);t=gr==0;A[t]=np.c_[0*P[t,0],np.full(t.sum(),.022),np.clip(P[t,2],.60,1.31)]
        for i,s_ in((1,1),(2,-1)): t=gr==i;A[t]=np.c_[s_*np.clip(np.abs(P[t,0]),.225,.735),np.full(t.sum(),.066),np.full(t.sum(),1.441)]
        for i,s_ in((3,1),(4,-1)): t=gr==i;z=np.clip(P[t,2],.10,.90);A[t]=np.c_[np.full(t.sum(),s_*.089),np.interp(z,[.10,.53,.93],[.036,.001,-.001]),z]
        return A
    GT=[]
    for i in range(5):
        L=[d for d in g if (group(d['W'][:].mean(0,keepdims=True))[0]==i)];V=[];FF=[];c=0
        for d in L: V+=[tuple(p) for p in d['P']];FF+=[[j+c for j in f] for f in d['F']];c+=len(d['P'])
        GT.append(BVHTree.FromPolygons(V,FF) if V else None)
    def radial(Q,F,gr,trees,gap): # ткань не выходит за внутреннюю сторону вещей
        A=axis(Q,gr);D=Q-A;r=np.linalg.norm(D,axis=1);D/=r[:,None]+1e-9;dl=np.zeros(len(Q))
        for i in range(len(Q)):
            t_=trees[gr[i]]
            if t_ is None: continue
            h=t_.ray_cast(Vector(A[i]+D[i]*.02),Vector(D[i]),r[i]+gap-.02)
            if h[0] is not None: v=h[3]+.02-gap-r[i];dl[i]=v if v>-.060 else 0
        E=edges_of(F);n=len(Q);c=np.maximum(np.bincount(E.ravel(),minlength=n),1)
        for _ in range(5): dl=np.minimum(dl,.72*(np.bincount(E[:,0],dl[E[:,1]],n)+np.bincount(E[:,1],dl[E[:,0]],n))/c)
        return Q+D*dl[:,None]
    def press(Q,F):
        o=mesh('q',Q,F);N=vnor(o);bpy.data.objects.remove(o);R=Q.copy()
        for i,q in enumerate(Q):
            h=t.ray_cast(Vector(q-N[i]*.004),Vector(N[i]),.022)
            if h[0] is not None: R[i]=q-N[i]*(.0045 if h[3]<.012 else .002);continue
            h=t.ray_cast(Vector(q),Vector(-N[i]),.024) # ткань вылезла поверх вещи
            if h[0] is not None and np.array(h[1])@N[i]>.35: R[i]=np.array(h[0])-N[i]*.007
        return R,N
    gx=lambda Q,g_:np.where((np.abs(Q[:,0])>.172)&(Q[:,2]>1.30),np.where(Q[:,0]>0,1,2),g_);JK=None
    for d in k.out:
        if d['soft'] and d['role'] in('cloth','pants') and d['hi'] is not None:
            ds=side(d['W'])
            for i,q in enumerate(d['P']):
                L=[x for x in kd.find_n(q,12) if gs[x[1]]*ds[i]>=0][:4];b=float(sm(.034,.010,L[0][2])) if L else 0
                if b>0: w=np.array([1/(x[2]+.002) for x in L]);w/=w.sum();d['W'][i]=d['W'][i]*(1-b)+b*(w@W[[x[1] for x in L]])
            d['W']=lap(d['W'],edges_of(d['F']),np.ones(len(d['W'])),2,.5,0);H,HF=d['hi'];nn_=KDTree(len(d['P']));[nn_.insert(p,i) for i,p in enumerate(d['P'])];nn_.balance();gl=group(d['W']);gh=np.array([gl[nn_.find(q)[1]] for q in H])
            if d['role']=='pants': # пах: ровные веса и сетка, иначе ткань рвётся при разведении ног
                cr=lambda P:sm(.075,.040,np.abs(P[:,0]))*sm(.60,.74,P[:,2])*sm(.965,.93,P[:,2]);e_=edges_of(d['F']);d['W']=lap(d['W'],e_,cr(d['P']),14,.5,0);d['P']=lap(d['P'],e_,cr(d['P']),10,.5,0);H=lap(H,edges_of(HF),cr(H),26,.5,0);lg=lambda P,g_:np.where(P[:,2]<.90,np.where(P[:,0]>0,3,4),g_);gl=lg(d['P'],gl);gh=lg(H,gh)
            if d['role']=='cloth': gl=np.where((d['P'][:,2]<1.05)&(np.abs(d['P'][:,0])<.26),0,gl);gh=np.where((H[:,2]<1.05)&(np.abs(H[:,0])<.26),0,gh)
            if d['role']=='cloth' and any(q.get('collar') for q in k.out): # горловина куртки уходит под воротник
                nk=lambda P:P-np.c_[0*P[:,0],-np.ones(len(P)),0*P[:,0]]*(.014*sm(1.438,1.452,P[:,2])*sm(.075,.050,np.abs(P[:,0]))*(P[:,1]<YC))[:,None]*1.;d['P']=nk(d['P']);H=nk(H)
            if d['role']=='cloth': gl=gx(d['P'],gl);gh=gx(H,gh)
            Pn=radial(d['P'],d['F'],gl,GT,.0040);H=radial(H,HF,gh,GT,.0030)
            if d['role']=='pants' and JK is not None: t_=[JK]*5;up=lambda Q,gr:np.where(Q[:,2]>.90,0,gr);Pn=radial(Pn,d['F'],up(Pn,gl),t_,.011);H=radial(H,HF,up(H,gh),t_,.011)
            d['P']=Pn;d['hi']=(H,HF);o_=mesh('q',Pn,d['F']);N=vnor(o_);bpy.data.objects.remove(o_)
            if d['role']=='cloth': JK=BVHTree.FromPolygons([tuple(p) for p in Pn],d['F'])
            hid=np.zeros(len(d['P']),bool)
            for i,q in enumerate(d['P']): hid[i]=any(x.ray_cast(Vector(q),Vector(N[i]),.026)[0] is not None for x in tc)
            a=len(d['F']);E=edges(mesh('tt',d['P'],d['F']));bpy.data.objects.remove(bpy.data.objects['tt']);nb=hid.copy()
            for _ in range(3): z=nb.copy();z[E[:,0]]&=nb[E[:,1]];z[E[:,1]]&=nb[E[:,0]];nb=z
            d['F']=[f for f in d['F'] if not all(nb[i] for i in f)];print('скрыто',d['role'],a-len(d['F']),'из',a)
def snug(k,M,gap=.002): # лямки прилегают к ткани не в исходной позе, а в стойке
    from mathutils.kdtree import KDTree
    cl=[d for d in k.out if d['soft'] and d['role'] in('cloth','pants') and d['hi'] is not None];V=[];FF=[];c=0
    for d in cl: V.append(lbs(d['P'],top4(d['W']),M));FF+=[[i+c for i in f] for f in d['F']];c+=len(d['P'])
    V=np.concatenate(V);t=BVHTree.FromPolygons([tuple(p) for p in V],FF)
    for sg in(1,-1):
        for key in{d.get('dr') for d in k.out if d.get('dr')}:
            L=[d for d in k.out if d.get('dr')==key and (d['P'][:,0].mean()*sg>0 or key==2 and sg>0)]
            if not L: continue
            Y=np.concatenate([lbs(d['P'],top4(d['W']),M) for d in L]);s=np.zeros(len(Y));N=np.zeros_like(Y)
            for i,q in enumerate(Y): a,n,_,l=t.find_nearest(Vector(q));N[i]=n;s[i]=(q-np.array(a))@N[i]
            kd=KDTree(len(Y));[kd.insert(p,i) for i,p in enumerate(Y)];kd.balance();g=np.array([min(s[j] for _,j,_ in kd.find_range(p,.022)) for p in Y])-gap;g=np.clip(g,-.018,.045)
            for _ in range(3): g=np.array([np.mean([g[j] for _,j,_ in kd.find_range(p,.026)]) for p in Y]);N=np.array([np.mean([N[j] for _,j,_ in kd.find_range(p,.026)],0) for p in Y])
            Y=Y-N/np.linalg.norm(N,axis=1,keepdims=True)*g[:,None];c=0
            for d in L: n=len(d['P']);d['P']=unlbs(Y[c:c+n],top4(d['W']),M);c+=n
def crop(k,role,test): # убрать закрытую ткань
    for d in k.out:
        if d['role']==role and d['soft']: q=test(d['P']);d['F']=[f for f in d['F'] if not all(q[i] for i in f)]
