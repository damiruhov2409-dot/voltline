# Рукава: лёгкая сетка и карты из расчёта ткани (sleeves.py), манжеты, швы, наручи.
# python tools/blender/sleeve_tex.py <папка> geo | loose | tight
import sys,json,os;sys.path.insert(0,os.path.dirname(__file__))
from texkit import *
from binfmt import *
TMP,WHAT=sys.argv[1:3];ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));OUT=ROOT+'/public/assets/hands/';BN=['lower_t2','lower_t1','lowerarm','upperarm'];EL=-.2726;VS=.84 # доля высоты карты под сам рукав
def load(k):
    q=np.load(TMP+f'/sleeve_{k}.npy').astype(float)[5:-4]
    for _ in range(3): # убрать дрожание расчёта, складки остаются
        m=(np.roll(q,1,1)+np.roll(q,-1,1))/2;q=q*.5+m*.5;p=np.pad(q,((1,1),(0,0),(0,0)),mode='edge');q=q*.5+(p[:-2]+p[2:])*.25
    return q
def up(q,rows,cols): # плотная сетка кубическим сглаживанием; столбцы по кругу
    def cub(a,t,wrap):
        n=a.shape[0];i=np.floor(t).astype(int);f=(t-i)[:,None,None];g=lambda j:a[(j%n) if wrap else np.clip(j,0,n-1)];p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2);return p1+.5*f*(p2-p0+f*(2*p0-5*p1+4*p2-p3+f*(3*(p1-p2)+p3-p0)))
    q=cub(q,np.linspace(0,len(q)-1.0001,rows),False);q=np.moveaxis(cub(np.moveaxis(q,0,1),np.linspace(0,q.shape[1],cols,endpoint=False),True),0,1);return q
def gnor(q): du=np.gradient(q,axis=0);dv=(np.roll(q,-1,1)-np.roll(q,1,1))/2;n=np.cross(du,dv);n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-12);c=q.mean(1,keepdims=True);return n*np.sign(((q-c)*n).sum(2,keepdims=True).mean()),du,dv
def wts(x): a=sm(-.15,-.07,x);b=sm(-.25,-.16,x);e=sm(EL+.05,EL-.05,x);t1=(1-a)*b;lo=(1-a)*(1-b)*(1-e);return np.stack([a,t1,lo,(1-a)*(1-b)*e],1) # скрутка расходится по предплечью
def tri(r,c,wrap,flip=False):
    f=[]
    for i in range(r-1):
        for j in range(c-1): a=i*c+j;f+=[(a,a+1,a+c),(a+1,a+c+1,a+c)]
    f=np.array(f);return f[:,[0,2,1]] if flip else f
def orient(P,N,I): # обход граней по нормалям
    k=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);return I if (k*N[I[:,0]]).sum()>0 else I[:,[0,2,1]]
LR,LC=92,44
# голая рука из arm.bin: рукав обязан проходить снаружи неё по всему кругу
def bare():
    b=open(OUT+'arm.bin','rb').read();k=int.from_bytes(b[:4],'little');h=json.loads(b[4:4+k]);o,_,n=h['g']['arm']['p'];p=(np.frombuffer(b,'<i2',n,4+k+o).reshape(-1,3)*h['g']['arm']['q']).reshape(-1,49,3)[:,:48]
    ds=-p[...,0].mean(1);c=(p[...,1:].min(1)+p[...,1:].max(1))/2;v=p[...,1:]-c[:,None];ta=np.linspace(-np.pi,np.pi,73);R=[]
    for w in v: a=np.arctan2(w[:,1],w[:,0]);r=np.hypot(*w.T);i=np.argsort(a);R.append(np.interp(ta,np.r_[a[i]-2*np.pi,a[i],a[i]+2*np.pi],np.r_[r[i],r[i],r[i]]))
    R=np.array(R);at=lambda d:np.stack([np.interp(d,ds,c[:,j]) for j in(0,1)],-1)
    def rad(d,a): i=np.clip(np.interp(d,ds,np.arange(len(ds))),0,len(ds)-1.001);k=i.astype(int);f=i-k;u=(a+np.pi)/(2*np.pi)*72;m=np.clip(u.astype(int),0,71);t=u-m;g=lambda y:R[y,m]*(1-t)+R[y,m+1]*t;return g(k)*(1-f)+g(k+1)*f
    return at,rad
