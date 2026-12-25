# Голое предплечье для вида от первого лица: форма — с анатомического тела, кожа рисуется здесь же.
# blender -b --factory-startup -P tools/blender/arm.py -- <папка с body_m.npz> <папка промежуточных файлов>   (снять форму)
# python tools/blender/arm.py <папка промежуточных файлов>                                                    (рисунок кожи)
import sys,os,json;sys.path.insert(0,os.path.dirname(__file__));import numpy as np
D0,D1,NL,NA=.012,.300,145,128 # от запястья к локтю, м
if '--' in sys.argv:
    from vb import *
    from mathutils.bvhtree import BVHTree
    AG,TMP=args()[:2];reset();d=np.load(AG+'/body_m.npz',allow_pickle=True);P=np.c_[d['P'][:,0],d['P'][:,2],-d['P'][:,1]]-np.array([.7389,1.4408,-.0654]);F=d['F'];k=(P[F][:,:,0].min(1)>-.40)&(P[F][:,:,0].max(1)<.05);F=F[k];u=np.unique(F);m=-np.ones(len(P),int);m[u]=np.arange(len(u));o=mesh('arm',P[u],m[F]);subsurf(o,2);Q=co(o);T=BVHTree.FromPolygons([tuple(p) for p in Q],polys(o));R=np.zeros((NL,NA));C=np.zeros((NL,2));ds=np.linspace(D0,D1,NL)
    for i,x in enumerate(ds): q=Q[np.abs(Q[:,0]+x)<.004];C[i]=(q[:,1:].min(0)+q[:,1:].max(0))/2
    C=np.stack([np.convolve(np.pad(C[:,j],12,mode='edge'),np.hanning(25)/np.hanning(25).sum(),'valid') for j in(0,1)],1);a=np.arange(NA)/NA*2*np.pi
    for i,x in enumerate(ds):
        for j in range(NA):
            v=Vector((0,math.cos(a[j]),math.sin(a[j])));h=T.ray_cast(Vector((-x,*C[i])),v,.2);R[i,j]=h[3] if h[0] else np.nan
    print('пустых лучей',int(np.isnan(R).sum()));np.savez(TMP+'/arm.npz',R=R,C=C,d=ds);sys.exit()
from texkit import *
from binfmt import *
TMP=sys.argv[1];ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));OUT=ROOT+'/public/assets/hands/';z=np.load(TMP+'/arm.npz');R,C,ds=z['R'],z['C'],z['d'];cf=json.load(open(TMP+'/cuff.json'))
a=np.arange(NA)/NA*2*np.pi;s1=(R+np.roll(R,1,1)+np.roll(R,-1,1))/3;mean=s1.mean(1,keepdims=True);far=np.stack([np.real(np.fft.ifft(np.fft.fft(r)*(np.minimum(np.arange(NA),NA-np.arange(NA))<=2))) for r in s1]);R=far+(s1-far)*1.35 # мышцы и кости чуть отчётливее
R=R*(1.03+.07*sm(.03,.10,ds))[:,None] # крупная рука
# под манжетой кожа не выходит за перчатку
c=np.array(cf['c'])/1000;xs=np.array([r[0] for r in cf['r']])/-1000;rr=np.array([r[1] for r in cf['r']])/1000;ta=np.linspace(-np.pi,np.pi,rr.shape[1])
for i,x in enumerate(ds):
    if x>.046: break
    y=C[i,0]+np.cos(a)*R[i];w=C[i,1]+np.sin(a)*R[i];an=np.arctan2(w-c[1],y-c[0]);o=np.argsort(xs);lim=np.stack([np.interp(an,ta,rr[k]) for k in o]);t=np.clip(np.interp(x,xs[o],[0,1,2]),0,2);k=min(int(t),1);L=lim[k]*(1-(t-k))+lim[k+1]*(t-k);L=L-.0042-.004*sm(.030,.016,x);rn=np.hypot(y-c[0],w-c[1]);q=np.where(rn>L,L/rn,1);q=1-(1-q)*sm(.046,.037,x);C2=np.array([c[0]+(y-c[0])*q-C[i,0],c[1]+(w-c[1])*q-C[i,1]]);R[i]=np.hypot(*C2)
