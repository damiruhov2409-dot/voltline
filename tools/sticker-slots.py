# Места под наклейки: ровные участки на левой и правой стороне каждого оружия.  python tools/sticker-slots.py → shared/slots.js
import json,struct,glob,os,sys
import numpy as np
OK={'body':1.,'alt':.92,'wood':.8,'metal':.95,'light':.85}
T={'b':np.int8,'B':np.uint8,'h':np.int16,'H':np.uint16,'I':np.uint32,'f':np.float32};rng=np.random.default_rng(5);out={}
def box(a,r):
    c=np.pad(np.cumsum(np.cumsum(a,0),1),((1,0),(1,0)));H,W=a.shape;o=np.zeros_like(a,float);k=2*r+1
    if H>k and W>k:o[r:H-r-1+0 or None,r:W-r-1 or None][:H-k,:W-k]=(c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k])[:H-k,:W-k]/k/k
    return o
for f in sorted(glob.glob('public/assets/guns/*.bin')):
    b=open(f,'rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);g=lambda q:np.frombuffer(b,T[q[1]],q[2],4+n+q[0]);tri=[];tag=[]
    for d in h['parts']:
        P=g(d['p']).reshape(-1,3)*d['q'];I=g(d['ix']).reshape(-1,3);tri.append(P[I]);tag.append(np.full(len(I),0 if d['role'] not in OK or d['part'] in('mag','bolt','cyl','hammer','spent','rnd','belt','shell','bl') else list(OK).index(d['role'])+1))
    V=np.concatenate(tri);G=np.concatenate(tag);lo=V.min((0,1));hi=V.max((0,1));S=1000;W=int((hi[0]-lo[0])*S)+4;H=int((hi[1]-lo[1])*S)+4;N=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);A=np.linalg.norm(N,axis=1)+1e-12;nz=N[:,2]/A;res={}
    for s in(-1,1):
        k=np.where(nz*s>.05)[0];c=np.ceil(A[k]/2*abs(nz[k])*S*S*5).astype(int)+2;t=np.repeat(k,c);u=rng.random((len(t),2));m=u.sum(1)>1;u[m]=1-u[m];p=V[t,0]+(V[t,1]-V[t,0])*u[:,:1]+(V[t,2]-V[t,0])*u[:,1:]
        x=((p[:,0]-lo[0])*S).astype(int)+1;y=((p[:,1]-lo[1])*S).astype(int)+1;z=p[:,2]*s;i=y*W+x;o=np.lexsort((z,i));i=i[o];last=np.r_[i[1:]!=i[:-1],True];q=i[last];t=t[o][last];z=z[o][last]
        D=np.full(H*W,np.nan);R=np.zeros(H*W,int);F=np.zeros(H*W);D[q]=z;R[q]=G[t];F[q]=nz[t]*s;D=D.reshape(H,W);R=R.reshape(H,W);F=F.reshape(H,W)
        good=((R>0)&(F>.86)).astype(float);wt=np.r_[0,list(OK.values())][R]*good;res[s]=(good,np.nan_to_num(D)*S,wt)
    L=(hi[0]-lo[0]);rm=26 if L>.45 else 20 if L>.3 else 15;best=None
    def pick(s,r,near=None):
        good,D,wt=res[s];c=box(good,r);m=box(D*good,r)/np.maximum(c,.01);v=box(D*D*good,r)/np.maximum(c,.01)-m*m;sc=np.where(c>.93,box(wt,r)*c-np.sqrt(np.maximum(v,0))*.16,0);l=[]
        X=np.arange(sc.shape[1])/sc.shape[1];sc=sc*(1.08-.25*np.maximum(0,X-.55)) # ближе к глазу — виднее
        for _ in range(4):
            j=np.unravel_index(np.argmax(sc),sc.shape)
            if sc[j]<.45:return None
            l.append((j[1],j[0]));y0,x0=j;d=2*r+3;sc=sc.copy();sc[max(0,y0-d):y0+d+1,max(0,x0-d):x0+d+1]=0
        return sorted(l)
    a={}
    for s in(-1,1):
        for r in range(rm,5,-1):
            l=pick(s,r)
            if l:a[s]=(r,l);break
    r=min(a[-1][0],a[1][0]);l1=pick(-1,r) or a[-1][1];l2=pick(1,r) or a[1][1];w=lambda l:[[round(float((x-1)/S+lo[0]),4),round(float((y-1)/S+lo[1]),4)] for x,y in l]
    out[h['id']]=[round(r/S*1.12,4),[p+q for p,q in zip(w(l1),w(l2))]];print(h['id'],'радиус',r,'мм',out[h['id']][1],flush=True)
open('shared/slots.js','w',encoding='utf8',newline='\n').write('// Собрано tools/sticker-slots.py: [половина стороны наклейки, [[x, y слева, x, y справа] ×4]] в метрах, от заднего места к переднему\nexport const SLOT='+json.dumps(out).replace('"','').replace(' ','')+';\n')