def around(q,gap,sag=.004): # ряды ткани садятся по оси руки, складки остаются, но ткань нигде не ближе gap к коже
    at,rad=bare();d=-q[...,0];mid=(q[:,:-1,1:].min(1)+q[:,:-1,1:].max(1))/2;sh=at(d.mean(1))-mid;sh[:,0]-=sag;ker=np.hanning(9)/np.hanning(9).sum();sh=np.stack([np.convolve(np.pad(sh[:,j],4,mode='edge'),ker,'valid') for j in(0,1)],1);q[...,1:]+=sh[:,None]
    c=at(d);v=q[...,1:]-c;r=np.linalg.norm(v,axis=2);need=rad(d,np.arctan2(v[...,1],v[...,0]))+gap;w=.003;e=need-r;q[...,1:]=c+v*((r+w*np.logaddexp(0,e/w))/r)[...,None];return q
def low(k): q=up(load(k),LR,LC);q=np.concatenate([q,q[:,:1]],1);n,_,_=gnor(q[:,:-1]);n=np.concatenate([n,n[:,:1]],1);return q,n
def tuck(q,u,c,L,x0,w): # конец рукава заправлен под манжету: ткань не выходит поверх ленты
    a0=np.unwrap(np.arctan2(u[:-1,2],u[:-1,1]));o=np.argsort(a0%(2*np.pi));xa=(a0%(2*np.pi))[o];La=L[:-1][o];xa=np.r_[xa-2*np.pi,xa,xa+2*np.pi];La=np.r_[La,La,La]
    d=q[...,1:]-c[1:];r=np.linalg.norm(d,axis=2);lim=np.interp(np.arctan2(d[...,1],d[...,0])%(2*np.pi),xa,La)-.0014;x=q[...,0];k=sm(x0-w-.012,x0-w+.002,x);t=np.minimum(r,lim*k+(r+1)*(1-k)) if False else r*(1-k)+np.minimum(r,lim)*k;q[...,1:]=c[1:]+d*(t/np.maximum(r,1e-6))[...,None]
def cuff(k,q,roll=0): # лента манжеты вокруг конца рукава, край подвёрнут внутрь; roll — закатанный рукав
    r0=(q[:4] if roll else q[3:9]).mean(0);c=r0[:-1].mean(0);d=r0-c;d[:,0]=0;L=np.linalg.norm(d,axis=1);L=(np.roll(L[:-1],1)+L[:-1]+np.roll(L[:-1],-1))/3;L=np.r_[L,L[:1]]
    u=d/np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9);w=.034 if k=='loose' else .042;t=.0032 if k=='loose' else .0022;x0=-.0215;mean=L[:-1].mean();L=mean+(L-mean)*.35+.0012
    prof=[(-.004,-.0065),(.0,-.004),(-.0006,-.0012),(.0004,t*.55),(.0016,t*.92),(.004,t),(w*.3,t*1.02),(w*.55,t*1.02),(w*.8,t),(w-.0035,t*.98),(w-.0012,t*.8),(w,t*.35),(w+.0006,-.0025)]
    if roll:
        w=.044;x0=-.2145;L=L+.0015;at,rad=bare()
        for d in(.2145,.236,.2585)*3: p=c[1:]+u[:,1:]*L[:,None]-at(d);r=np.linalg.norm(p,axis=1);L=L+np.maximum(0,rad(np.full(len(r),d),np.arctan2(p[:,1],p[:,0]))+.0045-r)*1.05
        L=np.maximum(L,(np.roll(L[:-1],2)+np.roll(L[:-1],1)+L[:-1]+np.roll(L[:-1],-1)+np.roll(L[:-1],-2))[np.r_[np.arange(len(L)-1),0]]/5)
        T=.0066;prof=[(.006,-.0120),(.001,-.0085),(-.0012,-.0040),(-.0006,T*.35),(.0014,T*.85),(.0045,T),(w*.35,T*1.06),(w*.7,T*1.02),(w-.005,T*1.08),(w-.0015,T*.9),(w,T*.45),(w-.0004,-.0005),(w-.004,-.004)]
    else: tuck(q,u,c,L,x0,w)
    P=np.stack([np.c_[np.full(len(u),x0-a),c[1]+u[:,1]*(L+b),c[2]+u[:,2]*(L+b)] for a,b in prof]);n,_,_=gnor(P[:,:-1]);n=np.concatenate([n,n[:,:1]],1);R,C=P.shape[:2];U=np.stack(np.meshgrid(np.arange(C)/(C-1)*.96+.02,VS+.02+np.array([a/w for a,_ in prof]).clip(0,1)*(.96-VS)),2);return P.reshape(-1,3),n.reshape(-1,3),U.reshape(-1,2),R,C
