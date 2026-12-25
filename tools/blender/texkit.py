# Рисование материалов прямо в координатах модели: каждая точка текстуры знает своё место на поверхности (мм).
import numpy as np,subprocess,json,os,math
F=np.float32
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def srgb(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],F)
def lin(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def raster(uv,I,A,size): # треугольники развёртки → поля атрибутов
    n=A.shape[1];out=np.zeros((size,size,n),F);mask=np.zeros((size,size),bool);U=uv*size;U=np.c_[U[:,0],size-U[:,1]]-.5
    for t in I:
        a,b,c=U[t];d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-9: continue
        x0=max(int(math.floor(min(a[0],b[0],c[0]))),0);x1=min(int(math.ceil(max(a[0],b[0],c[0]))),size-1);y0=max(int(math.floor(min(a[1],b[1],c[1]))),0);y1=min(int(math.ceil(max(a[1],b[1],c[1]))),size-1)
        if x1<x0 or y1<y0: continue
        X=np.arange(x0,x1+1);Y=np.arange(y0,y1+1)[:,None];w1=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/d;w2=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/d;w0=1-w1-w2;m=(w0>=-.02)&(w1>=-.02)&(w2>=-.02)
        if not m.any(): continue
        q=w0[...,None]*A[t[0]]+w1[...,None]*A[t[1]]+w2[...,None]*A[t[2]];out[y0:y1+1,x0:x1+1][m]=q[m];mask[y0:y1+1,x0:x1+1]|=m
    return out,mask
def dilate(img,mask,it=14):
    img=img.copy();m=mask.copy()
    for _ in range(it):
        s=np.zeros_like(img);c=np.zeros(m.shape,F)
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
            r=np.roll(m,(dy,dx),(0,1));s+=np.roll(img,(dy,dx),(0,1))*r[...,None];c+=r
        k=(~m)&(c>0);img[k]=s[k]/c[k][:,None];m|=k
    return img,m
def box(a,m,r,it=2): # размытие с учётом маски
    from numpy import cumsum
    def b1(x,ax):
        p=[(0,0)]*x.ndim;p[ax]=(r+1,r);y=np.cumsum(np.pad(x,p),axis=ax,dtype=np.float64);n=x.shape[ax];hi=np.take(y,np.arange(2*r+1,n+2*r+1),ax);lo=np.take(y,np.arange(0,n),ax);return hi-lo
    v=np.where(m,a,0);w=m.astype(F)
    for _ in range(it):
        v=b1(b1(v,0),1);w=b1(b1(w,0),1);k=np.maximum(w,1e-6);v=np.where(m,v/k,0);w=m.astype(F)
    return v.astype(F)
# ---------- шум
_P=np.random.default_rng(7).permutation(4096).astype(np.int32);_V=np.random.default_rng(9).random(4096).astype(F)
def _h(i,j,k): return _V[_P[(_P[(_P[i&4095]+j)&4095]+k)&4095]]
def noise(p,s=1.): # значение 0..1 в точках p[N,3], шаг решётки s мм
    q=p/s;i=np.floor(q).astype(np.int32);f=(q-i).astype(F);f=f*f*(3-2*f);x,y,z=i.T;a,b,c=f.T
    def l(u,v,t): return u+(v-u)*t
    return l(l(l(_h(x,y,z),_h(x+1,y,z),a),l(_h(x,y+1,z),_h(x+1,y+1,z),a),b),l(l(_h(x,y,z+1),_h(x+1,y,z+1),a),l(_h(x,y+1,z+1),_h(x+1,y+1,z+1),a),b),c)
def fbm(p,s,o=4,g=.5):
    r=0;a=1;t=0
    for k in range(o): r=r+a*noise(p+k*17.3,s/2**k);t+=a;a*=g
    return r/t
def cells(p,s): # расстояния до двух ближайших центров ячеек (плоские координаты N×2)
    q=p/s;i=np.floor(q).astype(np.int32);d1=np.full(len(p),9,F);d2=np.full(len(p),9,F);idv=np.zeros(len(p),F)
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            cx=i[:,0]+dx;cy=i[:,1]+dy;px=cx+_h(cx,cy,np.int32(3));py=cy+_h(cx,cy,np.int32(11));d=np.hypot(px-q[:,0],py-q[:,1]).astype(F);n=d<d1;d2=np.where(n,d1,np.minimum(d2,d));idv=np.where(n,_h(cx,cy,np.int32(29)),idv);d1=np.minimum(d1,d)
    return d1*s,d2*s,idv
# ---------- плоские выкройки
def smooth_poly(pts,n=10,closed=True): # сглаженный контур (Чайкин)
    p=np.asarray(pts,float)
    for _ in range(3):
        q=np.roll(p,-1,0)
        if closed: p=np.stack([p*.75+q*.25,p*.25+q*.75],1).reshape(-1,2)
        else: a=p[:-1]*.75+p[1:]*.25;b=p[:-1]*.25+p[1:]*.75;p=np.r_[p[:1],np.stack([a,b],1).reshape(-1,2),p[-1:]]
    return p
def poly_sd(a,b,pts,pad=5,smooth=True,closed=True,on=None): # >0 внутри, мм; второй результат — путь вдоль контура
    p=smooth_poly(pts,closed=closed) if smooth else np.asarray(pts,float);sd=np.full(a.shape,-99,F);u=np.zeros(a.shape,F);lo=p.min(0)-pad;hi=p.max(0)+pad;k=(a>lo[0])&(a<hi[0])&(b>lo[1])&(b<hi[1]);k=np.where(k if on is None else k&on)[0]
    if not len(k): return sd,u
    x=a[k].astype(F);y=b[k].astype(F);n=len(p);m=n if closed else n-1;p1=np.roll(p,-1,0)[:m].astype(F);p0=p[:m].astype(F);e=p1-p0;L=np.maximum(np.hypot(e[:,0],e[:,1]),1e-6);ac=np.r_[0,np.cumsum(L)[:-1]].astype(F)
    # сетка 1 мм: в каждой клетке кандидаты — три ближайших отрезка; внутренность — по клеткам и знаку
    gx=np.arange(lo[0]-1,hi[0]+2,1.,F);gy=np.arange(lo[1]-1,hi[1]+2,1.,F);G=np.stack(np.meshgrid(gx,gy,indexing='ij'),2).reshape(-1,1,2);tt=np.clip(((G-p0)*e).sum(2)/L**2,0,1);D=np.linalg.norm(G-p0-tt[...,None]*e,axis=2);c3=np.argpartition(D,min(3,m-1),axis=1)[:,:4]
    ci=np.clip(np.round(x-gx[0]),0,len(gx)-1).astype(int)*len(gy)+np.clip(np.round(y-gy[0]),0,len(gy)-1).astype(int);best=np.full(len(k),1e9,F);bu=np.zeros(len(k),F);sg=np.zeros(len(k),F)
    ar=.5*np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1])
    for j in range(c3.shape[1]):
        i=c3[ci,j];dx=x-p0[i,0];dy=y-p0[i,1];ex=e[i,0];ey=e[i,1];tq=np.clip((dx*ex+dy*ey)/L[i]**2,0,1);d=(dx-tq*ex)**2+(dy-tq*ey)**2;q=d<best-1e-7;best=np.where(q,d,best);bu=np.where(q,ac[i]+tq*L[i],bu);sg=np.where(q,ex*dy-ey*dx,sg)
    r=np.sqrt(best)
    if closed:
        gi=np.zeros(len(G),bool);X=G[:,0,0];Y=G[:,0,1]
        for i in range(m): gi^=((p0[i,1]>Y)!=(p1[i,1]>Y))&(X<(p1[i,0]-p0[i,0])*(Y-p0[i,1])/((p1[i,1]-p0[i,1]) or 1e-9)+p0[i,0])
        ins=np.where(r>.8,gi[ci],(sg>0)==(ar>0));sd[k]=np.where(ins,r,-r)
    else: sd[k]=-r
    u[k]=bu;return sd,u