def surf(rows,cols): # плотная сетка: гладкая интерполяция, угол по кругу
    t=np.linspace(0,NL-1.0001,rows);i=t.astype(int);f=(t-i)[:,None];g=lambda A,j:A[np.clip(j,0,NL-1)];cr=lambda A:g(A,i)+.5*f*(g(A,i+1)-g(A,i-1)+f*(2*g(A,i-1)-5*g(A,i)+4*g(A,i+1)-g(A,i+2)+f*(3*(g(A,i)-g(A,i+1))+g(A,i+2)-g(A,i-1))))
    r=cr(R);cc=cr(C);d=cr(ds[:,None]);u=np.linspace(0,NA,cols,endpoint=False);j=u.astype(int);h=(u-j)[None];w=lambda k:r[:,(j+k)%NA];r=w(0)+.5*h*(w(1)-w(-1)+h*(2*w(-1)-5*w(0)+4*w(1)-w(2)+h*(3*(w(0)-w(1))+w(2)-w(-1))));b=u/NA*2*np.pi;return np.stack([np.repeat(-d,cols,1),cc[:,:1]+np.cos(b)*r,cc[:,1:]+np.sin(b)*r],2)
def nor(q): du=np.gradient(q,axis=0);dv=(np.roll(q,-1,1)-np.roll(q,1,1))/2;n=np.cross(du,dv);n/=np.linalg.norm(n,axis=2,keepdims=True);return n*np.sign((n*(q-q.mean(1,keepdims=True))).sum())
LR,LC=58,48;q=surf(LR,LC);n=nor(q);q=np.concatenate([q,q[:,:1]],1);n=np.concatenate([n,n[:,:1]],1);U=np.stack(np.meshgrid(np.arange(LC+1)/LC,1-np.arange(LR)/(LR-1)),2)
I=np.array([k for i in range(LR-1) for j in range(LC) for b in [i*(LC+1)+j] for k in((b,b+1,b+LC+1),(b+1,b+LC+2,b+LC+1))]);P=q.reshape(-1,3);N=n.reshape(-1,3);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
if (f*N[I[:,0]]).sum()<0: I=I[:,[0,2,1]]
EL=-.2726;x=P[:,0];A=sm(-.15,-.07,x);b=sm(-.25,-.16,x);e=sm(EL+.05,EL-.05,x);W=np.stack([A,(1-A)*b,(1-A)*(1-b)*(1-e),(1-A)*(1-b)*e],1)
tv=np.gradient(q,axis=1).reshape(-1,3);T=tv-N*(tv*N).sum(1,keepdims=True);T/=np.linalg.norm(T,axis=1,keepdims=True);bt=-np.gradient(q,axis=0).reshape(-1,3);T=np.c_[T,np.sign((np.cross(N,T)*bt).sum(1))]
B=Bin(bones=['lower_t2','lower_t1','lowerarm','upperarm'],g={});B.h['g']['arm']=B.geo(dict(P=P,N=N,T=T,uv=U.reshape(-1,2),I=I,W=quant_w(W)));B.save(OUT+'arm.bin')
# ---------- кожа: строки — вдоль руки, столбцы — вокруг
H_,W_=1024,2048;Qh=surf(H_,W_);P3=(Qh.reshape(-1,3)*1000).astype(F);d=-P3[:,0];an=np.tile(np.arange(W_)/W_*2*np.pi,H_).astype(F);rm=float(R.mean()*1000);mu=2*np.pi*rm/W_;mv=(D1-D0)*1000/H_;tn=an*rm # мм
top=np.cos(an) # 1 — тыльная сторона, -1 — внутренняя
g=lambda s,o=4:fbm(P3,s,o)
base=srgb('#c89a7e');big=g(46)-.5;mid=g(9,3)-.5;fine=g(1.7,3)-.5
C_=base*(1+.20*big+.16*mid+.13*fine)[:,None];red=srgb('#b8705a');C_+=(red-C_)*np.clip(.10+.55*(g(17,3)-.5)+.25*mid,0,.4)[:,None]
inn=sm(.15,-.7,top);C_+=(srgb('#d9b096')*(1+.10*mid+.08*fine)[:,None]-C_)*(.55*inn)[:,None];tan=sm(.0,.8,top)*.16;C_*=(1-tan)[:,None]*np.array([1,.965,.93],F)
hgt=np.zeros(len(P3),F)
# сетка кожи: мелкие ромбы и поры
def lines(ang,st,am,wb): q=np.cos(ang)*tn+np.sin(ang)*d+wb*(g(5,2)-.5);v=np.abs((q/st)%1-.5)*2;return -am*(1-sm(0,.35,v))
sk=lines(.95,1.15,.030,2.4)+lines(-.85,1.05,.028,2.4)+lines(.1,1.9,.018,3.);hgt+=sk*(.7+.6*g(12,2));d1,_,_=cells(np.c_[tn,d]+noise(P3,2.)[:,None],1.55);po=1-sm(.12,.34,d1);hgt-=.035*po;C_*=(1-.07*po)[:,None];C_*=(1+1.1*sk)[:,None]
# вены: мягкие валики под кожей
rng=np.random.default_rng(12);Hm=np.zeros((H_,W_),F);Vn=np.zeros((H_,W_),F);yy=np.arange(H_)*mv
def stamp(M,px,py,w,am): # точки пути, мм; ширина w
    r=int(np.ceil(w*2.6/min(mu,mv)));
    for a_,b_,k_ in zip(px,py,am): j=int(a_/mu);i=int(b_/mv);jj=np.arange(j-r,j+r+1);ii=np.arange(max(i-r,0),min(i+r+1,H_));g_=np.exp(-(((ii*mv-b_)[:,None]/w)**2+((jj*mu-a_)[None]/w)**2))*k_;M[np.ix_(ii,jj%W_)]=np.maximum(M[np.ix_(ii,jj%W_)],g_)