if WHAT=='geo':
    B=Bin(bones=BN,g={})
    for k in('loose','tight'):
        q,n=low(k);R,C=q.shape[:2];U=np.stack(np.meshgrid(np.arange(C)/(C-1)*(VS-.004)+.002,np.arange(R)/(R-1)),2)[...,::-1];Pc,Nc,Uc,Rc,Cc=cuff(k,q);n,_,_=gnor(q[:,:-1]);n=np.concatenate([n,n[:,:1]],1);P=q.reshape(-1,3);N=n.reshape(-1,3);U=U.reshape(-1,2);I=tri(R,C,1);I2=tri(Rc,Cc,1)+len(P);P=np.r_[P,Pc];N=np.r_[N,Nc];U=np.r_[U,Uc];I=np.r_[orient(P,N,I),orient(P,N,I2)];W=wts(P[:,0])
        B.h['g'][k]=B.geo(dict(P=P,N=N,uv=U,I=I,W=quant_w(W)));print(k,'граней',len(I))
    # рукав, закатанный почти до локтя: предплечье открыто
    q,_=low('loose');q=q[q[...,0].mean(1)<-.226];cx=q.mean(1,keepdims=True);q[...,1:]=cx[...,1:]+(q[...,1:]-cx[...,1:])*1.09;q=around(q,.0065);Pc,Nc,Uc,Rc,Cc=cuff('loose',q,1);n,_,_=gnor(q[:,:-1]);n=np.concatenate([n,n[:,:1]],1);R,C=q.shape[:2];U=np.stack(np.meshgrid(np.arange(C)/(C-1)*(VS-.004)+.002,(np.arange(R)+LR-R)/(LR-1)),2)[...,::-1]
    P=q.reshape(-1,3);N=n.reshape(-1,3);I=tri(R,C,1);I2=tri(Rc,Cc,1)+len(P);P=np.r_[P,Pc];N=np.r_[N,Nc];U=np.r_[U.reshape(-1,2),Uc];I=np.r_[orient(P,N,I),orient(P,N,I2)];B.h['g']['rolled']=B.geo(dict(P=P,N=N,uv=U,I=I,W=quant_w(wts(P[:,0]))));print('закатанный',len(I))
    # наруч: щиток поверх рукава, с рёбрами и ремнями
    q=up(load('tight'),92,44);sec=q[14:44].mean(1);
    def plate(d0,d1,a0,a1,off,t,ridge): # d — от запястья, a — угол от верха
        nd,na=26,34;P=[];ed=lambda s,e,w:np.minimum(s,1-s)*e/w
        for i in range(nd):
            s=i/(nd-1);d=d0+(d1-d0)*s;row=np.clip((d-.02)/.525*91,0,90.9);ring=q[int(row)];c=ring.mean(0);
            for j in range(na): v=j/(na-1);a=a0+(a1-a0)*v;a=a*(1-.10*np.cos(s*np.pi)**2*np.sign(1));r=np.median(np.linalg.norm(ring[:,1:]-c[1:],axis=1));m=min(ed(s,d1-d0,.004),ed(v,(a1-a0)*r,.004),1);h=off+t*np.sin(min(m,1)*np.pi/2)**.6+ridge(s,v);P.append((-d,c[1]+np.cos(a)*(r+h),c[2]+np.sin(a)*(r+h)))
        P=np.array(P).reshape(nd,na,3);n,_,_=gnor(P);# внешняя кромка уходит вниз
        c=P.mean((0,1));inn=P.copy();yz=q[14:40].mean((0,1))[1:];v=P[...,1:]-yz;inn[...,1:]=yz+v*(1-(off+t)*1.0/np.linalg.norm(v,axis=2,keepdims=True));A=P.reshape(-1,3);I=tri(nd,na,0);edge=[i*na for i in range(nd)]+[(nd-1)*na+j for j in range(1,na)]+[i*na+na-1 for i in range(nd-2,-1,-1)]+[j for j in range(na-2,0,-1)];e2=np.array(edge);Q=np.r_[A,A[e2],inn.reshape(-1,3)[e2]];m=len(e2);o=len(A);S=np.array([[(o+i,o+(i+1)%m,o+m+i),(o+(i+1)%m,o+m+(i+1)%m,o+m+i)] for i in range(m)]).reshape(-1,3)
        nn=np.zeros_like(Q);f=np.r_[I,S];k=np.cross(Q[f[:,1]]-Q[f[:,0]],Q[f[:,2]]-Q[f[:,0]]);yzc=np.r_[0,yz]
        if (k[:len(I)]*(A[I[:,0]]-yzc)*np.array([0,1,1])).sum()<0: I=I[:,[0,2,1]]
        cen=Q[:o].mean(0);ks=np.cross(Q[S[:,1]]-Q[S[:,0]],Q[S[:,2]]-Q[S[:,0]]);S=np.where(((Q[S].mean(1)-cen)*ks).sum(1,keepdims=True)<0,S[:,[0,2,1]],S);f=np.r_[I,S];k=np.cross(Q[f[:,1]]-Q[f[:,0]],Q[f[:,2]]-Q[f[:,0]])
        for z in range(3): np.add.at(nn,f[:,z],k)
        return Q,nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12),f
    rg=lambda s,v:.0022*np.exp(-((v-.5)/.05)**2)*sm(.08,.2,s)*sm(.95,.85,s)+.0011*sm(.30,.34,abs(v-.5))*sm(.10,.14,s)*sm(.92,.88,s)
    Q,N,f=plate(.066,.196,-1.02,1.02,.0055,.0045,rg);ao=np.ones(len(Q));B.h['g']['bracer']=B.geo(dict(P=Q,N=N,uv=np.c_[(-Q[:,0])/.6,(Q[:,2]+.1)/.6],a=ao,I=f,W=quant_w(np.c_[np.zeros(len(Q)),np.ones(len(Q)),np.zeros((len(Q),2))])))
    def belt(d,w): # ремень вокруг предплечья
        row=int((d-.02)/.525*91);ring=q[row];c=ring.mean(0);a=np.linspace(-np.pi,np.pi,49);r=np.median(np.linalg.norm(ring[:,1:]-c[1:],axis=1));P=[(-d-x*w/2,c[1]+np.cos(t)*(r+h),c[2]+np.sin(t)*(r+h)) for x,h in((-1,0),(-1,.0052),(-.9,.0062),(.9,.0062),(1,.0052),(1,0)) for t in a];P=np.array(P).reshape(6,49,3);n,_,_=gnor(P[:,:-1]);n=np.concatenate([n,n[:,:1]],1);P=P.reshape(-1,3);n=n.reshape(-1,3);return P,n,orient(P,n,tri(6,49,1))
    PP=[];NN=[];II=[];o=0
    for d in(.088,.172): P,n,i=belt(d,.020);PP.append(P);NN.append(n);II.append(i+o);o+=len(P)
    P=np.concatenate(PP);B.h['g']['belts']=B.geo(dict(P=P,N=np.concatenate(NN),uv=np.c_[np.tile(np.linspace(0,1.2,49),12),np.repeat(np.tile([0,.05,.1,.4,.45,.48],2),49)],I=np.concatenate(II),W=quant_w(np.c_[np.zeros(len(P)),np.ones(len(P)),np.zeros((len(P),2))])));B.save(OUT+'sleeve.bin');sys.exit()
