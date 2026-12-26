# Перчатки: раздувание кисти, швы, накладки, защита, ремешок, рисованные материалы.
# python tools/blender/gloves.py <папка промежуточных файлов> geo | <имя перчаток> | strap
import sys,json,os;sys.path.insert(0,os.path.dirname(__file__))
from texkit import *;from texkit import _V
from binfmt import *
TMP,WHAT=sys.argv[1:3];ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));OUT=ROOT+'/public/assets/hands/'
d=np.load(TMP+'/hand.npz');J=json.load(open(TMP+'/hand.json'));FN=['index','middle','ring','pinky','thumb'];JT={n:np.array(J['joints'][n])*1000 for n in FN}
P=d['P']*1000;N=d['N'];W=d['W'];I=d['I'];uv=d['uv'];AB=[('lower_t2' if b=='lowerarm' else b) for b in J['bones']]+['hand_h'];W=np.c_[W,np.zeros(len(W))]
UP={n:np.array([0,1.,0]) for n in FN};ax={}
for n in FN: a=JT[n][3]-JT[n][0];ax[n]=a/np.linalg.norm(a)
UP['thumb']=np.array([-.55,.49,.64])
for n in FN: u=UP[n]-ax[n]*(UP[n]@ax[n]);UP[n]=u/np.linalg.norm(u)
SD={n:np.cross(ax[n],UP[n]) for n in FN} # вбок: у пальцев к мизинцу/большому
L={n:[float((JT[n][i]-JT[n][0])@ax[n]) for i in range(4)] for n in FN};RM={'index':10.2,'middle':10.4,'ring':9.9,'pinky':8.8,'thumb':11.6}
def wrist(w,x): # x мм: сгиб запястья плавно делится между тремя костями
    a=w[:,0]+w[:,1]+w[:,-1];s1=sm(-26,-6,x);s2=sm(-6,15,x);w[:,1]=a*(1-s1);w[:,-1]=a*s1*(1-s2);w[:,0]=a*s1*s2;return w
fw=np.stack([W[:,[AB.index(f'{n}_0{i}{x}') for i in(1,2,3) for x in('','x')]].sum(1) for n in FN],1)
def fcoord(P,JT=JT):
    s=np.stack([(P-JT[n][0])@ax[n] for n in FN],1);q=[(P-JT[n][0])-np.outer((P-JT[n][0])@ax[n],ax[n]) for n in FN];r=np.stack([np.linalg.norm(x,axis=1) for x in q],1);ph=np.stack([np.arctan2(x@SD[n],x@UP[n]) for n,x in zip(FN,q)],1);return s,ph,r
CUT={n:L[n][1]+(L[n][2]-L[n][1])*.36 for n in FN};CUT['thumb']=L['thumb'][1]+(L['thumb'][2]-L['thumb'][1])*.62
# крупная ладонь и стройные пальцы. Ладонная сторона толще заготовки — на ней держится хват; бока и тыл прилегают, поэтому пальцы читаются по отдельности
GIRTH=dict(index=(1.17,1.05,1.00),middle=(1.17,1.05,1.00),ring=(1.18,1.05,1.01),pinky=(1.20,1.08,1.05),thumb=(1.15,1.10,1.06)) # ладонная сторона, тыл, бока
def palm_(p): p=np.atleast_2d(p);x=p[:,0];kz=1.13+.03*sm(20,-10,x)+.02*sm(16,-10,x);ky=1.12+.03*sm(30,-10,x);return np.c_[x,2+(p[:,1]-2)*ky,p[:,2]*kz]
JB={n:JT[n]-JT[n][0]+palm_(JT[n][0])[0] for n in FN}
def bulk(P):
    o=palm_(P)*(1-np.clip(fw.sum(1),0,1))[:,None]
    for i,n in enumerate(FN): d_=P-JT[n][0];s=d_@ax[n];u=d_@UP[n];v=d_@SD[n];gp,gu,gl=GIRTH[n];o+=(JB[n][0]+np.outer(s,ax[n])+np.outer(np.where(u<0,gp,gu)*u,UP[n])+np.outer(gl*v,SD[n]))*fw[:,i:i+1]
    return o
BP=bulk(P)
def thick(cut): # толщина перчатки, мм
    s,ph,r=fcoord(P);k=np.argmax(fw,1);i=np.arange(len(P));sf=s[i,k];f=fw.max(1);web=np.where(k==4,1,sm(10,24,sf));t=1.35+f*web*.55
    t=t*(1-.35*np.clip(-N[:,1],0,1)*(1-f))
    if cut: c=np.array([CUT[n] for n in FN])[k];t=np.where(f>.5,t*(1-sm(c-.2,c+.7,sf)),t)
    return t
# ---------- лепка: своя толщина и форма у каждой перчатки, мм поверх thick(). Растёт тыл, бока и манжета; ладонная сторона почти не меняется, поэтому хват остаётся точным.
# Считается и в вершинах, и в каждой точке текстуры: разница между ними уходит в рельеф, поэтому края накладок и слоёв остаются чёткими
K0=[(JT[n][0][0],JT[n][0][2]) for n in FN[:4]] # костяшки (x,z) на исходной кисти: по ним кроится рисунок
def parts_(P,fw,ny):
    s,ph,r=fcoord(P);i=np.arange(len(P));k=np.argmax(fw,1);f=np.clip(fw.max(1),0,1);sf=s[i,k];pf=ph[i,k];th=k==4;rm=np.array([RM[n] for n in FN])[k];Lf=np.array([L[n] for n in FN])[k];x,y,z=P.T
    fi=f*sm(4,16,np.where(th,sf+4,sf));dF=sm(-.25,.7,np.cos(pf));dH=sm(.05,.6,ny);return dict(sf=sf,pf=pf,tf=pf*rm,th=th,k=k,L=Lf,x=x,z=z,fi=fi,fd=fi*dF,fs=np.exp(-((np.abs(pf)-1.5708)/.55)**2)*fi*sm(8,20,sf),hd=(1-fi)*dH*sm(8,24,x),dH=dH,cuff=sm(-18,-25,x),ny=ny,rm=rm)
def bands(q): # обмотка: слои ленты внахлёст. h — высота, e — расстояние от верхнего края слоя, n — до следующего края, u, v — вдоль и поперёк ленты, id — номер слоя
    x,z,sf,pf,tf=q['x'],q['z'],q['sf'],q['pf'],q['tf'];fg=q['fi']>.5
    w=np.where(fg,8.6,13.5);sl=.30*z*np.clip(q['ny']*1.4,-1,1);t=np.where(fg,sf/8.6+pf/(2*np.pi)+q['k']*.37,(x+sl+3.)/13.5);id_=np.floor(t);fr=t-id_;h=np.where(fg,.85,1.25)*(1-fr);e=fr*w;n=(1-fr)*w;u=np.where(fg,tf+sf*.16,z-.3*x);v=e.copy();id2=id_+np.where(fg,q['k']*40+100,0)
    on=(~fg)&(q['ny']>-.1) # две ленты крест-накрест по тылу
    for j,((ax_,az),(bx,bz),hw,hh) in enumerate((((-4,30),(98,-34),8.2,1.15),((-2,-26),(94,34),8.2,1.35))):
        g=np.array([bx-ax_,bz-az],float);l=np.hypot(*g);g/=l;d=(z-az)*g[0]-(x-ax_)*g[1];a=(x-ax_)*g[0]+(z-az)*g[1];ed=np.minimum(hw-np.abs(d),np.minimum(a+3,l+3-a));m=on&(ed>0);k_=sm(0,.5,ed)*on;h=h+k_*(hh-.45*h);sh=on&(ed<=0)&(ed>-3);n=np.where(sh,np.minimum(n,-ed),n);e=np.where(m,ed,e);n=np.where(m,9,n);u=np.where(m,a,u);v=np.where(m,d,v);id2=np.where(m,200+j,id2)
    return dict(h=h,e=e,n=n,u=u,v=v,id=id2)
def quilt(x,z,p=16.): return np.minimum(np.abs(((z*.82+x*.5)/p)%1-.5),np.abs(((z*.82-x*.5)/p)%1-.5))*2*p*.5
def baffle(q): # стёжка пальца поперёк: до средней фаланги три валика, дальше два
    sf,b,c,e=q['sf'],q['L'][:,1],q['L'][:,2],q['L'][:,3];t=np.where(sf<b,(sf-4)/(b-4)*3,np.where(sf<c,3+(sf-b)/(c-b)*2,5+(sf-c)/(e+3-c)*2));p=np.where(sf<b,(b-4)/3,np.where(sf<c,(c-b)/2,(e+3-c)/2));return np.abs(t-np.round(t))*p,t
SCU=dict( # fd, fs — тыл и бока пальцев, hd — тыл кисти, kn — костяшки, val — ложбинки, pads — подушки фаланг, jo — впадины суставов, rib — гармошка, tip — кончик, heel — ребро ладони, cuff — манжета; мм
  field=dict(fd=.45,fs=.10,hd=1.0,kn=1.5,val=1.1,pads=(.9,.8),jo=.35,rib=.30,tip=.2,heel=1.0,cuff=.2),
  dunes=dict(fd=.45,fs=.10,hd=1.3,kn=1.4,val=1.2,pads=(1.1,.95),jo=.45,rib=.30,tip=.2,heel=1.1,cuff=.2),
  forge=dict(fd=.60,fs=.20,hd=1.5,kn=1.2,val=1.0,pads=(.9,.8),jo=.45,rib=.30,tip=.3,heel=1.3,cuff=.4),
  rime=dict(fd=.35,fs=.15,hd=.7,kn=.9,val=.3,pads=(0,0),jo=.1,rib=0,tip=.4,heel=.9,cuff=.8),
  watch=dict(fd=.40,fs=.10,hd=.9,kn=1.6,val=1.2,pads=(.7,.6),jo=.35,rib=.15,tip=.1,heel=.9,cuff=.2),
  rigger=dict(fd=.50,fs=.20,hd=1.0,kn=1.3,val=.8,pads=(.4,.3),jo=.2,rib=0,tip=0,heel=.8,cuff=.2))
