# Восемь агентов. blender -b --factory-startup -P tools/blender/agents.py -- <папка> <имя> [cloth|look|full] [куда]
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
import agwear as A
from agwear import *
TMP,ID,MODE=args()[:3];OUT=args()[3] if len(args())>3 else '';A.TMP=TMP;reset();SEX='f' if ID=='raven' else 'm';B=Body(f'{TMP}/body_{SEX}.npz');sk=Skel(f'{TMP}/bones.json');M=sk.sk['mid']
# одежда: ключ, припуски
WEAR=dict(nomad=(dict(ease=.016,arm=.026,body=.024,hem=.86,slack=1.07,bend=2.6),dict(leg=.034,slack=1.06)),raven=(dict(ease=.010,arm=.014,body=.012,hem=.88,slack=1.05),dict(leg=.016,slack=1.045)),frost=(dict(ease=.030,arm=.024,body=.030,hem=.66,slack=1.05,bend=6),dict(leg=.034,slack=1.05,bend=5)),sentinel=(dict(ease=.012,arm=.018,body=.012,hem=.90,slack=1.05),dict(leg=.026)),
  breach=(dict(ease=.018,arm=.026,body=.026,hem=.90,slack=1.07,bend=4),dict(leg=.034,slack=1.06,bend=4)),vanguard=(dict(ease=.012,arm=.018,body=.012,hem=.90),dict(leg=.026)),ghost=(dict(ease=.013,arm=.018,body=.016,hem=.84,slack=1.06,bend=2.4),dict(leg=.022,slack=1.05)),phantom=(dict(ease=.007,arm=.006,body=.005,hem=.90,slack=1.03,bend=2),dict(leg=.008,slack=1.03,bend=2)))
j=jacket(B,sk,ID+'_j',**WEAR[ID][0]) if MODE!='pants' else None
p=pants(B,sk,ID+'_p',**WEAR[ID][1]) if MODE!='jacket' else None
if MODE in('jacket','pants'): sys.exit()
JB=(unlbs(j[0],j[1],M),j[2]);PB=(unlbs(p[0],p[1],M),p[2]);k=Kit(B,sk,[JB,PB]);C=k.C
if ID=='frost': # стёжка парки: валики по высоте и вдоль рукава
    o=mesh('q',*JB);N=vnor(o);P=lap(JB[0],edges_of(JB[1]),np.where(np.abs(JB[0][:,0])<.62,1.,0),10,.5,0);bpy.data.objects.remove(o);x=np.abs(P[:,0]);c=np.where(x>.22,x/.062,P[:,2]/.062);f=np.abs(np.sin(c*math.pi))**.55;w=sm(.66,.69,P[:,2])*sm(.725,.70,x);JB=(P+N*((f-.55)*.017*w)[:,None],JB[1]);j=(lbs(JB[0],j[1],M),j[1],j[2])
garment(k,*j,M,'cloth',10500 if ID in('nomad','frost') else 8600,CH_J);garment(k,*p,M,'pants',6200,CH_P)
def head(tris=7600,cut=1.50,morph=None): # голова с шеей и глазами
    q=(B.P[:,2]>cut-.02)&((np.hypot(B.P[:,0],B.P[:,1]-YC+.01)<.078)|(B.P[:,2]>1.575));mp=-np.ones(len(B.P),int);F=[f for f in B.polys if all(q[i] for i in f)];u=np.unique(np.array([i for f in F for i in f]));mp[u]=np.arange(len(u));d=np.load(f'{TMP}/body_{SEX}.npz',allow_pickle=True);P=B.P[u];HP=d['HP'];ey=B.eye.copy()
    if morph: P=morph(P);HP=morph(HP);c=ey.mean(1,keepdims=True);ey=ey-c+morph(c[:,0])[:,None]
    P,F=dec(P,[[int(mp[i]) for i in f] for f in F],tris/(2*len(F)));k.add(P,F,'skin',['Head','neck_01','spine_03'],soft=1,hi=(HP,d['HF'].tolist()));k.out[-1]['chart']=lambda c,n:(c[:,1]>C[1]+.012).astype(int);
    for e in ey: k.add(*dec(e,[list(f) for f in B.eyeF],.28),'eye','Head',soft=1)
def balaclava(role='soft',slit=.021,ease=.0035,z0=1.47,top=9,thk=.002): # облегающая маска с прорезью для глаз
    ez=B.eye[...,2].mean();ey=B.eye[...,1].min();sel=(B.P[:,2]>1.42)&(np.abs(B.P[:,0])<.15)
    keep=lambda P:(P[:,2]>z0)&((np.hypot(P[:,0],P[:,1]-YC)<.115)|(P[:,2]>1.555))&(P[:,2]<top)&~((np.abs(P[:,2]-ez-.002)<slit*(1-.25*(np.abs(P[:,0])/.05)**2).clip(.2))&(np.abs(P[:,0])<.062)&(P[:,1]<C[1]))
    Q,F=hug(B,sel,ease,.0048,5,keep);softset(k,Q,F,role,3000,['Head','neck_01','spine_03'],th=thk);return Q,F
HM=Head(k,smooth=2.5)
exec(open(os.path.join(os.path.dirname(__file__),'agrec.py'),encoding='utf8').read())
RECIPE[ID]();cuffs(k);armband(k) if ID not in('phantom',) else None;rigid(k);settle(k);snug(k,sk.sk['rest'])
T=sum(len(f)-2 for d in k.out for f in d['F']);print(ID,'деталей',len(k.out),'треугольников',T)
if MODE=='look':
    MR=sk.sk['rest'];col=lambda h:tuple(((int(h[i:i+2],16)/255)**2.2 if 0 else int(h[i:i+2],16)/255) for i in(1,3,5))+(1,);PL={**BASE,**PAL[ID]}
    for t,(ry,dx) in enumerate(((.35,-.95),(-.9,0),(3.4,.95))):
        R=axis_rot((0,0,1),ry)
        for d in k.out:
            if d['team']==1: continue
            hi=d['hi'] if d['hi'] is not None and d['soft']==1 and d['role'] in('cloth','pants') and 0 else None;P=lbs(d['P'],top4(d['W']),MR);o=mesh('g',P@R.T+np.array([dx,0,0]),d['F']);v=PL.get(d['role'],'#ff00ff');o.color=col(v if isinstance(v,str) else v[0])
            if not d['soft']: mod(o,'EDGE_SPLIT',split_angle=math.radians(d['edge']),use_edge_sharp=False)
    render(f'{TMP}/look_{ID}.png',[],((0,-6,.95),(0,0,.95),2.95),(1900,1250));render(f'{TMP}/head_{ID}.png',[],((-.95,-6,1.60),(-.95,0,1.60),.62),(700,700))
else:
    import agbake;agbake.finish(k,ID,OUT,TMP,PAINT.get(ID,{}),{**BASE,**PAL[ID]},TEAM[ID],C)
if MODE=='look': # что сколько весит
    from collections import Counter
    c=Counter()
    for d in k.out: c[d['role']+('·ткань' if d['soft'] else '')]+=sum(len(f)-2 for f in d['F'])
    print('деталей по видам:',dict(c.most_common()))
    print('деталей крупных:',[(d['role'],sum(len(f)-2 for f in d['F'])) for d in sorted(k.out,key=lambda d:-len(d['F']))[:14]])