# ---------- карты: u — вдоль рукава, v — вокруг
W_,H_=2048,1024;k=WHAT;hs=int(H_*VS);q=load(k);hi=up(q,W_,hs);n1,_,_=gnor(hi);lo_,_=low(k);l=up(lo_[:,:-1],W_,hs);
def lin_up(a,rows,cols):
    t=np.linspace(0,len(a)-1.0001,rows);i=t.astype(int);f=(t-i)[:,None,None];a=a[i]*(1-f)+a[i+1]*f;n=a.shape[1]-1;t=np.linspace(0,n,cols,endpoint=False);i=t.astype(int);f=(t-i)[None,:,None];return a[:,i]*(1-f)+a[:,i+1]*f
q0,n0=low(k);n0=lin_up(n0,W_,hs);n0/=np.linalg.norm(n0,axis=2,keepdims=True);du=np.gradient(lin_up(q0,W_,hs),axis=0);T_=du-n0*(du*n0).sum(2,keepdims=True);T_/=np.maximum(np.linalg.norm(T_,axis=2,keepdims=True),1e-9);dv=np.gradient(lin_up(q0,W_,hs),axis=1);B_=np.cross(n0,T_);B_*=np.sign((B_*dv).sum(2,keepdims=True).mean());nt=np.stack([(n1*T_).sum(2),(n1*B_).sum(2),np.maximum((n1*n0).sum(2),.15)],2)
c=l.mean(1,keepdims=True);rad=(np.linalg.norm((hi-c)[...,1:],axis=2)*1000).astype(F);m=np.ones(rad.shape,bool)
def blur(a,r): b=np.concatenate([a[:,-3*r:],a,a[:,:3*r]],1);return box(b,np.ones(b.shape,bool),r)[:,3*r:-3*r]
cav=sum(np.clip((rad-blur(rad,r))/s,-1.5,1) for r,s in((10,1.1),(26,2.2),(60,4.)))/3;X=np.arange(W_)[:,None]/W_*525;Y=np.arange(hs)[None]/hs*290;P3=(hi.reshape(-1,3)*1000).astype(F);fb=lambda s,o=4:fbm(P3,s,o).reshape(W_,hs)
H=np.zeros((W_,hs),F);C=np.ones((W_,hs),F)*(.80+.30*(fb(46)-.5)+.16*(fb(7,3)-.5));R=.90+.08*(fb(20,3)-.5)
rip=np.minimum(np.abs((X/3.9)%1-.5),np.abs((Y/3.9)%1-.5))*3.9;w=np.exp(-(rip/.28)**2);H+=.05*w if k=='loose' else 0;C*=1+(.028*w if k=='loose' else 0)
sy=np.abs(((Y-72+145)%290)-145)*np.ones_like(X) # шов снизу
H-=.5*np.exp(-(sy/.55)**2);H+=.35*sm(6.2,5.2,np.abs(sy-3));C*=1-.4*np.exp(-(sy/.7)**2)
for o in(2.2,5.): t=np.clip(1-((sy-o)/.34)**2,0,1)**.5*np.clip(1-((((X/2.6)%1)-.5)/.33)**6,0,1);H+=.22*t-.10*np.exp(-((sy-o)/.9)**2);C=C*(1-.22*np.exp(-((sy-o)/.9)**2)*(1-t))+.18*t
if k=='loose': # налокотник: вторая ткань со строчкой
    ex=(X-(272-20)-0);ey=((Y-218+145)%290)-145;d=48-np.hypot(np.maximum(np.abs(ex)-22,0),np.maximum(np.abs(ey)-6,0))*1.0-0;d=np.minimum(d,48)-22;w=sm(-.1,.3,d);H+=.6*sm(-.1,.7,d)-.35*np.exp(-(d/.6)**2);C*=1-.16*w;t=np.clip(1-((d-2.4)/.34)**2,0,1)**.5*np.clip(1-((((np.arctan2(ey,ex)*36/2.6)%1)-.5)/.33)**6,0,1);H+=.22*t;C+=.14*t