def sculpt(name,P,fw,ny):
    q=parts_(P,fw,ny);sf,pf,tf,x,z,fi,fd,fs,hd=[q[a] for a in('sf','pf','tf','x','z','fi','fd','fs','hd')];b,c,e=q['L'][:,1],q['L'][:,2],q['L'][:,3];th=q['th'];G=lambda a,w:np.exp(-(a/w)**2);dor=np.maximum(hd,fd)
    kn=(1.75*sum(G(x-kx+1,8.5)*G(z-kz,6.2) for kx,kz in K0)-.75*sum(G(x-(K0[i][0]+K0[i+1][0])/2,9)*G(z-(K0[i][1]+K0[i+1][1])/2,2.2) for i in range(3)))*sm(0,.5,ny)*(~th);zs=[(K0[i][1]+K0[i+1][1])/2 for i in range(3)];lin=lambda a:a*np.interp(x,[20,48,76,92],[.5,.72,.94,1.]);val=sum(G(z-lin(a),3.6) for a in zs)*hd*sm(26,44,x)*sm(104,90,x)
    jo=(G(sf-b,3.)*(~th)+G(sf-c,2.8))*fd;pip=(G(sf-b,6.5)*(~th)+.7*G(sf-c,5.5))*fd;tip=sm(-9,2,sf-e)*fi
    pad=lambda q0,q1,w,so=1.6:sm(-.4,so,np.minimum(np.minimum(sf-q0,q1-sf),w-np.abs(tf)))*fi
    pads=lambda h0,h1,w=6.8:pad(13,b-6.5,w)*h0*(~th)+pad(b+6,c-5,w*.9)*h1*(~th)+pad(14,c-7,8.5)*h0*th
    k_=SCU.get(name) or SCU['dunes'];wave=np.cos((sf-np.where(np.abs(sf-b)<np.abs(sf-c),b,c))*2*np.pi/4.0)
    if name=='wraps': # обмотка: слои ленты
        B_=bands(q);pal=np.where(fi>.5,sm(-.2,-.75,np.cos(pf)),sm(-.15,-.6,ny));t=(.35+B_['h'])*(1-.72*pal)+.5*kn+.2*q['cuff']
    else: # тыл держит форму плоскими гранями: подушки между суставами, впадины на самих суставах, ложбинки вдоль пястья, валик по ребру ладони
        t=k_['fd']*fd+k_['fs']*fs+k_['hd']*hd+k_['kn']*kn-k_['val']*val+pads(*k_['pads'])-k_['jo']*jo+k_['rib']*jo*wave+k_['tip']*tip+k_['heel']*sm(-34,-42,z)*sm(12,26,x)*sm(88,74,x)*(1-fi)*sm(-.75,-.1,ny)+k_['cuff']*q['cuff']
        if name=='rigger': # мягкая толстая кожа: складки и выпуклые боковые швы
            n1=np.abs(noise(np.c_[x/7.5,z/26,ny*2],1.)*2-1);n2=np.abs(noise(np.c_[sf/5.5,tf/16,q['k']*31.],1.)*2-1);t=t+.6*((1-n1)**2*(1-fi)*(.55+.9*G(x-14,14)+.8*np.exp(-((x-54)/24)**2-((z-28)/15)**2))*sm(-.4,.3,ny)+(1-n2)**2*fd*(.4+.9*pip))+.5*G((np.abs(pf)-1.48)*q['rm'],.9)*fi*sm(12,20,sf)
        if name=='rime': d1=quilt(x,z);d2,_=baffle(q);t=t+1.5*hd*(1-np.exp(-(d1/3.0)**1.5))+(fd+.4*fs)*(1.1*(1-np.exp(-(d2/2.1)**1.5)))
    t=t+(.55*np.abs(np.sin(pf))+.35)*sm(c-4,e-2,sf)*fi*(1-sm(-.3,-.9,np.cos(pf)))*(0 if name in('rigger','wraps') else 1) # кончики тупые, не заострённые
    web=np.exp(-((sf-6)/7.)**2)*sm(.15,.5,np.minimum(fi+.35,1))*np.where(th,0,1)*(1-sm(.2,.8,np.cos(pf))) # между пальцами ткань сжата
    return t*(1-.6*web)
def weld(a,v): o=np.zeros((v.max()+1,a.shape[1]));np.add.at(o,v,a);return o[v]
def normals(Q,I,v): f=np.cross(Q[I[:,1]]-Q[I[:,0]],Q[I[:,2]]-Q[I[:,0]]);n=np.zeros_like(Q);[np.add.at(n,I[:,k],f) for k in range(3)];n=weld(n,v);return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def body(cut,name=None):
    t=thick(cut)
    if name:
        s_=weld(np.c_[sculpt(name,P,fw,N[:,1]),np.ones(len(P))],d['v']);s_=s_[:,0]/s_[:,1]
        if cut: s,ph,r=fcoord(P);k=np.argmax(fw,1);c=np.array([CUT[n] for n in FN])[k];s_=s_*np.where(fw.max(1)>.5,1-sm(c-1.4,c+.2,s[np.arange(len(P)),k]),1)
        t=t+s_
    Q=BP+normals(BP,I,d['v'])*t[:,None];return Q,normals(Q,I,d['v'])
# ---------- отдельные детали: оболочка по контуру на тыльной стороне кисти
class Top:
    def __init__(s,Q,n):
        t=I[(n[I][:,:,1].mean(1)>.15)];s.o=np.array([-30.,-70.]);s.k=2.5;s.z=420;u=np.c_[(Q[:,0]-s.o[0])*s.k,s.z-(Q[:,2]-s.o[1])*s.k]/s.z;f,m=raster(u,t,Q[:,1:2].astype(F),s.z);f,m=dilate(f,m,30);s.f=f[...,0]
    def y(s,x,z): # сглаженная высота поверхности
        a=np.clip((np.asarray(x)-s.o[0])*s.k,0,s.z-1.01);b=np.clip((np.asarray(z)-s.o[1])*s.k,0,s.z-1.01);i=a.astype(int);j=b.astype(int);p=a-i;q=b-j;f=s.f;return (f[j,i]*(1-p)+f[j,i+1]*p)*(1-q)+(f[j+1,i]*(1-p)+f[j+1,i+1]*p)*q
def shell(top,ct,med,prof,hf=None,sink=.8,n=96,sm_=True): # ct — контур (x,z), med — осевая ломаная, prof — [(доля к оси, высота)]
    c=smooth_poly(ct) if sm_ else np.asarray(ct,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.roll(c,-1,0)-c,axis=1))];t=np.linspace(0,l[-1],n,endpoint=False);cc=np.r_[c,c[:1]];c=np.c_[np.interp(t,l,cc[:,0]),np.interp(t,l,cc[:,1])]
    med=np.asarray(med,float);m=np.zeros_like(c);b=np.full(n,1e9)
    for a,e in zip(med[:-1],med[1:]): g=e-a;k=np.clip(((c-a)@g)/(g@g),0,1);q=a+k[:,None]*g;dd=np.linalg.norm(c-q,axis=1);w=dd<b;m[w]=q[w];b=np.minimum(b,dd)
    R=[];V=[]
    for v,h in prof: q=c+(m-c)*v;y=top.y(q[:,0],q[:,1])+(h if hf is None else h+hf(q[:,0],q[:,1])*sm(0,.25,v));R.append(np.c_[q[:,0],y,q[:,1]]);V.append(np.full(n,v))
    q=np.concatenate(R);F_=[]
    for i in range(len(prof)-1):
        for j in range(n): a=i*n+j;b_=i*n+(j+1)%n;F_+=[(a,b_,a+n),(b_,b_+n,a+n)]
    F_=np.array(F_);nn=np.cross(q[F_[:,1]]-q[F_[:,0]],q[F_[:,2]]-q[F_[:,0]])
    if nn[:,1].sum()<0: F_=F_[:,[0,2,1]]
    return q,F_,np.concatenate(V)
def finish(parts,wt,crease=.55): # склейка деталей, нормали, веса
    QQ=[];II=[];AO=[];o=0
    for q,f,v in parts: QQ.append(q);II.append(f+o);AO.append(.55+.45*sm(-.02,.16,v));o+=len(q)
    q=np.concatenate(QQ);f=np.concatenate(II);ao=np.concatenate(AO);n=normals(q,f,np.arange(len(q)));return dict(P=q/1000,N=n,I=f,uv=np.c_[(q[:,0]+80)/300,(q[:,2]+80)/300],a=ao,W=quant_w(wt(q)))
def wt_fing(q): # тыл пальцев: пластина целиком сидит на своей фаланге
    w=np.zeros((len(q),len(AB)));z=np.array([JB[n][0][2]+(q[:,0]-JB[n][0][0])*ax[n][2]/ax[n][0] for n in FN[:4]]).T;i=np.argmin(np.abs(q[:,2:3]-z),1);s=q[:,0]-np.array([JB[n][0][0] for n in FN[:4]])[i];b=np.array([L[n][1] for n in FN[:4]])[i];w[np.arange(len(q)),[AB.index(f'{FN[j]}_0{2 if a else 1}') for j,a in zip(i,s>b)]]=1;return w
def wt_top(q): # тыльная сторона; у костяшек часть веса — помощнику основания пальца
    w=np.zeros((len(q),len(AB)));k=sm(98,114,q[:,0])*.85;z=np.array([JB[n][0][2] for n in FN[:4]]);b=np.exp(-((q[:,2:3]-z)/9.)**2)+1e-6;b/=b.sum(1,keepdims=True)
    for i,n in enumerate(FN[:4]): w[:,AB.index(n+'_01x')]=b[:,i]*k
    w[:,0]=1-k;return w