# ---------- микрорельеф тканей и кожи: высота 0..1 по координатам в мм
def t_knit(u,v,w=1.15,h=.95): # лицевая гладь: столбики из «галочек»
    x=(u/w)%1;s=np.where(x<.5,x*2,2-x*2);y=(v/h+s*.55)%1;c=np.where(x<.5,(x-.25)*4,(x-.75)*4);return np.clip(1-c*c,0,1)**.5*(.45+.55*np.clip(1-((y-.5)*2.3)**2,0,1)**.5)
def t_weave(u,v,w=.62): # полотняное переплетение (кордура)
    a=u/w;b=v/w;ia=np.floor(a);ib=np.floor(b);x=(a-ia)*2-1;y=(b-ib)*2-1;o=((ia+ib)%2)<.5;p=np.clip(1-y*y,0,1)**.5*(.55+.45*np.cos(x*1.35));q=np.clip(1-x*x,0,1)**.5*(.55+.45*np.cos(y*1.35));return np.where(o,p,q)
def t_twill(u,v,w=.55): a=(u+v)/w;return .5+.5*np.sin(a*2*np.pi)*(.7+.3*np.sin((u-v)/w*1.2*np.pi))
def t_rib(u,w=1.9): return np.clip(np.cos(u/w*2*np.pi)*.62+.38,0,1)**.8
class Paint:
    def __init__(s,size,uv,I,P,N,extra=None): # P в мм
        s.size=size;A=np.c_[P,N] if extra is None else np.c_[P,N,extra];f,m=raster(uv,I,A.astype(F),size);f,s.pm=dilate(f,m,3);s.m0=m;s.k=np.where(s.pm);v=f[s.k];s.P=v[:,:3];n=v[:,3:6];s.N=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6);s.X=v[:,6:]
        s.n=len(v);s.H=np.zeros(s.n,F);s.C=np.zeros((s.n,3),F);s.R=np.full(s.n,.8,F);s.M=np.zeros(s.n,F);s.O=np.ones(s.n,F)
        # масштаб: мм на точку текстуры
        g=np.full((size,size,3),np.nan,F);g[s.k]=s.P;d=np.linalg.norm(g[:,1:]-g[:,:-1],axis=2);s.mm=float(np.nanmedian(d));s.uvmm=np.c_[s.k[1],s.k[0]].astype(F)*s.mm
    def put(s,w,col=None,h=None,r=None,m=None,add=0): # w — покрытие 0..1
        if col is not None: s.C+=(col-s.C)*w[:,None]
        if h is not None: s.H+=(h-s.H)*w
        if not np.isscalar(add) or add: s.H+=add*w
        if r is not None: s.R+=(r-s.R)*w
        if m is not None: s.M+=(m-s.M)*w
    def groove(s,d,w=.5,depth=.35,dark=.45): g=np.exp(-(d/w)**2);s.H-=depth*g;s.C*=(1-dark*g)[:,None];s.O*=1-.45*np.exp(-(d/(w*1.8))**2)
    def stitch(s,sd,u,at=1.7,col=None,L=2.3,gap=.62,w=.34,h=.22,mask=None): # строчка на расстоянии at от края
        d=sd-at;x=(u/L)%1;c=np.clip(1-((x-.5)/(gap/2+.02))**6,0,1);t=np.clip(1-(d/w)**2,0,1)**.5*c
        if mask is not None:t=t*mask
        s.H-=(.10*np.exp(-(d/(w*2.6))**2)*(1 if mask is None else mask));s.H+=h*t
        if col is not None:k=np.clip(t*1.6,0,1);s.C+=(col*(.8+.2*np.sin(d/w*6+x*30))[:,None]-s.C)*k[:,None];s.R+=(.62-s.R)*k
        s.C*=(1-.28*np.exp(-(d/(w*2.2))**2)*(1-t)*(1 if mask is None else mask))[:,None]
    def grid(s,a,fill=0.): g=np.full((s.size,s.size)+a.shape[1:],fill,F);g[s.k]=a;return g
    def normal(s,strength=1.): # высота в мм → нормаль в касательном пространстве
        H=s.grid(s.H);m=s.pm
        def d(ax):
            f=np.roll(H,-1,ax);b=np.roll(H,1,ax);mf=np.roll(m,-1,ax);mb=np.roll(m,1,ax);return np.where(mf&mb,(f-b)/2,np.where(mf,f-H,np.where(mb,H-b,0)))
        gx=d(1)/s.mm*strength;gy=d(0)/s.mm*strength;n=np.stack([-gx,gy,np.ones_like(gx)],2);n/=np.linalg.norm(n,axis=2,keepdims=True);return n
    def cavity(s,r,k=1.): H=s.grid(s.H);return ((H-box(H,s.pm,r))[s.k])*k
    def save(s,base,q=(88,93,86),ao=None,strength=1.,down=1):
        n,_=dilate(s.normal(strength),s.m0,16);c,_=dilate(s.grid(s.C),s.m0,16);o=s.O if ao is None else s.O*ao;orm,_=dilate(s.grid(np.c_[o,s.R,s.M]),s.m0,16)
        for t,im,qq,dn in(('c',c,q[0],1),('n',n*.5+.5,q[1],1),('o',orm,q[2],2)): write(base+'_'+t+'.webp',im,qq,down*dn)
def write(path,im,q=90,down=1):
    if down>1: h,w,c=im.shape;im=im[:h//down*down,:w//down*down].reshape(h//down,down,w//down,down,c).mean((1,3))
    a=(np.clip(im,0,1)*255+.5).astype(np.uint8);os.makedirs(os.path.dirname(path),exist_ok=True);h,w=a.shape[:2]
    subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-i','-','-c:v','libwebp','-quality',str(q),'-compression_level','5',path],input=a.tobytes(),check=True)
def read(path,ch=1):
    p=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',path],capture_output=True,text=True).stdout.strip().split(',');w,h=int(p[0]),int(p[1]);r=subprocess.run(['ffmpeg','-v','error','-i',path,'-f','rawvideo','-pix_fmt','gray' if ch==1 else 'rgb24','-'],capture_output=True).stdout
    a=np.frombuffer(r,np.uint8).reshape(h,w,ch).astype(F)/255;return a[...,0] if ch==1 else a