gx=np.gradient(H,axis=0)/(525/W_);gy=np.gradient(H,axis=1)/(290/hs);nt[...,0]-=gx;nt[...,1]-=gy;nt/=np.linalg.norm(nt,axis=2,keepdims=True)
ed=np.clip(cav,0,1);C=C*(1+.22*ed)*(1-.16*np.clip(-cav,0,1));AO=np.clip(1-.50*np.clip(-cav,0,1.2),.4,1)
img=np.zeros((H_,W_,3),F);nim=np.zeros((H_,W_,3),F);nim[...,2]=1;orm=np.zeros((H_,W_,3),F);T2=lambda a:np.moveaxis(a,0,1)[::-1]
img[H_-hs:]=T2(np.repeat(np.clip(C,0,1)[...,None],3,2));nim[H_-hs:]=T2(nt);orm[H_-hs:]=T2(np.stack([AO,np.clip(R-.10*ed,.3,1),np.zeros_like(R)],2))
# манжета
hc=H_-hs;w_=34. if k=='loose' else 42.;y=(1-(np.arange(hc)+.5)/hc-.02/(1-VS))/((.96-VS)/(1-VS))*w_;x=((np.arange(W_)+.5)/W_-.02)/.96*245;X2,Y2=np.meshgrid(x,y);h=np.zeros((hc,W_),F);c2=np.ones((hc,W_),F)*.84;pp=np.stack([X2,Y2,Y2*0+500],2).reshape(-1,3).astype(F);nz=(fbm(pp,30,4)-.5).reshape(hc,W_);nf=(fbm(pp*np.array([1,.35,1],F),6,3)-.5).reshape(hc,W_);c2+=.3*nz
if k=='loose':
    h+=.7*nf*1.1
    for o in(2.6,w_-2.6,w_-5.2): d=Y2-o;t=np.clip(1-(d/.36)**2,0,1)**.5*np.clip(1-((((X2/2.6)%1)-.5)/.33)**6,0,1);h+=.24*t-.2*np.exp(-(d/1.)**2);c2=c2*(1-.28*np.exp(-(d/.9)**2)*(1-t))+.18*t
    # клапан с пуговицей
    a=np.abs(X2-128)-26;b=np.abs(Y2-w_/2)-8.5;d=-(np.hypot(np.maximum(a+3,0),np.maximum(b+3,0))+np.minimum(np.maximum(a+3,b+3),0)-3);w=sm(-.1,.2,d);h=h*(1-w*.6)+1.3*sm(-.1,.8,d);c2*=1-.4*np.exp(-((d+.2)/.5)**2);t=np.clip(1-((d-2.2)/.36)**2,0,1)**.5*np.clip(1-((((X2/2.6)%1)-.5)/.33)**6,0,1);h+=.22*t;c2+=.16*t
    r=np.hypot(X2-146,Y2-w_/2);bt=sm(6.4,6.1,r);h=h*(1-bt)+bt*(2.3-.7*sm(4.6,4.2,r)+.5*sm(6.4,5.0,r)*0);hole=sum(sm(.95,.75,np.hypot(np.abs(X2-146)-1.35,np.abs(Y2-w_/2)-1.35)) for _ in(0,));h-=1.*hole*bt;c2=c2*(1-bt)+bt*(.30-.2*hole);c2*=1-.3*np.exp(-((r-6.6)/.5)**2)
else:
    rb=t_rib(X2,2.3);h+=.55*rb+.4*nf;c2*=.72+.36*rb
mx=245/.96/W_;my=w_/((.96-VS)/(1-VS))/hc;gx=np.gradient(h,axis=1)/mx;gy=-np.gradient(h,axis=0)/my;n=np.stack([-gx,-gy,np.ones_like(h)],2);n/=np.linalg.norm(n,axis=2,keepdims=True);img[:hc]=np.clip(c2,0,1)[...,None];nim[:hc]=n;orm[:hc]=np.stack([np.clip(.75+h*.2,.4,1),np.full_like(h,.88),h*0],2)
write(OUT+f'sleeve_{k}_c.webp',img*.86,86);write(OUT+f'sleeve_{k}_n.webp',nim*.5+.5,92);write(OUT+f'sleeve_{k}_o.webp',orm,80);print('готово',k)