BEV=lambda h,b=.10:[(0,-1.2),(0,0),(.012,h*.45),(.045,h*.82),(b,h),(.2,h*1.06),(.35,h*1.1),(.55,h*1.12),(.8,h*1.13),(1,h*1.13)]
KN=[(JB[n][0][0],JB[n][0][2]) for n in FN[:4]] # костяшки (x,z)
def guards(top,only=None):
    dome=lambda a,rx,rz:lambda x,z:sum(a*np.exp(-((x-kx-1)/rx)**2-((z-kz)/rz)**2) for kx,kz in KN);G={}
    line=[(KN[0][0]-4,KN[0][1]+5),(KN[1][0]-3,KN[1][1]),(KN[2][0]-6,KN[2][1]),(KN[3][0]-5,KN[3][1]-3)]
    def wrapc(f0,f1,side=8): # контур вокруг костяшек с волной спереди
        a=[(KN[0][0]+f1-2,KN[0][1]+side-2),(KN[0][0]+f1,KN[0][1]),(KN[0][0]+f1-6,(KN[0][1]+KN[1][1])/2),(KN[1][0]+f1+1,KN[1][1]),(KN[1][0]+f1-5,(KN[1][1]+KN[2][1])/2),(KN[2][0]+f1-4,KN[2][1]),(KN[2][0]+f1-9,(KN[2][1]+KN[3][1])/2),(KN[3][0]+f1-2,KN[3][1]),(KN[3][0]+f1-4,KN[3][1]-side+2)];b=[(KN[3][0]-f0+3,KN[3][1]-side+1),(KN[3][0]-f0-1,KN[3][1]+4),(KN[2][0]-f0-4,KN[2][1]),(KN[1][0]-f0-1,KN[1][1]),(KN[0][0]-f0-1,KN[0][1]),(KN[0][0]-f0+4,KN[0][1]+side)];return a+b
    main=lambda h,f0,f1,dm:shell(top,wrapc(f0,f1),line,BEV(h),dm,n=220)
    cap=lambda i,h,rx,rz,dx=0,k=6,p=3.2,dm=dome(1.9,9,8.5):shell(top,[(KN[i][0]+dx+rx*np.sign(np.cos(t))*abs(np.cos(t))**(2/p),KN[i][1]+rz*np.sign(np.sin(t))*abs(np.sin(t))**(2/p)) for t in np.linspace(0,2*np.pi,40,endpoint=False)],[(KN[i][0]+dx-.3,KN[i][1]),(KN[i][0]+dx+.3,KN[i][1])],[(0,h-3),(0,h-.1),(.03,h+.5),(.10,h+.85),(.25,h+1.05),(.6,h+1.15),(1,h+1.2)],dm,n=56)
    bar=lambda x0,z0,x1,z1,w,h:shell(top,(lambda u,nn:[(x0+nn[0]*w,z0+nn[1]*w),(x1+nn[0]*w,z1+nn[1]*w),(x1+u[0]*w,z1+u[1]*w),(x1-nn[0]*w,z1-nn[1]*w),(x0-nn[0]*w,z0-nn[1]*w),(x0-u[0]*w,z0-u[1]*w)])(*(lambda dx,dz:((dx,dz),(-dz,dx)))(*((np.array([x1-x0,z1-z0])/np.hypot(x1-x0,z1-z0)).tolist()))),[(x0,z0),(x1,z1)],BEV(h,.3),n=48)
    def facet(i,h,x0,x1,w0,w1,c=2.6): # щиток с ровной площадкой и скошенным краем
        X,Z=KN[i];k=1 if i<3 else .88;ct=[(X+x1,Z-w1*k+c),(X+x1,Z+w1*k-c),(X+x1-c*1.3,Z+w1*k),(X+x0+c,Z+w0*k),(X+x0,Z+w0*k-c),(X+x0,Z-w0*k+c),(X+x0+c,Z-w0*k),(X+x1-c*1.3,Z-w1*k)];return shell(top,ct,[(X+x0+5,Z),(X+x1-5,Z)],[(0,-1.4),(0,.1),(.03,h*.45),(.26,h),(.36,h*1.04),(.62,h*1.06),(.66,h*.80),(.8,h*.78),(1,h*.78)],None,n=88,sm_=False)
    low=dome(.7,11,9)
    G['forge']=[main(.9,18,9,low)]+[facet(i,2.5,-13,8,6.0,7.8) for i in range(4)]
    G['dunes']=[main(1.0,14,8,low)]+[bar(KN[i][0]-8+k*4.6,KN[i][1]-5.4+(i==3),KN[i][0]-8+k*4.6,KN[i][1]+5.4-(i==3),1.3,1.9) for i in range(4) for k in range(3)]
    G['watch']=[facet(i,1.7,-9,7,5.4,6.6,2.2) for i in range(4)]
    G['field']=G['rime']=None
    G['wraps']=G['rigger']=None
    return G
# сечения запястья: радиус от оси по углу
def ring(Q,x,na): # угол 0 — вверх (тыл), к большому пальцу
    k=np.abs(Q[:,0]-x)<2.6;q=Q[k];c=np.array([J['wrist'][1]*1000,J['wrist'][2]*1000]);a=np.arctan2(q[:,2]-c[1],q[:,1]-c[0]);r=np.hypot(q[:,2]-c[1],q[:,1]-c[0]);o=np.argsort(a);a=a[o];r=r[o];a=np.r_[a-2*np.pi,a,a+2*np.pi];r=np.r_[r,r,r];t=np.linspace(-np.pi,np.pi,na);w=np.exp(-((t[:,None]-a)/.12)**2);return (w*r).sum(1)/w.sum(1),c
def strap(Q): # ремешок: кольцо и язычок внахлёст, развёртка — длина × ширина
    x0,x1=-19.,-1.;na=121;xs=np.linspace(x0,x1,9);R=np.stack([ring(Q,x,na)[0] for x in xs]);c=ring(Q,0,na)[1];t=np.linspace(-np.pi,np.pi,na);arc=np.r_[0,np.cumsum(np.abs(np.diff(t))*R.mean(0)[:-1])];parts=[]
    def sheet(i0,i1,base,th,v0,v1,wd,rnd=0,name=0): # полоса от угла i0 до i1 (доли индекса), толщина th, ширина wd (доля)
        n=max(12,int((i1-i0)*1.6));u=np.linspace(i0,i1,n);P_=[];U=[];prof=[(-1,0),(-1,.55),(-.965,.88),(-.92,1),(-.5,1.02),(0,1.03),(.5,1.02),(.92,1),(.965,.88),(1,.55),(1,0)];ln=arc[-1]*(i1-i0)/(na-1)
        for ui in u:
            f=ui/(na-1)*(na-1);k=int(min(max(f,0),na-2));g=f-k;ang=t[k]*(1-g)+t[k+1]*g;e=min((ui-i0),(i1-ui))/(na-1)*arc[-1];w_=wd
            if rnd: q=min(1,max(0,(i1-ui)/(na-1)*arc[-1]/rnd));w_=wd*(1-(1-q)**2*.55)if q<1 else wd;edge=sm(-.01,1.2,(i1-ui)/(na-1)*arc[-1])
            else: edge=1
            for a,h in prof:
                x=(x0+x1)/2+a*(x1-x0)/2*w_;kk=np.clip((x-x0)/(x1-x0)*8,0,7.999);m=int(kk);z=kk-m;rr=(R[m]*(1-z)+R[m+1]*z);r=rr[k]*(1-g)+rr[k+1]*g;r+=base+th*h*edge;P_.append((x,c[0]+math.cos(ang)*r,c[1]+math.sin(ang)*r));U.append(((ui-i0)/(na-1)*arc[-1]/220,v0+(v1-v0)*(a*w_+1)/2))
        m=len(prof);f=[(i*m+j,i*m+j+1,(i+1)*m+j) for i in range(n-1) for j in range(m-1)]+[(i*m+j+1,(i+1)*m+j+1,(i+1)*m+j) for i in range(n-1) for j in range(m-1)];q=np.array(P_);f=np.array(f);nn=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]);ce=q[f].mean(1)-np.array([0,c[0],c[1]]);ce[:,0]=0
        if (nn*ce).sum()<0:f=f[:,[0,2,1]]
        return q,f,np.array(U)
    A=sheet(0,na-1,.10,1.0,.02,.48,1);B_=sheet(38,82,1.1,1.15,.52,.98,.86,rnd=9);q=np.r_[A[0],B_[0]];f=np.r_[A[1],B_[1]+len(A[0])];U=np.r_[A[2],B_[2]];v=np.arange(len(q));n=len(A[0])//11;v[(n-1)*11:n*11]=np.arange(11);nr=normals(q,f,v);w=np.zeros((len(q),len(AB)));w[:,0]=1;w=wrist(w,q[:,0])
    # касательные вдоль длины ремешка
    T=np.zeros((len(q),4));e=np.cross(np.array([1.,0,0]),nr);e/=np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9);T[:,:3]=e;du=np.sign(((np.r_[A[0][11:22]-A[0][:11]])*e[:11]).sum());T[:,:3]*=du;T[:,3]=np.sign((np.cross(nr,T[:,:3])@np.array([1.,0,0])).mean());return dict(P=q/1000,N=nr,T=T,I=f,uv=U,W=quant_w(w))
def hems(Q): # подвёрнутые края обрезанных пальцев
    QQ=[];II=[];UU=[];WW=[];o=0;s,ph,r=fcoord(Q,JB)
    for i,n in enumerate(FN):
        k=fw[:,i]>.4;na=32;c=CUT[n]-1.2;m=8;t=np.linspace(-np.pi,np.pi,na+1);q=k&(np.abs(s[:,i]-c)<3.2);a=ph[q,i];rr=r[q,i];a=np.r_[a-2*np.pi,a,a+2*np.pi];rr=np.r_[rr,rr,rr];w=np.exp(-((t[:,None]-a)/.22)**2);R=(w*rr).sum(1)/w.sum(1)
        ctr=JB[n][0]+0*ax[n]
        for j in range(na+1):
            for e in range(m): b=e/(m-1)*np.pi;x=c-math.cos(b)*1.35;h=R[j]-.35+math.sin(b)**.6*.95;QQ.append(ctr+ax[n]*x+UP[n]*math.cos(t[j])*h+SD[n]*math.sin(t[j])*h);UU.append((t[j]/6.2832*3,e/(m-1)))
        f=[(o+j*m+e,o+j*m+e+1,o+(j+1)*m+e) for j in range(na) for e in range(m-1)]+[(o+j*m+e+1,o+(j+1)*m+e+1,o+(j+1)*m+e) for j in range(na) for e in range(m-1)];II+=f;w=np.zeros(((na+1)*m,len(AB)));near=np.where(q)[0];w[:]=W[near].mean(0);WW.append(w);o+=(na+1)*m
    q=np.array(QQ);f=np.array(II);W_=np.concatenate(WW);nn=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]);cc=fcoord(q[f].mean(1),JB);i=np.argmin(np.abs(cc[2]-10)+(cc[0]<0)*99,1);cen=np.stack([JB[FN[k]][0]+ax[FN[k]]*cc[0][j,k] for j,k in enumerate(i)]);
    if ((q[f].mean(1)-cen)*nn).sum()<0:f=f[:,[0,2,1]]
    v=np.arange(len(q));
    for k in range(5): a=k*33*8;v[a+32*8:a+33*8]=np.arange(a,a+8)
    return dict(P=q/1000,N=normals(q,f,v),I=f,uv=np.array(UU)*.3+.5,a=np.ones(len(q)),W=quant_w(W_))