for a0,a1,d0,d1_,w,am,s_ in((.55,.15,18,150,1.9,1.,3),(-.25,.18,60,260,2.0,.9,5),(.15,.95,150,290,1.7,.7,8),(2.75,2.35,16,200,1.8,.85,11),(3.35,2.95,40,285,2.1,.9,14),(2.35,2.9,195,290,1.6,.6,17),(-1.2,-.7,30,190,1.5,.55,21),(1.55,1.15,70,240,1.5,.5,25)):
    t=np.linspace(0,1,260);wv=sum(np.sin(t*f_*6.28+p_)*q_ for f_,p_,q_ in zip((1.3,2.9,5.3),np.random.default_rng(s_).uniform(0,6.28,3),(.05,.028,.012)));stamp(Vn,((a0+(a1-a0)*t+wv)*rm),d0-12+(d1_-d0)*t,w,am*np.sin(np.pi*np.clip(t*1.04,0,1))**.45)
v=Vn.ravel();hgt+=.42*v;C_+=(C_*np.array([.80,.90,.97],F)-C_)*(.62*v)[:,None]
# волоски: короткие дуги к локтевому краю, гуще на тыле
HH=np.zeros((H_,W_),F)
for _ in range(1500):
    a0=rng.normal(0,.85);d0=rng.uniform(0,(D1-D0)*1000);l=rng.uniform(5,12);
    if abs(a0)>2.1 or rng.random()>sm(2,40,d0)*.8+.2: continue
    t=np.linspace(0,1,int(l/.10));dr=rng.normal(-.55,.28);cv=rng.normal(.5,.35);th=dr+cv*t;px=a0*rm+np.cumsum(np.sin(th))*l/len(t);py=d0-np.cumsum(np.cos(th))*l/len(t);k=(py>0)&(py<(D1-D0)*1000-1);al=(.62-.42*t)*rng.uniform(.5,1.)
    j=(px[k]/mu).astype(int)%W_;i=(py[k]/mv).astype(int);HH[i,j]=np.maximum(HH[i,j],al[k])
hh=HH.ravel();C_+=(srgb('#4a3223')-C_)*hh[:,None];hgt+=.03*hh
for _ in range(16): a_=rng.uniform(-3.1,3.1)*rm;b_=rng.uniform(30,280);w=rng.uniform(.5,1.1);M=np.zeros((H_,W_),F);stamp(M,[a_],[b_],w,[rng.uniform(.25,.6)]);C_+=(srgb('#6d4330')-C_)*M.ravel()[:,None] # родинки
rgh=.56+.12*(g(14,3)-.5)+.10*fine-.05*po+.05*hh;ao=1-.30*np.exp(-((d-33)/7.)**2)*(d>33)-.30*(d<=33)
h=hgt.reshape(H_,W_);gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*mu);gy=np.gradient(h,axis=0)/mv
# разница между плотной и лёгкой сеткой уходит в карту нормалей
nm=np.stack([-gx,gy,np.ones_like(gx)],2);nm/=np.linalg.norm(nm,axis=2,keepdims=True)
write(OUT+'arm_c.webp',C_.reshape(H_,W_,3),86);write(OUT+'arm_n.webp',nm*.5+.5,90);write(OUT+'arm_o.webp',np.stack([ao,rgh,0*ao],1).reshape(H_,W_,3),80,2);print('рельеф кожи, мм',h.min().round(2),h.max().round(2))