STY={ # base — тыл, side — боковины пальцев, panel — накладки, palm — ладонь и подушечки, pipe — кант, mark — цвет графики; mat — вид ткани/кожи; mesh — чья форма; pr — рисунок ткани
  'field':dict(base='#3a3f47',bm='weave',side='#2a2d33',panel='#23262b',pm='leather',palm='#4a4640',lm='suede',thread='#767d87',pad='#1b1d21',grip='#1c1b1a',logo='#c4c9cf',pipe='#5d646e',mark='#7d8691',feat=('sport','ribs','tips','grip')),
  'rigger':dict(base='#7a4f2b',bm='leather',side='#6a4324',panel='#4b2f1a',pm='leather',palm='#8a6340',lm='leather',thread='#d2a566',pad='#4b2f1a',grip='#3a2413',logo='#c99b5f',feat=('strips','yoke','perf','ribs','cut')),
  'dunes':dict(base='#b39a6d',bm='mesh',side='#8b7550',panel='#3a342b',pm='suede',palm='#5b4a35',lm='suede',thread='#d8c49a',pad='#2f2a22',grip='#2a241b',logo='#e2cfa2',pipe='#d9793a',mark='#d9793a',pr=('splinter',['#b39a6d','#94794c','#c9b48a','#6f5a3a'],15),feat=('sport','ribs','tips','grip')),
  'forge':dict(base='#a3141f',bm='weave',side='#1b1b1e',panel='#18181b',pm='leather',palm='#242326',lm='suede',thread='#5a5b60',pad='#111113',grip='#0e0e10',logo='#e9e6e0',pipe='#e0343c',mark='#d9d5cf',pr=('hex',['#a3141f','#86101a','#bd1c28']),feat=('sport','ribs','tips','grip')),
  'rime':dict(base='#d3dbe0',bm='shell',side='#9fb0bc',panel='#34506b',pm='suede',palm='#44525f',lm='suede',thread='#eef3f6',pad='#2c4157',grip='#2b3640',logo='#eaf4fb',pipe='#6fc3e8',mark='#6fc3e8',feat=('quilt','ribs','tips','grip')),
  'watch':dict(base='#1f3a2d',bm='leather',side='#1a2f25',panel='#15251d',pm='leather',palm='#54381f',lm='leather',thread='#d0a14f',pad='#b98b3d',grip='#3a2512',logo='#d9ab58',pipe='#c4964a',mark='#c4964a',feat=('sport','ribs','tips','perf')),
  'wraps':dict(base='#cfc4ab',bm='gauze',side='#c4b79c',panel='#5a4a3a',pm='gauze',palm='#b8aa8e',lm='gauze',thread='#8d8068',pad='#8a2f2a',grip='#6b5c48',logo='#8a2f2a',feat=('cut','bands')),
  'marsh':dict(mesh='field',base='#5b6440',bm='weave',side='#3b3a2a',panel='#2b2a22',pm='leather',palm='#7a5b38',lm='suede',thread='#c9b98a',pad='#23231c',grip='#3a2a17',logo='#e8b04a',pipe='#d98a2b',mark='#d98a2b',pr=('splinter',['#5b6440','#3d452c','#7c7a50','#2c3022'],17),feat=('sport','ribs','tips','grip')),
  'slalom':dict(mesh='dunes',base='#e6e9ec',bm='mesh',side='#1d4f9e',panel='#173f82',pm='suede',palm='#22262d',lm='suede',thread='#dfe7ef',pad='#14171c',grip='#0f1216',logo='#ffffff',pipe='#ff5a2b',mark='#ff5a2b',pr=('bars',['#e6e9ec','#2a6fd0','#173f82']),feat=('sport','ribs','tips','grip')),
  'charoit':dict(mesh='dunes',base='#5a2f8f',bm='weave',side='#3a2060',panel='#241539',pm='leather',palm='#6b4a33',lm='suede',thread='#c9a7ec',pad='#1a1028',grip='#33210f',logo='#f0dcff',pipe='#b98cf0',mark='#b98cf0',pr=('swirl',['#3f1f73','#7a48bd','#d2b3f5']),feat=('sport','ribs','tips','grip')),
  'ivolga':dict(mesh='forge',base='#e2a91a',bm='weave',side='#1c1c1e',panel='#1a1a1c',pm='leather',palm='#2a2826',lm='suede',thread='#6a6455',pad='#121213',grip='#0f0f10',logo='#1a1a1c',pipe='#f4c63f',mark='#f4c63f',pr=('bars',['#e2a91a','#1f1e1d','#f1c549']),feat=('sport','ribs','tips','grip')),
  'zarnitsa':dict(mesh='watch',base='#9c2a16',bm='leather',side='#4a1410',panel='#230c0c',pm='leather',palm='#3b2016',lm='leather',thread='#f0b85a',pad='#d99a35',grip='#1e0f0a',logo='#ffd27a',pipe='#f0a53a',mark='#f0a53a',pr=('scale',['#7c1512','#e0641c','#f5b23c']),feat=('sport','ribs','tips','perf')),
}
MESH=lambda n:STY[n].get('mesh',n)
if WHAT=='geo':
    B=Bin(bones=AB,joints={n:(JB[n]/1000).round(5).tolist() for n in FN},wrist=J['wrist'],thumb={'d':ax['thumb'].round(5).tolist(),'p':(-UP['thumb']).round(5).tolist()},g={});
    # край перчатки уходит внутрь манжеты и гнётся вместе с рукавом
    def under(Q):
        q=Q.copy();c=np.array([J['wrist'][1]*1000,J['wrist'][2]*1000]);k=1-.15*sm(-15,-30,q[:,0]);q[:,1:]=c+(q[:,1:]-c)*k[:,None];x=q[:,0];w=wrist(W.copy(),x);return q,w,I[(x[I]>-58).any(1)]
    for nm,cut in(('full',0),('cut',1)): Q,n=body(cut);q_,w_,i_=under(Q);B.h['g'][nm]=B.geo(dict(P=q_/1000,N=n,T=d['T'],uv=uv,I=i_,W=quant_w(w_)))
    # от первого лица край перчатки открыт: манжета чуть расширяется над голой рукой и заканчивается кантом
    WC=np.array([J['wrist'][1]*1000,J['wrist'][2]*1000]);edge=lambda y,z:-31.-3.5*np.cos(np.arctan2(z-WC[1],y-WC[0]))
    def flare(Q): q=Q.copy();v=q[:,1:]-WC;l=np.linalg.norm(v,axis=1,keepdims=True);q[:,1:]+=v/l*(0.6*sm(-6,-27,q[:,0]))[:,None];return q
    def rim(Q,kt=1.): # кант: наружный валик, подгиб внутрь и подкладка; kt — толщина
        na=97;t=np.linspace(-np.pi,np.pi,na);r0,_=ring(Q,-29.,na);r0=(np.roll(r0,1)+r0*2+np.roll(r0,-1))/4;r0[-1]=r0[0];pr=[(5.4,-.35),(4.9,.35),(4.2,.62),(1,.72),(-2.4,.66),(-3.7,.42),(-4.3,-.10),(-4.2,-.75),(-3.2,-1.25),(0,-1.7),(8,-2.6),(18,-4.6)];pr=[(a*(1+.35*(kt-1)) if a<4 else a,h*kt if h>0 else h) for a,h in pr];q=[];U=[];arc=np.r_[0,np.cumsum(np.abs(np.diff(t))*r0[:-1])]
        for x,h in pr:
            for j in range(na): r_=r0[j]+h;y=WC[0]+math.cos(t[j])*r_;z=WC[1]+math.sin(t[j])*r_;q.append((edge(y,z)+2.2+x,y,z));U.append((arc[j]/220,.02+.46*np.clip((x+6)/12,0,1)))
        q=np.array(q);f=np.array([k for i in range(len(pr)-1) for j in range(na-1) for a in [i*na+j] for k in((a,a+1,a+na),(a+1,a+na+1,a+na))]);v=np.arange(len(q));v[na-1::na]=np.arange(len(pr))*na;n_=np.cross(q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]);c_=q[f].mean(1)-np.r_[0,WC];c_[:,0]=0;o=(n_*c_)[:3*na*2].sum()
        if o<0:f=f[:,[0,2,1]]
        n_=normals(q,f,v);w=np.zeros((len(q),len(AB)));w[:,0]=1;w=wrist(w,q[:,0]);T=np.zeros((len(q),4));e=np.cross(np.array([1.,0,0]),n_);T[:,:3]=e/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-9);T[:,3]=1;return dict(P=q/1000,N=n_,T=T,I=f,uv=np.array(U),W=quant_w(w))
    for nm,cut in(('fullA',0),('cutA',1)):
        Q,n=body(cut);q_=flare(Q);n=normals(q_,I,d['v']);i_=I[(q_[I][:,:,0]>edge(q_[I][:,:,1],q_[I][:,:,2])).any(1)];w_=wrist(W.copy(),q_[:,0]);B.h['g'][nm]=B.geo(dict(P=q_/1000,N=n,T=d['T'],uv=uv,I=i_,W=quant_w(w_)))
        if not cut: B.h['g']['rim']=B.geo(rim(q_));QF=q_;pr_=[(x_,ring(QF,x_,65)[0].round(2).tolist()) for x_ in(-30.,-22.,-14.)];json.dump(dict(c=WC.tolist(),r=pr_),open(TMP+'/cuff.json','w'))
    # своя форма каждой перчатки: общая развёртка и веса, свои вершины и нормали; своя защита, кант и подгиб
    def over(nm,key,g): B.h['g'][key]=dict(B.h['g'][nm],**B.geo(dict(P=g[0]/1000,N=g[1],I=np.zeros((0,3),int))));B.h['g'][key]['ix']=B.h['g'][nm]['ix']
    for name in STY:
        if 'mesh' in STY[name]: continue
        cut='cut' in STY[name]['feat'];kd='cut' if cut else 'full';Q,n=body(cut,name);q_,w_,i_=under(Q);over(kd,kd+'_'+name,(q_,n));q_=flare(Q);over(kd+'A',kd+'A_'+name,(q_,normals(q_,I,d['v'])));B.h['g']['rim_'+name]=B.geo(rim(q_,dict(forge=.95,rime=1.5,field=.8,dunes=.8,watch=.8,rigger=1.2,wraps=1.6)[name]))
        if cut: B.h['g']['hem_'+name]=B.geo(hems(Q))
        g=guards(Top(Q,n)).get(name)
        if g: B.h['g']['guard_'+name]=B.geo(finish(g,wt_top))
        if name=='forge': # литые пластины на фалангах
            T_=Top(Q,n);pl=[]
            for f in FN[:4]:
                a_=ax[f];o_=JB[f][0]
                for q0,q1,w_ in((13.5,L[f][1]-8,6.2),(L[f][1]+6.5,L[f][2]-5.5,5.4)):
                    w_*=.9 if f=='pinky' else 1.;pt=lambda u,v:(o_[0]+a_[0]*u-a_[2]*v,o_[2]+a_[2]*u+a_[0]*v);m_=(q0+q1)/2;pl.append(shell(T_,[pt(q0+1.5,-w_*.8),pt(m_,-w_),pt(q1-2.5,-w_*.78),pt(q1+.6,0),pt(q1-2.5,w_*.78),pt(m_,w_),pt(q0+1.5,w_*.8),pt(q0-1.2,0)],[pt(q0+3.5,0),pt(q1-3.5,0)],BEV(1.0,.22),n=48))
            B.h['g']['plate_forge']=B.geo(finish(pl,wt_fing))
    Q,n=body(0);B.h['g']['strap']=B.geo(strap(flare(Q)));B.h['g']['hem']=B.geo(hems(body(1)[0]))
    # радиусы суставов в перчатке: по ним пальцы ложатся на предмет
    s,ph,r=fcoord(Q,JB);R={}
    for i,n_ in enumerate(FN): R[n_]=[round(float(np.median(r[(fw[:,i]>.6)&(np.abs(s[:,i]-min(l,L[n_][3]-4))<4)&(np.abs(ph[:,i])>2),i]))/1000,5) if ((fw[:,i]>.6)&(np.abs(s[:,i]-min(l,L[n_][3]-4))<4)).any() else .011 for l in L[n_]]
    for n_,r0 in zip(FN,(.0147,.0148,.0140,.0126,.0158)): R[n_][0]=r0
    B.h['r']=R;pal=Q[(np.abs(Q[:,0]-70)<12)&(np.abs(Q[:,2])<20)&(n[:,1]<-.5),1];B.h['palm']=round(float(-pal.mean())/1000,5);print('радиусы',R,'ладонь',B.h['palm']);B.save(OUT+'hand.bin');sys.exit()
# ================= рисование
SZ=int(os.environ.get('SZ',2048))
def paint(name):
    S=STY[name];MS=MESH(name);cut='cut' in S['feat'];wr='bands' in S['feat'];Q,n=body(cut);g=Paint(SZ,uv,I,Q,n,np.c_[P,fw,sculpt(MS,P,fw,N[:,1]),N[:,1]]);Pm=g.X[:,:3];fw_=g.X[:,3:8];ny0=g.X[:,9];SC=sculpt(MS,Pm.astype(float),fw_.astype(float),ny0.astype(float)).astype(F);dSC=SC-g.X[:,8];s,ph,r=fcoord(Pm);idx=np.arange(g.n);k=np.argmax(fw_,1);isf=fw_.max(1);x,y,z=Pm.T;ny=g.N[:,1]
    sf=s[idx,k];pf=ph[idx,k];rm=np.array([RM[n] for n in FN],F)[k];tf=pf*rm;Lf=np.array([L[n] for n in FN],F)[k];th=k==4;fz=sm(9,15,np.where(th,sf+4,sf))*(isf>.45);fing=fz>.5
    dors=np.where(fing,np.cos(pf),np.clip(ny*1.3,-1,1));cb=np.where(fing,ph[idx,k],0)
    col={a:srgb(S[a]) for a in('base','side','panel','palm','thread','pad','grip','logo','pipe','mark') if a in S};N3=lambda s_,o=4:fbm(Pm,s_,o)
    # координаты ткани: вдоль пальца или вдоль кисти
    ua=np.where(fing,tf,z+np.sign(z)*(10-y)*sm(8,26,np.abs(z)));va=np.where(fing,sf,x) # на боку кисти ткань продолжается вниз, а не растягивается
    def leather(i,sc=1.):
        q=g.uvmm[i]+noise(Pm[i],3)[:,None]*1.2;a,b,t=cells(q,.95*sc);a2,b2,_=cells(g.uvmm[i]+31,.62*sc);e=sm(0,.30*sc,b-a);e2=sm(0,.2*sc,b2-a2);return .11*e+.05*e2+.05*fbm(Pm[i],4,3),e*.7+e2*.3,t
    V38=fbm(Pm,38,4)-.5
    BD=bands(parts_(Pm.astype(float),fw_.astype(float),ny0.astype(float))) if wr else None
    def material(m,c,w): # рисует ткань с весом w: цвет, рельеф, шероховатость
        i=np.where(w>.004)[0]
        if not len(i): return
        p=Pm[i];u=ua[i];va_=va[i];v=V38[i];f=fbm(p,2.2,3)-.5;h=np.zeros(len(i),F);wi=w[i]
        if m=='knit': q=t_knit(u,va_);cc=c*(.62+.46*q+.35*v)[:,None];h=.15*q;r_=.93-.05*q
        elif m=='mesh': o=np.floor(va_/1.47);q=np.hypot(((u/1.7+(o%2)*.5)%1-.5)*1.7,(va_%1.47)-.735);hole=1-sm(.32,.52,q);kn=t_knit(u,va_,.85,.7);cc=c*(.72+.32*kn+.35*v)[:,None]*(1-.62*hole)[:,None];h=.12*kn-.34*hole;r_=.94+0*q;g.O[i]*=1-.4*hole*wi
        elif m=='weave': q=t_weave(u+.4*f,va_+.4*f,.58);cc=c*(.66+.5*q+.4*v)[:,None];h=.13*q;r_=.82-.12*q
        elif m=='shell': q=t_twill(u,va_,.42);cc=c*(.9+.12*q+.22*v)[:,None];h=.05*q+.10*(fbm(p,9,3)-.5);r_=.66+.1*v
        elif m=='suede': q=fbm(p,.55,3);cc=c*(.72+.42*q+.55*v+.25*f)[:,None];h=.13*(q-.5)+.08*f;r_=.95-.05*q
        elif m=='leather':
            h,e,t=leather(i,1.12 if name=='rigger' else 1.);pore=noise(p,.42);cc=c*(.78+.22*e+.10*t+.6*v+.2*f-.10*sm(.78,.92,pore))[:,None];h=h*(1.5 if name=='rigger' else 1.25)-.05*sm(.78,.92,pore);r_=(.50 if MS in('rigger','watch') else .58)-.15*e+.24*(fbm(p,14,3)-.5)+.06*t
        elif m=='gauze': # марля: крупная редкая нить, узелки, у каждого слоя свой оттенок и ворс по краям
            b=BD;U=b['u'][i];V_=b['v'][i];tone=_V[(b['id'][i].astype(int)*37)&4095]-.5;uu=U+.35*(fbm(p,3.,2)-.5);vv=V_+.35*(fbm(p+9,3.,2)-.5);q=t_weave(uu,vv,.98);yarn=noise(np.c_[uu/5.,vv/.98,b['id'][i]],1.);gap=1-sm(.10,.34,q);ed=b['e'][i];nx=b['n'][i];fr_=noise(np.c_[uu*2.2,vv*.4,b['id'][i]],1.);hem=np.exp(-((ed-.9)/.5)**2)
            cc=c*(.70+.34*q+.16*(yarn-.5)+.30*v+.16*tone-.24*gap)[:,None]*(1-.55*np.exp(-(nx/.75)**2)-.18*np.exp(-(nx/2.6)**2))[:,None]*(1+.10*hem)[:,None];cc=cc*np.array([1+.03,1.,1-.05*1],F)[None]**(tone*2)[:,None];h=.20*q+.05*(yarn-.5)-.10*gap+.16*hem*(.6+.8*fr_)-.18*np.exp(-(ed/.28)**2)*(fr_>.5);r_=.97-.04*q;g.O[i]*=1-.45*np.exp(-(nx/1.1)**2)*wi
        g.C[i]+=(cc-g.C[i])*wi[:,None];g.H[i]+=h*wi;g.R[i]+=(r_-g.R[i])*wi
    # --- основа: тыл, боковины, ладонь
    side_t=np.where(th,86,88)/57.3;sdp=np.where(fing,(np.abs(pf)-side_t)*rm,-np.arcsin(np.clip(ny,-1,1))*9.5) # >0 — ладонная сторона
    palmw=sm(-.12,.12,sdp);g.H[:]=0
    material(S['bm'],col['base'],np.ones(g.n,F));four=fing&~th;sdq=(np.abs(pf)-50/57.3)*rm;fw2=np.where(four,sm(-.12,.12,sdq)*(1-palmw),0)
    if 'pr' in S: # набивной рисунок поверх ткани: фактура нити остаётся
        kind,cc=S['pr'][:2];cs=[srgb(c) for c in cc];sh=(g.C/np.maximum(col['base'],.02)).mean(1,keepdims=True);w=np.ones(g.n,F);mixc=lambda a,b,t:a+(b-a)*t[:,None];q2=np.c_[ua,va].astype(F)
        if kind=='splinter': # угловатый камуфляж: крупные клинья и мелкие осколки
            sz=S['pr'][2];q3=np.c_[q2[:,0]*.8+q2[:,1]*.45,q2[:,1]*.55-q2[:,0]*.5]+np.where(fing,k*37.,0)[:,None];_,_,t=cells(q3.astype(F),sz);_,_,t2=cells((q3*np.array([1.,1.7],F)+71).astype(F),sz*.62);c=np.stack(cs)[np.minimum((t*len(cs)).astype(int),len(cs)-1)];c=np.where((t2>.76)[:,None],cs[-1],np.where((t2<.14)[:,None],cs[2],c))
        elif kind=='hex': # соты с редкими светлыми ячейками
            u_=q2[:,0]/5.2;v_=q2[:,1]/(5.2*.866);iv=np.floor(v_);iu=np.floor(u_+(iv%2)*.5);du=((u_+(iv%2)*.5)%1-.5);dv=(v_%1-.5)*.866;e=np.maximum(np.abs(du),np.abs(du)*.5+np.abs(dv)*.98);t=_V[(iu.astype(int)*31+iv.astype(int)*57)&4095];c=np.stack(cs)[np.where(t>.82,2,np.where(t<.35,1,0))];c=c*(1-.45*sm(.40,.47,e))[:,None];g.H-=.10*sm(.40,.47,e)
        elif kind=='bars': # косые полосы, у каждого пальца свой шаг
            t=(va*.8+np.abs(ua)*.55*np.where(fing,1,np.sign(z+1)*-.6))/26.+np.where(fing,.33,0);f=t%1;c=np.where((f<.24)[:,None],cs[1],np.where(((f>.30)&(f<.36))[:,None],cs[2],cs[0]))
        elif kind=='swirl': # камень с перетекающими жилами
            f=fbm(Pm+fbm(Pm+40,17,2)[:,None]*22,24,3);v_=.5+.5*np.sin(f*42);c=mixc(cs[0],cs[1],sm(.2,.8,v_));c=mixc(c,cs[2],sm(.93,.995,v_)*.9);c=mixc(c,cs[0]*.45,sm(.12,.0,v_))
        else: # перья-чешуйки с переходом цвета от запястья к пальцам
            pz=8.;v_=va/(pz*.62);iv=np.floor(v_);best=np.full(g.n,9.,F);tn=np.zeros(g.n,F)
            for dj in(1,0): # верхний ряд перекрывает нижний
                j=iv+dj;u_=ua/pz+(j%2)*.5;d_=np.hypot((u_%1-.5)*pz,(va-(j-.35)*pz*.62));m=(d_<pz*.60)&(best>8);best=np.where(m,d_,best);tn=np.where(m,j,tn)
            e=best/(pz*.60);tt=np.clip((x+8)/190,0,1);c=mixc(cs[0],cs[1],sm(.0,.65,tt)*np.ones(g.n,F));c=mixc(c,cs[2],sm(.80,.97,e)*.75);c=c*(1-.5*sm(.5,0,e))[:,None];g.H+=.22*np.clip(1-e,0,1)
        g.C[:]=np.clip(c*sh,0,1)

    if wr: palmw=palmw*0
    if not cut: material('knit' if S['bm'] in('knit','mesh') else S['bm'],col['side'],fw2)
    material(S['lm'],col['palm'],palmw)
    # --- складки
    long=np.where(fing,sf,x);fold=lambda sc,st,amp:amp*(1-np.abs(noise(np.c_[long/sc,(np.where(fing,tf,z)+7*N3(30,2))/st,np.where(fing,k*31.,7)],1.)*2-1)**.8)
    jn=np.zeros(g.n,F)
    for i in(1,2): jn=np.maximum(jn,np.exp(-((sf-Lf[:,i])/6.5)**2)*fing)
    fk=.25 if wr else 1.
    g.H+=fk*fold(3.4,17,.42)*(.25+.75*jn)*np.where(dors<0,1.,.55);web=np.exp(-((x-52)/26)**2-((z-26)/15)**2)*(~fing);g.H+=fk*fold(4.6,30,.7)*web;g.H+=fk*fold(4.2,40,.75)*np.exp(-((x+2)/14)**2)*(~fing);g.H+=fold(6.5,30,.28)*(~fing)
    # швы по бокам
    U_=np.where(fing,sf,x)
    if not wr:g.groove(sdp,.42,.42,.5)
    if wr:pass
    else: g.stitch(-sdp,U_,1.5,col['thread']*.8,mask=(sf<Lf[:,3]-3)|~fing) if 'cut' in S['feat'] or S['bm']=='leather' else g.stitch(sdp,U_,1.35,col['palm']*.55,mask=((sf<Lf[:,3]-2)|~fing).astype(F))
    if not cut: q=np.where(four,sdq,-9);g.groove(q,.32,.28,.4)
    # --- накладка: выкройка с подгибом и строчкой
    def patch(a,b,pts,m,c,h=.55,on=None,st=1.8,puff=0,smooth=True,thread=None,double=False):
        sd,u=poly_sd(a,b,pts,smooth=smooth,on=on)
        w=sm(-.12,.12,sd);H0=g.H*(1-.55*w);g.H=H0;material(m,c,w);g.H+=h*sm(-.05,.55,sd)+puff*sm(0,9,sd);g.groove(sd+.18,.30,.22,.5)
        if st: t=col['thread'] if thread is None else thread;g.stitch(sd,u,st,t);
        if double: g.stitch(sd,u,st+1.7,col['thread'] if thread is None else thread)
        return sd,u
    dor=(dors>.12);onh=dor&~fing;Kx=[a[0] for a in K0];Kz=[a[1] for a in K0]
    if 'sport' in S['feat']: # литая накладка на тыле с кантом, свои шевроны и молния; подушки на костяшках; полосы на пальцах
        def piped(a,b,pts,m,c,on,h=.7,puff=.7,pc=None,w=.75,smooth=True): # накладка с тонким контрастным кантом
            sd,u=patch(a,b,pts,m,c,h,on,st=0,puff=puff,smooth=smooth);t=np.clip(1-((sd-w*.9)/w)**2,0,1);wv=sm(0,.25,t);g.put(wv,col=(col['pipe'] if pc is None else pc)*(.92+.1*N3(2,2))[:,None],r=.5);g.H+=.42*t**.5;g.groove(sd-w*2.1,.3,.16,.35);return sd
        big=[(12,-15),(38,-25),(68,-36),(80,-37),(84,-28),(78,-22),(82,-11),(75,-1),(81,10),(76,21),(80,31),(75,41),(60,35),(38,24),(12,13)]
        sdB=piped(x,z,big,S['pm'],col['panel'],onh,smooth=False,h=.9)
        for i in range(3): a=Kz[i]*.5+Kz[i+1]*.5;sd,u=poly_sd(x,z,[(34,a*.60),(52,a*.76),(70,a*.92)],closed=False,on=onh&(sdB>3));g.groove(-sd,.7,.55,.35)
        for j in range(3): # шевроны у запястья
            q=x-(19+j*7.5)-np.abs(z+1)*.62;w=sm(-.1,.12,np.minimum(q,3.4-q))*sm(-.1,.12,sdB-3.0)*sm(-.1,.1,11.5-np.abs(z+1))*onh;g.put(w,col=col['mark'] if j!=1 else col['mark']*.55,r=.48);g.H+=.32*w
        sc_=3.6;zz_=[(0,1.2),(1.6,1.2),(.9,.15),(2.4,.15),(-.6,-2.6),(.15,-.75),(-1.2,-.75)];sd,_=poly_sd(x,z,[(58-b_*sc_,-1+a_*sc_-1.2) for a_,b_ in zz_],smooth=False,on=onh);w=sm(-.1,.12,sd)*onh;g.put(w,col=col['logo'],r=.42);g.H+=.35*w
        for i,nf in enumerate(FN[:4]):
            b,c=L[nf][1:3];w_=6.6 if i<3 else 5.6;on=fing&(k==i)&(np.abs(pf)<1.3)
            if MS in('field','rime'): a_=.88 if i==3 else 1.;piped(x-Kx[i],z-Kz[i],[(8,6*a_),(8,-6*a_),(2,-8.2*a_),(-9,-7*a_),(-12,0),(-9,7*a_),(2,8.2*a_)],S['pm'],col['panel']*1.1,onh|(fing&(k==i)),puff=1.1)
            piped(sf,tf,[(14,-w_),(b-9,-w_),(b-6.4,-w_*.45),(b-6.4,w_*.45),(b-9,w_),(14,w_),(11.5,0)],S['pm'],col['panel'],on,h=.7,puff=.8,smooth=False,w=.6)
            piped(sf,tf,[(b+7.5,-w_*.88),(c-6,-w_*.84),(c-4.6,0),(c-6,w_*.84),(b+7.5,w_*.88),(b+6,0)],S['pm'],col['panel'],on,h=.6,puff=.6,smooth=False,w=.55)
            m_=(14+b-7)/2;q=np.abs(sf-m_)-3.0;w=sm(-.1,.12,np.minimum(-q,1.0-np.abs(tf)))*on;g.put(w,col=col['mark'],r=.5);g.H+=.25*w
    if 'yoke' in S['feat']:
        patch(x,z,[(-40,-24),(6,-25),(34,-31),(70,-39),(86,-42),(94,-34),(90,-22),(92,-11),(88,0),(91,11),(87,22),(89,34),(84,44),(66,38),(40,30),(6,22),(-40,21)],S['pm'],col['panel'],.6,onh,double=True)
        patch(x,z,[(14,-9),(40,-13),(72,-17),(76,-4),(76,10),(70,22),(40,14),(14,8)],'mesh' if S['bm']!='leather' else 'leather',col['base'] if S['bm']!='leather' else col['base']*1.08,-.45,onh,st=0)
    if 'yoke2' in S['feat']:
        for sg,pts in((1,[(-40,3),(4,4),(30,8),(58,16),(84,24),(88,34),(84,45),(64,40),(38,31),(6,23),(-40,21)]),(-1,[(-40,-4),(4,-6),(34,-12),(66,-18),(86,-22),(92,-33),(86,-43),(68,-40),(34,-32),(6,-26),(-40,-24)])): patch(x,z,pts,S['pm'],col['panel'],.6,onh)
        for i in range(3): a=Kz[i]*.5+Kz[i+1]*.5;patch(x,z,[(26,a*.45-1.6),(58,a*.75-2.0),(74,a*.92-1.4),(74,a*.92+1.4),(58,a*.75+2.0),(26,a*.45+1.6)],'suede',col['pad'],.85,onh,st=0)
    if 'soft' in S['feat']: # мягкие подушки на костяшках и вставки вдоль пястья
        patch(x,z,[(-40,-24),(6,-25),(34,-31),(66,-38),(84,-41),(92,-33),(80,-24),(52,-17),(22,-12),(-40,-12)],S['pm'],col['panel'],.55,onh,double=True);patch(x,z,[(-40,12),(8,12),(34,18),(60,26),(86,30),(90,40),(84,46),(64,40),(38,31),(6,23),(-40,21)],S['pm'],col['panel'],.55,onh,double=True)
        for i in range(4): a_=.88 if i==3 else 1.;patch(x-Kx[i],z-Kz[i],[(8,5*a_),(9,-5*a_),(3,-8.4*a_),(-12,-8*a_),(-19,-5*a_),(-19,5*a_),(-12,8*a_),(3,8.4*a_)],S['pm'],col['panel']*1.12,.7,onh|(fing&(k==i)),puff=1.5,st=1.5)
        for i in range(3): a=Kz[i]*.5+Kz[i+1]*.5;sd,u=poly_sd(x,z,[(20,a*.5),(48,a*.72),(76,a*.94)],closed=False,on=onh);g.groove(-sd,.45,.5,.4)
        for i,nf in enumerate(FN[:4]):
            on=fing&(k==i)&(np.abs(pf)<1.35);b,c=L[nf][1:3];w_=6.4 if i<3 else 5.6;patch(sf,tf,[(15,-w_),(b-8,-w_),(b-6,0),(b-8,w_),(15,w_),(12,0)],S['pm'],col['panel']*1.08,.6,on,puff=.7,st=1.4);patch(sf,tf,[(b+7,-w_*.9),(c-6.5,-w_*.86),(c-5,0),(c-6.5,w_*.86),(b+7,w_*.9),(b+5.4,0)],S['pm'],col['panel']*1.08,.55,on,puff=.5,st=1.4)
    if 'tri' in S['feat']: # треугольный литой знак у запястья
        for q,c_,h_ in((0,col['panel']*1.5,.9),(2.2,col['pad'],.15)): sd,_=poly_sd(x,z,[(16,-9.5),(16,9.5),(42,0)],on=onh);w=sm(q-.15,q+.25,sd);g.put(w,col=c_,h=g.H*.3+h_+.0*w,r=.5)
    if 'quilt' in S['feat']: # стёганый утеплитель
        q=np.zeros(g.n,F);dd=np.minimum(np.abs(((z*.82+x*.5)/15)%1-.5),np.abs(((z*.82-x*.5)/15)%1-.5))*15*2;w=(onh&(x<88)).astype(F)*sm(.12,.4,dors);g.H+=w*1.1*(1-np.exp(-dd/3.2));g.groove(np.where(w>.5,dd,9),.4,.2,.3);g.stitch(np.where(w>.5,dd,99),(z-x)*.9,0,col['thread']*.8)
        patch(x,z,[(-40,-15),(2,-14),(18,-8),(22,0),(18,8),(2,13),(-40,14)],S['pm'],col['panel'],.7,onh)
        band=[(78,-43),(96,-41),(99,-27),(94,-22),(100,-11),(95,-1),(101,10),(96,22),(100,33),(93,43),(78,41),(82,24),(77,10),(81,-8),(76,-22)];sd,_=patch(x,z,band,S['pm'],col['panel'],.8,onh|(fing&~th&(sf<8)),st=0,puff=1.);t=np.clip(1-((sd-.8)/.7)**2,0,1);g.put(sm(0,.25,t),col=col['pipe'],r=.5);g.H+=.4*t**.5
        for i in range(4): w=sm(-.1,.15,np.minimum(1.1-np.abs(z-Kz[i]),5-np.abs(x-Kx[i]+8)))*onh;g.put(w,col=col['mark'],r=.5);g.H+=.3*w
    # клапан большого пальца
    t4=ph[:,4]*RM['thumb'];s4=s[:,4];tz=(fw_[:,4]>.35)
    if 'sport' in S['feat'] or 'quilt' in S['feat']:
        T4=[(2,-6.5),(24,-8.2),(43,-6.8),(50,-2.4),(50,2.4),(43,6.8),(24,8.2),(2,6.5),(-4,0)];sd,u=patch(s4,t4,T4,S['pm'],col['panel'],.7,tz&(np.abs(ph[:,4])<1.5),st=0,puff=.7,smooth=False);t=np.clip(1-((sd-.7)/.65)**2,0,1);g.put(sm(0,.25,t),col=col['pipe'],r=.5);g.H+=.4*t**.5
        for j in range(3): w=sm(-.1,.12,np.minimum(.9-np.abs(s4-20-j*5),4.6-np.abs(t4)))*tz*(np.abs(ph[:,4])<1.4);g.put(w,col=col['pad']*1.3,r=.5);g.H-=.45*w
        q0_,q1_=L['thumb'][1]+7,L['thumb'][2]-4
    elif not wr: patch(s4,t4,[(-14,-5),(6,-9),(26,-8.5),(44,-6.6),(54,-4.5),(56,0),(54,4.5),(44,6.6),(26,8.5),(6,9),(-14,6)],S['bm'],col['side'] if name!='forge' else col['panel'],.45,tz&(np.abs(ph[:,4])<1.5))
    # --- пальцы: накладки, подушечки, гармошка, колпачки
    for i,nf in enumerate(FN[:4]):
        on=fing&(k==i)&(np.abs(pf)<1.35);a,b,c,e=L[nf];rr=RM[nf]
        if 'strips' in S['feat']:
            patch(sf,tf,[(11,-6.2),(b-7.5,-6.4),(b-5.5,0),(b-7.5,6.4),(11,6.2),(8,0)],S['pm'],col['panel'],.55,on)
            if not cut: patch(sf,tf,[(b+6.5,-5.6),(c-6.5,-5.4),(c-5,0),(c-6.5,5.4),(b+6.5,5.6),(b+5,0)],S['pm'],col['panel'],.5,on)
        if 'fpads' in S['feat']: # литые подушечки с поперечными канавками
            for q0,q1,w in((14,b-7,6.6),(b+6.2,c-5.2,5.7)):
                sd,u=poly_sd(sf,tf,[(q0,-w),(q1-1,-w*.95),(q1+1,0),(q1-1,w*.95),(q0,w),(q0-1.6,0)],on=on);wv=sm(-.1,.15,sd);ribs_=np.exp(-((((sf-q0)/((q1-q0)/3.0))%1-.5)*((q1-q0)/3.0)/.55)**2)*sm(.8,2,sd);g.put(wv,col=col['pad']*(.9+.25*(N3(3,3)-.5))[:,None],h=g.H*.3+1.35*sm(-.05,.9,sd)-.75*ribs_+.02*noise(Pm,.3),r=.55+.18*N3(.8,2));g.groove(sd+.25,.35,.15,.5)
    if 'ribs' in S['feat']:
        for i in(1,2):
            q=(sf-Lf[:,i]);w=np.exp(-(q/(5.2 if i==1 else 4.2))**6)*sm(1.25,.95,np.abs(pf))*fing*(~th if i==1 else 1)
            if cut and i==2:w=w*0
            rb=t_rib(q,2.05);g.put(w*.98,col=col['side']*(.55+.6*rb)[:,None],h=.1+.55*rb,r=.86)
    if 'tips' in S['feat']:
        sdT=np.where(fing,sf-(Lf[:,2]+np.where(th,9,8.5)+1.8*np.cos(pf*2)),-99);w=sm(-.1,.15,sdT)*(1-palmw);g.H*=1-.5*w;material(S['pm'],col['palm'],w);g.H+=.45*sm(-.05,.5,sdT)*(1-palmw);g.groove(np.where(palmw<.5,sdT+.15,9),.3,.25,.5);g.stitch(np.where(palmw<.5,sdT,99),tf,1.5,col['thread'])
    # --- ладонь
    inp=(dors<-.1)&~fing
    if wr: pass
    elif S['lm']=='suede':
        patch(x,z,[(2,6),(16,28),(36,40),(52,42),(64,34),(58,20),(38,8),(16,1)],S['lm'],col['palm']*.78,.55,inp,puff=.9);patch(x,z,[(4,-6),(12,-25),(40,-36),(66,-42),(80,-38),(74,-27),(44,-17),(20,-7)],S['lm'],col['palm']*.78,.55,inp,puff=.9)
        patch(x,z,[(78,-42),(98,-44),(104,-28),(108,-8),(106,14),(102,38),(90,42),(84,24),(84,0),(80,-22)],S['lm'],col['palm']*.86,.5,inp,puff=.7)
    else:
        patch(x,z,[(0,3),(14,26),(34,38),(54,42),(72,40),(70,28),(54,18),(30,8)],S['lm'],col['palm']*.80,.55,inp,puff=.6);patch(x,z,[(66,-44),(100,-45),(107,-12),(107,16),(101,40),(84,43),(80,20),(74,-8)],S['lm'],col['palm']*.86,.5,inp,puff=.5)
    for pts in([(74,46),(70,20),(56,4),(30,0),(4,4)],[(92,44),(80,14),(74,-14),(78,-40)],[(86,22),(94,-4),(92,-26),(84,-44)]): # природные складки ладони
        sd,u=poly_sd(x,z,pts,closed=False,on=inp);w=inp*sm(0,8,u)*(.25 if wr else 1);dl=-sd;g.H-=w*(.55*np.exp(-(dl/.7)**2)-.25*np.exp(-((dl-1.8)/1.2)**2));g.C*=(1-.3*np.exp(-(dl/.8)**2)*w)[:,None]
    vent=fing&(dors<-.35)
    for i in(1,2): # сгибы пальцев
        for o_,a_ in((-1.3,.7),(1.2,.6),(3.4,.3)):
            q=sf-Lf[:,i]-o_+.35*np.sin(tf*.7+k);w=vent*sm(-.35,-.6,dors)*(.4 if wr else 1);g.H-=w*a_*.7*np.exp(-(q/.5)**2);g.C*=(1-.28*a_*np.exp(-(q/.6)**2)*w)[:,None]
    if 'grip' in S['feat']: # силиконовый рисунок на подушечках и ладони
        def dots(a,b,on,p,rad):
            u=a/p;v=b/(p*.866);iv=np.floor(v);du=((u+(iv%2)*.5)%1-.5)*p;dv=(v%1-.5)*p*.866;q=np.maximum(np.abs(dv),np.abs(du)*.866+np.abs(dv)*.5);w=(1-sm(rad-.18,rad+.05,q))*on;g.put(w,col=col['grip'],h=g.H+.28,r=.42)
        dots(sf,tf,(vent&(sf>Lf[:,2]+4)&(np.abs(np.abs(pf)-np.pi)<.95)).astype(F),2.5,.86);dots(x,z,((inp)&(x>84)&(x<103)&(np.abs(z)<38)).astype(F),3.1,1.05)
    if 'perf' in S['feat']:
        u=x/4.2;v=z/3.6;iv=np.floor(v);q=np.hypot(((u+(iv%2)*.5)%1-.5)*4.2,(v%1-.5)*3.6);sd,_=poly_sd(x,z,[(20,-7),(66,-13),(72,8),(66,17),(20,6)],on=onh);w=(1-sm(.42,.62,q))*(sd>1.4)*onh;g.H-=.6*w;g.C*=(1-.8*w)[:,None];g.O*=1-.6*w;g.R+=(.95-g.R)*w
    # знак: молния на тыле у запястья
    zz=[(0,1.2),(1.6,1.2),(.9,.15),(2.4,.15),(-.6,-2.6),(.15,-.75),(-1.2,-.75)];sc=2.7;cx,cz=(6,-1) if name not in('rime','field') else (7,0) if name=='rime' else (-22,-1);sd,_=poly_sd(x,z,[(cx-b*sc,cz+a*sc-1.2) for a,b in zz],smooth=False,on=onh);w=sm(-.1,.12,sd)*onh*(not wr)*('sport' not in S['feat']);g.put(w,col=col['logo'],h=g.H+.22,r=.5,m=.0 if MS!='watch' else .8)
    if wr: # узкий пластырь крест-накрест у запястья и пятна
        for c0,sl_ in((-6,.10),(1,-.16)): dt=4.4-np.abs(x-c0-sl_*z);w=sm(-.1,.15,dt);tq=t_weave(ua,va,.5);g.put(w,col=col['pad']*(.72+.30*tq+.5*V38)[:,None],h=g.H*.35+.45+.05*tq,r=.80);g.groove(dt+.2,.35,.2,.45)
        st=sm(.56,.74,fbm(Pm,19,4))*.5+sm(.60,.8,fbm(Pm+50,9,3))*.25;g.C+=(srgb('#6d5a43')*(.7+.4*N3(3,2))[:,None]-g.C)*(st*.55)[:,None]
    # объём, который не поместился в сетку, уходит в рельеф; впадины лепки темнее
    sk0=sm(np.array([CUT[n] for n in FN],F)[k]-1.6,np.array([CUT[n] for n in FN],F)[k]-.4,sf)*fing if cut else 0;g.H+=np.clip(dSC,-1.2,1.2)*(1-sk0);G2=g.grid(SC);lo2=np.clip(-(G2-box(G2,g.pm,max(2,int(3.2/g.mm))))[g.k]*1.05,0,1)*(1-sk0);g.C*=(1-.42*lo2)[:,None];g.O*=1-.55*lo2
    # --- голые пальцы у обрезанных перчаток
    sk=np.zeros(g.n,F)
    if cut:
        c=np.array([CUT[n] for n in FN],F)[k];sk=sm(c-.4,c+.1,sf)*fing;nm=N3(26,4)-.5;f=N3(1.1,3);base=srgb('#b98468');red=srgb('#a75a45');tipr=sm(Lf[:,3]-16,Lf[:,3],sf)*.35+jn*.35*(dors>0);cc=base*(.86+.5*nm+.16*f)[:,None];cc=cc+(red-cc)*np.clip(tipr+.25*(N3(9,3)-.45),0,.6)[:,None];h=.05*N3(.8,3)
        for o_ in(-3.1,-1.7,-.5,.7,2.0,3.3): h=h-.20*np.exp(-((sf-Lf[:,2]-o_-.25*np.sin(tf*1.3+o_))/.32)**2)*np.exp(-(tf/5.5)**2)*(dors>0);
        fp=(dors<-.2);h=h+np.where(fp&(sf>Lf[:,3]-17),.045*np.sin(np.hypot((sf-Lf[:,3]+9)*1.05,(np.abs(pf)-np.pi)*rm)*2*np.pi/.55+N3(5,2)*3),0)
        for i in(1,2):
            for o_ in(-.8,.9): q=sf-Lf[:,i]-o_;w=fp*np.exp(-(q/.45)**2);h=h-.35*w;cc=cc*(1-.25*w)[:,None]
        nl=np.where(th,14.5,11.5);nw=np.where(th,6.6,np.where(k==3,4.4,5.3));a=(sf-(Lf[:,3]-nl*.52+.6))/(nl*.5);b=pf*np.clip(r[idx,k],4.5,12)/nw;q=(np.abs(a)**3.2+np.abs(b)**2.6)**(1/2.8);w=(1-sm(.93,1.0,q))*(dors>0);nc=srgb('#d5a18c')*(1+.12*b*0)[...,None] if False else srgb('#cf9a84')*np.ones((g.n,1),F);lun=sm(-.62,-.8,a);white=sm(.80,.86,a);nc=nc+(srgb('#e2beae')-nc)*lun[:,None]*.6;nc=nc+(srgb('#e6d9c9')-nc)*white[:,None]*.85
        h=h-.35*np.exp(-((q-1.04)/.06)**2)*(dors>0)*(a<.75);cc=cc*(1-.22*np.exp(-((q-1.05)/.07)**2)*(dors>0))[:,None];h=h*(1-w)+w*(.28*(1-b*b*.4)+.012*np.sin(b*70));cc=cc+(nc-cc)*w[:,None];rr_=.52+.14*(f-.5)-.22*w;dirt=N3(6,4);cc=cc*(1-.10*sm(.45,.8,dirt)*(1-w))[:,None]
        g.put(sk,col=cc,h=h,r=rr_);g.O=g.O*(1-sk)+sk
    # --- затенение, потёртости, грязь
    ao=read(TMP+'/hand_ao.png');yy=(g.k[0]*ao.shape[0]//SZ).clip(0,ao.shape[0]-1);xx=(g.k[1]*ao.shape[1]//SZ).clip(0,ao.shape[1]-1);A=np.clip(ao[yy,xx],0,1);cv=g.cavity(max(1,SZ//410));cv2=g.cavity(SZ//102);ed=np.clip(cv*1.6,0,1)*(1-sk);lo_=np.clip(-cv2*1.3,0,1)
    WR=1. if name in('rigger','wraps') else .4;wear=sm(.42,.75,N3(16,4))*(1-sk)*WR;hi=np.clip(col['base'].mean()+.35,0,1)
    if S['pm']=='leather': g.C+=(g.C*1.55+.05-g.C)*(ed*(.35*WR+.65*wear))[:,None]
    else: g.C+=(g.C*1.25+.03-g.C)*(ed*wear)[:,None]
    g.C*=(1-.42*lo_)[:,None];tipd=sm(Lf[:,2]+4,Lf[:,3],sf)*fing*(1-sk);dirt=np.clip(sm(.45,.8,N3(24,5))*.30+tipd*.25*(dors<.4),0,.5)*WR;dc=srgb('#4d463c') if S['base'][1]>'7' else g.C*.6+.03;dirt=dirt*(.8 if wr else 1);g.C+=(dc-g.C)*(dirt*(1-sk*.7))[:,None];g.R=np.clip(g.R+.08*dirt-.10*ed*wear*(S['pm']=='leather'),.2,1)
    g.C*=(.72+.28*A)[:,None];g.O*=np.clip(1-.8*np.clip(-cv,0,1),.35,1);g.C=np.clip(g.C,0,1);g.save((OUT if SZ==2048 else TMP+'/pv_')+name,ao=np.clip(A*1.05,0,1));print(name,'мм/точка',round(g.mm,3),'рельеф',g.H.min().round(2),g.H.max().round(2))
def strap_tex(): # общая лента: кордура, крючки липучки по краю, строчка, литой язычок; цвет задаёт игра
    H,W_=512,1024;yy,xx=np.mgrid[0:H,0:W_].astype(F);u=xx/W_*220;v=(1-(yy+.5)/H)*2;tab=v>1;vv=np.where(tab,(v-1.02)/.46*.5,(v-.02)/.46*.5);vv=(np.where(tab,(v-1.04)/.92,(v-.04)/.92))*22;uv_=np.array([[0,0],[1,0],[1,1],[0,1]]);sc=220
    g=Paint.__new__(Paint);g.size=H;h=np.zeros((H,W_),F);rib=t_weave(u,vv,.9);h=.16*rib;C=np.repeat((.62+.42*rib)[...,None],3,2);R=.86-.1*rib;P3=np.stack([u,vv,tab*9.],2).reshape(-1,3);nz=fbm(P3,14,4).reshape(H,W_);C*=(.8+.4*nz)[...,None]
    e=np.minimum(vv,22-vv);d=e-1.7;t=np.clip(1-(d/.36)**2,0,1)**.5*np.clip(1-((((u/2.4)%1)-.5)/.33)**6,0,1);h+=.24*t-.12*np.exp(-(d/.9)**2);C=C*(1-.3*np.exp(-(d/.9)**2)*(1-t))[...,None]+(1.15-C)*t[...,None]*.8;h+=.35*(1-sm(0,.9,e))*0
    # литая накладка на язычке
    a=np.abs(u-43)-15;b=np.abs(vv-11)-6.2;sd=-(np.hypot(np.maximum(a+2,0),np.maximum(b+2,0))+np.minimum(np.maximum(a,b),0)*(1)-2);sd=np.where(tab,sd,-9);w=sm(-.1,.2,sd);bars=np.clip(np.cos((u-43)/3.1*2*np.pi)*3,-1,1)*.5+.5;gr=np.clip(-(np.abs(vv-11)-4.2),0,1)*(np.abs(u-43)>6);hp=.9*sm(0,.8,sd)-.35*bars*np.clip(gr,0,1);zz=np.array([(0,1.2),(1.6,1.2),(.9,.15),(2.4,.15),(-.6,-2.6),(.15,-.75),(-1.2,-.75)])*1.5;q,_=poly_sd(u.ravel(),vv.ravel(),[(43+a_-1,11+b_+1) for a_,b_ in zz],smooth=False);hp=hp+.25*sm(-.1,.15,q.reshape(H,W_));h=h*(1-w)+hp*w;C=C*(1-w[...,None])+w[...,None]*(.42+.9*sm(-.1,.15,q.reshape(H,W_))[...,None]);R=R*(1-w)+.5*w
    mx=220/W_;my=2*22/.92/H;gx=np.gradient(h,axis=1)/mx;gy=np.gradient(h,axis=0)/my;n=np.stack([-gx,gy,np.ones_like(h)],2);n/=np.linalg.norm(n,axis=2,keepdims=True);write(OUT+'strap_c.webp',np.clip(C*.8,0,1),86);write(OUT+'strap_n.webp',n*.5+.5,92);write(OUT+'strap_o.webp',np.stack([np.clip(.7+h*.5,0,1),R,h*0],2),80)
strap_tex() if WHAT=='strap' else paint(WHAT)
