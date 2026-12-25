# Рецепты агентов: что надето и какого цвета. Выполняется внутри agents.py (k — набор, B — тело, HM — карта головы, JB/PB — куртка и штаны).
BASE=dict(web='#4b4a40',velcro='#3b3b35',poly='#1d1e20',poly2='#2b2d30',metal='#8d9095',rubber='#17181a',skin='#c59377',eye='#f2efe9',glass='#14171b',mark='#e9e4d6',hair='#2c221b',glow='#ffb347',foam='#222326',fur='#cfc6b4',leather='#4a3426',boot='#4a4238',boot2='#3d372f',accent='#b5382c',scarf='#cdb990',soft='#3a3c3c',cap='#3b4038',shell='#4a4f4a',nylon='#4d4f42')
PAL=dict(
 nomad=dict(cloth='#a08e6b',pants='#8a7a5c',nylon='#77694c',web='#5f5540',boot='#8a6d4a',boot2='#74593b',scarf='#d3c19a',soft='#c9b68d',shell='#7c6b4c',leather='#6d4a2f',hair='#3a2c21',skin='#b98763'),
 raven=dict(cloth='#5b6660',pants='#474c49',nylon='#373c38',web='#2d312e',boot='#3a3a37',boot2='#2e2f2d',cap='#3f4843',shell='#333835',hair='#2b1d17',skin='#d3a288',soft='#2f3432'),
 frost=dict(cloth='#c9d0d4',pants='#6f7d86',nylon='#46545d',web='#333d44',boot='#3b4247',boot2='#2d3337',fur='#d9cfbd',soft='#35424b',shell='#5b6a74',scarf='#e07b39'),
 sentinel=dict(cloth='#59626c',pants='#4b525b',nylon='#3d444c',web='#2f353b',boot='#34353a',boot2='#2a2b2f',cap='#2f4257',shell='#4e5863',hair='#9b9a97',skin='#c08e74',soft='#3a4149'),
 breach=dict(cloth='#3d3a37',pants='#3d3a37',nylon='#2b2a29',web='#232322',boot='#2c2a28',boot2='#232120',shell='#4a4643',leather='#5b3a22',soft='#252424',scarf='#b8622b'),
 vanguard=dict(cloth='#565b48',pants='#4f5442',nylon='#474b3b',web='#373a2f',boot='#3f3a30',boot2='#322e27',shell='#515743',soft='#2c2f28'),
 ghost=dict(cloth='#2b2e33',pants='#26292e',nylon='#1e2125',web='#1a1c20',boot='#1f2023',boot2='#191a1c',soft='#17191c',shell='#25282d',skin='#a97e68',hair='#1a1614'),
 phantom=dict(cloth='#23282d',pants='#23282d',nylon='#1b1f23',web='#16191c',boot='#1c2024',boot2='#15181b',shell='#39434b',poly='#14171a',poly2='#22282e',glow='#ffa52e',skin='#bd8d74',soft='#1a1d21',hair='#1d1815'))
# стороны: 0 — атака, 1 — защита; кроме акцента слегка меняется ткань
def _t(a,b,**k): return [dict(accent='#b23a2a',**a),dict(accent='#2f6db0',**b)]
TEAM=dict(nomad=_t({},dict(cloth='#8f8a72',pants='#75715c',scarf='#bcb79f')),raven=_t({},dict(cloth='#535f6b',pants='#424850')),frost=_t({},dict(cloth='#b5c4cf',pants='#5d7385',scarf='#3f86c4')),sentinel=_t(dict(cloth='#625f5a',pants='#524f4b'),{}),breach=_t({},dict(cloth='#363c42',pants='#363c42',scarf='#3a74a8')),vanguard=_t({},dict(cloth='#4a5359',pants='#434b51',shell='#4b565d',nylon='#3d454a')),ghost=_t(dict(cloth='#312d2c',pants='#2a2726'),{}),phantom=_t({},dict(glow='#4fc3ff',shell='#353f4d')))
PAINT=dict(
 nomad=dict(iris='#5a3d22',dust=1.7,skin=dict(stubble=.62,scalp=.9)),raven=dict(iris='#5f7a6a',capseam=1,skin=dict(fem=1,scalp=.95),camo=[(7,.30,(.70,.74,.70),3.),(11,.42,(.52,.54,.52),9.)]),frost=dict(dust=.5,skin=dict()),sentinel=dict(iris='#4a6a86',skin=dict(stubble=.75,scalp=1.0,old=1)),
 breach=dict(skin=dict()),vanguard=dict(skin=dict(),camo=[(6,.18,(.62,.66,.58),2.),(8,.34,(1.35,1.30,1.12),6.),(12,.46,(.40,.42,.38),11.)]),ghost=dict(iris='#8a9aa5',skin=dict(black=1,stubble=.4)),phantom=dict(skin=dict()))
F_=lambda:k.M('front',smooth=3.2,grow=2);BK=lambda:k.M('back',smooth=3.2,grow=2);WA=lambda:k.M('waist',smooth=2.4,grow=2)
def strip2(m,a,b,w=.025,t=.0026,role='web',z=0,bones=TR,mirror=False):
    a=np.array(a,float);b=np.array(b,float);e=b-a;e/=np.linalg.norm(e);q=np.array([-e[1],e[0]])*w/2;o=raw_ext([tuple(a+q),tuple(a-q),tuple(b-q),tuple(b+q)][::1],z,z+t);K.put(bev(o,.0007,1),role);k.on(m,bones,su=.018,sv=.018,mirror=mirror)
def hstraps(x=.095,y0=1.17,pad=1): # лямки разгрузки: вперёд до пояса панели, сзади крестом
    strip2(F_(),(x,y0),(x,1.385),.030,z=.003,mirror=True);overs(k,x,.040,.02,.40,pad=pad,buck=0,t=.004);strip2(BK(),(x,1.37),(-.045,1.13),.032,z=.002,mirror=True)
def mags(n,y=1.055,dx=.080,h=.028,flap=False,x0=0,w=.074,m=None,hh=.125,bones=TR):
    for i in range(n): pouch_mag(0,0,w=w,h=hh,flap=flap);k.stick(m or F_(),x0+(i-(n-1)/2)*dx,y,bones,h=h)
def hoodroll(role='cloth',r=.046,z=1.500): # откинутый капюшон: вал складок за шеей
    n=34;a=np.linspace(math.radians(62),math.radians(298),n);R=[];m=16
    for i,t in enumerate(a):
        f=i/(n-1);bk=math.sin(f*math.pi)**.8;c=np.array([math.sin(t)*(.094+.030*bk),YC+.006-math.cos(t)*(.092+.040*bk),z+.012-.030*bk+.018*(1-bk)]);o=np.array([math.sin(t),-math.cos(t),0]);b=np.arange(m)/m*2*math.pi;q=r*(.40+.60*bk);w=1+.09*np.sin(b*2+t*3)+.05*np.sin(b*3-t*5)+.03*np.sin(t*9+b*2);dr=.55*bk;R.append(c+np.outer(np.cos(b)*q*.86*w,o)+np.outer(np.sin(b)*q*1.0*w-np.maximum(np.cos(b),0)*q*dr,[0,0,1]))
    P,F=grid(R,close_v=True);F+=[list(range(m)),[(n-1)*m+i for i in range(m)][::-1]];o=mesh('h',P,F);recalc(o);subsurf(o,1);k.add(co(o),polys(o),role,['spine_03','neck_01'],soft=1);bpy.data.objects.remove(o)
def pack(w=.27,h=.33,d=.10,y=1.22,role='nylon',top=1): # ранец с карманами и стяжками
    m=BK();q=[(-w/2,-h/2,.03),(w/2,-h/2,.03),(w/2,h/2,.05),(-w/2,h/2,.05)];ext(q,d,role,z=d/2,bv=.022,seg=4);ext([(a*.80,b*.52-h*.17,.025) for a,b,_ in q],.05,role,z=d+.012,bv=.014,seg=3);web(-w*.36,w*.36,-h*.06,z=d+.037);web(-w*.36,w*.36,-h*.17,z=d+.037)
    for s_ in(-1,1): strapv(s_*w*.36,-h*.5,h*.5,.022,.0025,'web',d);buckle(s_*w*.36,h*.16,.028,.032,'poly',d+.002)
    ext([(-w*.42,h*.22,.02),(w*.42,h*.22,.02),(w*.42,h*.46,.03),(-w*.42,h*.46,.03)],.03,role,z=d+.004,bv=.010,seg=3);box(-w*.36,w*.36,h*.235,h*.242,.004,'poly',z=d+.0195,bv=.001);n=len(G.out);ext([(-.030,0,.008),(.030,0,.008),(.030,.030,.012),(-.030,.030,.012)],.022,'web',z=.03,bv=.003,cuts=[slot(-.020,.020,.004,.020,.06,.03)]);moved(n,0,h/2-.006,0)
    k.stick(m,0,y,TR,h=.002)
def roll(y,L=.42,r=.062,role='soft',bones=TR,h=0): # скатка: спираль на торцах
    s_=np.linspace(0,1,96);a=s_*2*np.pi*4.2;rr=.012+(r-.012)*s_;P=np.c_[np.zeros(96),np.cos(a)*rr,np.sin(a)*rr];out=[]
    core=[(-L/2+.012,r*.93),(-L/2+.02,r),(L/2-.02,r),(L/2-.012,r*.93)];o=lathe(core,None,0,0,40);q=co(o);q[:,1:]*=(1+.018*np.sin(q[:,0]*60)+.02*np.sin(np.arctan2(q[:,2],q[:,1])*3))[:,None];setco(o,q);K.put(o,role)
    for e in(-1,1): Q2,F2=tube(P+np.array([e*(L/2-.012),0,0]),np.r_[.0004,np.full(94,.0062),.0004],4);K.put(mesh('sp',Q2,F2),role)
    for x in(-L*.28,L*.28): o=lathe([(x-.013,r+.001),(x-.012,r+.0045),(x+.012,r+.0045),(x+.013,r+.001)],None,0,0,40);K.put(o,'web');n=len(G.out);buckle(x,0,.028,.032,'poly',0);moved(n,0,0,r+.004)
    k.stick(BK(),0,y,bones,h=r+h)
def tablet(y=1.245): # планшет в откидном чехле
    slab(.150,.108,.010,'nylon',r=.008,b=.003);slab(.142,.100,.010,'poly',r=.008,b=.003,z=.008,seg=2);slab(.122,.082,.0008,'glass',r=.003,b=.0003,z=.0182,seg=1);
    for i in range(3): box(-.050,.050-.022*i,.022-.016*i,.0245-.016*i,.0004,'glow',z=.0193,bv=0)
    ext([(.020,-.034),(.050,-.034),(.050,-.010),(.020,-.010)],.0004,'glow',z=.0193,bv=0);[box(x,x+.012,-.0478,-.0440,.003,'poly2',z=.0185,bv=.001,seg=1) for x in(-.05,-.03,.02,.04)];k.stick(F_(),0,y,TR,h=.026,tilt=-.20)
def crowbar():
    P=spline([(-.030,-.275,.0),(-.010,-.262,.004),(0,-.235,.006),(0,0,.006),(0,.200,.006),(.004,.245,.006),(.030,.268,.006),(.058,.250,.006),(.066,.222,.006)],44);r=np.full(44,.0098);r[:4]=[.004,.006,.008,.0095];r[-4:]=[.0095,.008,.006,.004];Q,F=tube(P,r,8);K.put(mesh('cb',Q,F),'metal');k.stick(BK(),.095,1.22,TR,h=.055,tw=-.42)
def coil(): # бухта детонирующего шнура
    for i in range(9): a=np.linspace(0,2*np.pi,40,endpoint=False);j=i%3;P=np.c_[np.cos(a)*(.082+.0085*j),np.sin(a)*(.098+.0085*j),.010+.0088*(i//3)+.002*np.sin(a*2+i)];Q,F=tube(P,.0046,6,True);K.put(mesh('co',Q,F),'scarf')
    for t in(.6,2.4,4.2): n=len(G.out);box(-.012,.012,-.020,.020,.036,'web',z=.019,bv=.003);moved(n,math.cos(t)*.090,math.sin(t)*.106,0,axis_rot((0,0,1),t+math.pi/2))
    k.stick(BK(),-.055,1.235,TR,h=.030)
def thighplate(role='shell',v=.215,h=.20,w=.135,x=-.052):
    m=k.M('thigh',smooth=3,grow=1);n=len(k.out);slab(w+.014,h+.012,.007,'nylon',r=.03,b=.003,x=x,y=v);slab(w,h,.009,role,r=.026,b=.004,x=x,y=v,z=.006,seg=2);slab(w*.70,h*.42,.006,role,r=.016,b=.003,x=x,y=v+h*.16,z=.0145,seg=2)
    for a,b in((-1,1),(1,1),(1,-1),(-1,-1)): screw(x+a*(w/2-.016),v+b*(h/2-.016),.0148,1,.0046)
    for y in(v-.06,v+.06): slab(.462,.026,.0032,'web',r=.002,b=.001,y=y,seg=1)
    k.on(m,['thigh_l','pelvis'],su=.016,sv=.025,mirror=True)
def shins(role='shell'):
    m=kneemap(k);
    if 'shin' not in k.T: x=.089;R=.058;k.T['shin']=Map(k.trees(lambda P:lambda f:all(P[i][0]>.004 for i in f)),lambda u,v:((x+math.sin(u/R)*.3,-.004-math.cos(u/R)*.3,v),(-math.sin(u/R),math.cos(u/R),0)),(-math.pi*R,math.pi*R),(.16,.50),.01,2.4,1)
    m=k.T['shin'];slab(.112,.215,.007,'nylon',r=.03,b=.003,y=.345);slab(.098,.200,.009,role,r=.026,b=.004,y=.345,z=.006,seg=2);box(-.006,.006,.265,.425,.010,role,z=.017,bv=.004,seg=2);[slab(.364,.022,.003,'web',r=.002,b=.001,y=y,seg=1) for y in(.29,.395)];k.on(m,['calf_l'],su=.015,sv=.025,mirror=True)
def filt(sg,az=.62,el=-.52,off=.036): # фильтр маски
    lathe([(0,.020),(.004,.026),(.020,.027),(.023,.024),(.023,.018),(.020,.016)],'poly2',0,0,24,'z',at=0);[box(-.016,.016,y-.0012,y+.0012,.003,'poly',z=.022,bv=.0008,seg=1) for y in(-.010,-.003,.004,.011)];HM.stick(sg*az,el,off)
def beard(L=.021,n=2300,seed=2): # короткая борода: пряди по челюсти
    d=np.load(f'{TMP}/body_{SEX}.npz',allow_pickle=True);H=d['HP'];rs=np.random.default_rng(seed);q=H-C;bm=beardmask(H);m=bm>.30;i=rs.choice(np.nonzero(m)[0],n);P=H[i];Ls=L*(.30+.75*sm(.30,.95,bm[i])*sm(.02,-.05,(H[i]-C)[:,2]+.04));D=P-C;D/=np.linalg.norm(D,axis=1,keepdims=True);D=D*.55+np.array([0,0,-1])*.75+rs.normal(size=D.shape)*.20;V,F=tufts(P-D*.002,D,Ls,.0021,seed,3,.15,0);k.add(V,F,'hair','Head',edge=180)
def beardmask(P): # 1 — борода и усы
    x=np.abs(P[:,0]);z=P[:,2]-C[2];y=P[:,1]-C[1];jaw=sm(-.055-.55*(.075-x).clip(-.03,.05)*0-.012,-.078,z+.020*sm(.035,.065,x)-.052*sm(.052,.075,x));fr=sm(.045,.015,y);mouth=np.exp(-((z+.0885)/.0075)**4)*sm(.030,.022,x)*sm(.0,-.05,y);must=np.exp(-((z+.0725)/.008)**2)*sm(.034,.026,x)*sm(0,-.05,y);neck=sm(-.150,-.132,z);return np.clip(np.maximum(jaw,must)*fr*neck*(1-mouth),0,1)
def nomad():
    boots(k,.215,h=.027);head();
    def off(a,e): return .010+.0065*np.abs(np.sin((e*3.0+.55*np.sin(a+.7)+.10*np.sin(a*5))*math.pi))**.55
    HM.shell(lambda a:.27-.52*sm(.9,1.5,abs(a))-.14*sm(2.2,2.8,abs(a))+.05*math.sin(a),off,.004,'scarf',90,40)
    H2=Head(k,k.skin+[BVHTree.FromPolygons([tuple(p) for p in k.out[-1]['P']],k.out[-1]['F'])],2);H2.goggles(.030,e0=.50,h=.20,w=.80,so=.003);P=spline([H2.p(math.pi-.25,-.15,.012),H2.p(math.pi-.2,-.45,.018),(-.035,YC+.128,1.50),(-.045,YC+.150,1.40)],16);N=np.repeat([[0,1.,0]],16,0);Q,F=ribbon(P,N,np.linspace(.03,.075,16),.004);k.add(Q,F,'scarf',['Head','neck_01','spine_03'],edge=180)
    X,F=scarf(B,sk,'nomad_s',JB,drop=.13,h=.26);X=lap(X,edges_of(F),1-border(F,len(X))[0]*.6,5,.5,0);softset(k,X,F,'scarf',5200,['spine_03','neck_01'],hi=False)
    plate(k,'front',.335,.155,1.115,.012,0,[],grow=2);mags(4,1.045,.083,.013,True,hh=.135);hstraps(y0=1.17);web(-.105,.105,1.262,z=.006);k.on(F_(),TR,su=.02);buckle(0,1.262,z=.008);k.on(F_(),TR)
    strip2(WA(),(.155,1.09),(.503,1.09),.036,z=.002,mirror=True);belt(k);holster(k);cargo(k);sleeve_pocket(k);pouch_box(0,0,.115,.125,.055,flap=.45,zip_=False);k.stick(WA(),.215,.93,LO,h=.006);lathe([(0,.030),(.004,.040),(.105,.041),(.120,.030),(.126,.016),(.146,.016),(.148,.013)],'leather',0,.044,28,'y');strapv(0,-.01,.13,.020,.003,'web',.084);k.stick(WA(),-.33,.915,LO,h=.004)
    pack(.255,.285,.085,1.195,'nylon');roll(1.375,.40,.055,'scarf',h=.006);collar(k,.045,1.525,'cloth')
def cap(role='cap'):
    HM.shell(lambda a:.30-.16*sm(1.0,1.9,abs(a))-.02,lambda a,e:.0095+.004*np.cos(e)**4*0+.0025*sm(1.2,1.5,e),.003,role,72,16,rim=(role,.0028));n=30;a=np.linspace(-.98,.98,n);R=[]
    for t in np.linspace(0,1,9): e=.285-.02*np.cos(a*1.6);b=HM.p(a,e,.0095);ex=.066*np.sqrt(np.clip(1-(a/1.0)**2,0,1))**.75*t;R.append(b+np.c_[np.sin(a)*ex*.35,-ex*1.02,-ex*.26-.022*(np.abs(a)/1.)**2*t*1.0+.004*t])
    Q,F=grid(R);nn=np.cross(Q[F[0][1]]-Q[F[0][0]],Q[F[0][2]]-Q[F[0][0]]);F=F if nn[2]>0 else [f[::-1] for f in F];k.add(*thick(Q,F,.0035),role,'Head');HM.stick(0,1.5,.012) if False else None;lathe([(0,.006),(.003,.006),(.004,.004)],role,0,0,12,'z');HM.stick(0,1.55,.012)
    HM.drape(0,.64,.0115,lambda:slab(.052,.034,.0045,'velcro',r=.004,b=.0006))
def raven():
    boots(k,.215,h=.028);head(morph=None);cap();rs=np.random.default_rng(5)
    # волосы: гладко зачёсаны под кепку, хвост сзади
    d=np.load(f'{TMP}/body_f.npz',allow_pickle=True);H=d['HP'];q=H-C;el=np.arcsin(q[:,2]/np.linalg.norm(q,axis=1));az=np.abs(np.arctan2(q[:,0],-q[:,1]));mk=(el<.34)&(el>np.interp(az,[1.12,1.25,1.45,1.75,2.1,3.2],[.40,-.05,.12,-.05,-.42,-.50]))&(az>1.13)&(np.hypot(q[:,0],q[:,1])>.055);i=rs.choice(np.nonzero(mk)[0],760);P=H[i];t=np.array([0,.085,.02]);D=(C+t)-P;n_=P-C;n_/=np.linalg.norm(n_,axis=1,keepdims=True);D-=n_*(D*n_).sum(1)[:,None];D/=np.linalg.norm(D,axis=1,keepdims=True);V,F=tufts(P+n_*.002,D+n_*.06,.040,.0042,1,3,0);k.add(V,F,'hair','Head',edge=180)
    a=HM.p(math.pi,.02,.012)
    for i in range(46): u=rs.normal(size=2)*np.array([.013,.010]);L=rs.uniform(.8,1.08);P=spline([a+[u[0]*.5,-.012,u[1]*.4],a+[u[0]*.6,.022,u[1]*.5+.004],a+[u[0]*1.5,.050+u[1]*.8,-.045],a+[u[0]*1.9,.050+u[1],-.110*L],a+[u[0]*1.1,.036+u[1]*.6,-.185*L]],11);k.add(*tube(P,np.array([.005,.0052,.0052,.0052,.005,.0048,.0044,.004,.003,.0018,.0006]),4),'hair',{'Head':.75,'neck_01':.25},edge=180)
    k.add(*tube(np.array([a+[math.cos(t)*.017,.018+.004*math.sin(t),math.sin(t)*.016] for t in np.arange(16)/16*2*np.pi]),.005,6,True),'rubber','Head');HM.headset(1.55,-.05,.004,False);t=np.linspace(-1.50,1.50,34);H3=Head(k,k.skin+[BVHTree.FromPolygons([tuple(p) for p in d_['P']],d_['F']) for d_ in k.out if d_['role']=='cap'],2);D=np.stack([np.sin(t),np.full(34,-.02),np.cos(t)],1);P,N=H3.d(D,.004);k.add(*ribbon(P,N,.022,.006),'rubber','Head')
    hoodroll(r=.042,z=1.49);collar(k,.05,1.522);zipper(k,.90,1.10)
    plate(k,'front',.225,.275,1.195,.016,.06,range(3),1.095);plate(k,'back',.225,.29,1.20,.016,.06,range(4),1.10);overs(k,.090,.040,pad=1);cummer(k,1.12,.075,.108,.385,2);mags(3,1.055,.074,.019,w=.068);radio(0,0);k.stick(F_(),.072,1.215,TR,h=.018);slab(.085,.030,.004,'velcro',r=.004,b=.001,x=-.045,y=1.285,z=.0165);k.on(F_(),TR)
    pouch_box(0,0,.17,.20,.035);k.stick(BK(),0,1.10,TR,h=.019);belt(k,.985,.042);holster(k);pouch_mag(0,0,w=.040,h=.09,d=.022);k.stick(WA(),.20,.945,LO,h=.006);pouch_mag(0,0,w=.040,h=.09,d=.022);k.stick(WA(),.25,.945,LO,h=.006);pouch_box(0,0,.10,.11,.045,flap=.4,zip_=False);k.stick(WA(),.36,.93,LO,h=.006);cargo(k,h=.15,w=.115,t=.009);sleeve_pocket(k);kneepads(k)
def frost():
    boots(k,.285,h=.042,bulk=.007);balaclava('soft',.001,.0055,1.46);HM.goggles(.030,e0=.02,h=.29,w=1.0,strap=True,so=.007,frame='shell')
    X,F=hoodup(B,sk,'frost_h',deep=.9,ease=.040);softset(k,X,F,'cloth',6400,['Head','neck_01','spine_03'],th=.005,W=hoodW)
    b,e=border(F,len(X));R=X[b];R=R[R[:,2]>1.53];rs=np.random.default_rng(4);i=rs.integers(0,len(R),2700);P=R[i]+rs.normal(size=(2700,3))*.0045;q=P-(C+np.array([0,-.10,-.01]));q[:,1]=0;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9;D=q*rs.uniform(.2,1.1,(2700,1))+np.array([0,-1,0])*rs.uniform(-.2,.9,(2700,1))+rs.normal(size=q.shape)*.32;V,F2=tufts(P,D,.034,.0020,7,3,.55,1);k.add(V,F2,'fur',W=hoodW(V),edge=180)
    zipper(k,.68,1.42);belt(k,.990,.046);hstraps(.10,.99,1);strip2(F_(),(-.10,1.255),(.10,1.255),.026,z=.006);buckle(0,1.255,z=.008);k.on(F_(),TR);radio(0,0);k.stick(F_(),.100,1.13,TR,h=.006)
    for u,w,fl in((.17,.105,.42),(-.17,.105,.42),(.31,.12,0),(-.31,.12,0)): pouch_box(0,0,w,.14,.055,flap=fl,zip_=not fl);k.stick(WA(),u,.915,LO,h=.008)
    m=F_();n=len(k.out);slab(.115,.012,.004,'cloth',r=.004,b=.0015,x=.085,y=1.205);k.on(m,TR,su=.02,mirror=True);pack(.31,.40,.135,1.20,'nylon');roll(1.435,.44,.058,'soft',h=.02)
def hoodW(P): # капюшон: верх идёт за головой, низ лежит на плечах
    W=np.zeros((len(P),len(k.ni)));t=sm(1.50,1.62,P[:,2]);W[:,k.ni['Head']]=t;W[:,k.ni['neck_01']]=(1-t)*sm(1.46,1.54,P[:,2]);W[:,k.ni['spine_03']]=1-W.sum(1);return W
def carrier(w=.275,h=.335,rows=4,pads=1,side=.135):
    plate(k,'front',w,h,1.215,.026,.07,range(rows),1.085);plate(k,'back',w,h,1.215,.026,.07,range(6),1.095);overs(k,.100,.048,pad=pads);cummer(k,1.115,side,.130,.372,3)
def sentinel():
    boots(k,.225,h=.030);head();beard();c=.55
    def off(a,e): s_=max(0,math.cos(a-1.75));b=np.exp(-((e-.62)/.42)**2);return .009+(.052*s_**1.3+.010)*b+.004*sm(.9,1.5,e)+.003*np.sin(a*9+e*5)*b
    HM.shell(lambda a:.34-.12*sm(.8,2.6,abs(a))+.05*math.sin(-a),off,.004,'cap',90,26,rim=('leather',.0042));ext([(a*.013,b*.013) for a,b in((.15,1),(.55,1),(.28,.25),(.62,.25),(-.25,-1),(.02,-.12),(-.32,-.12))],.003,'metal',z=.002,bv=.0006);bg_=G.out;G.out=[];HM.drape(-.42,.60,.0265,lambda:slab(.036,.040,.004,'accent',r=.010,b=.001));G.out=bg_;HM.stick(-.42,.60,.0305)
    HM.headset(1.58,-.05,.005,False);t=np.linspace(-2.75,2.75,40);HM.strap([(1.62,.10),(2.3,.02),(math.pi-.01,-.02)],.020,.005,.006,'rubber');HM.strap([(-1.62,.10),(-2.3,.02),(-math.pi+.01,-.02)],.020,.005,.006,'rubber')
    collar(k,.060,1.515,'soft',.05,.008,.010);armorcollar();carrier();mags(3,1.055,.082,.028);tablet(1.262);shoulder(k,'shell',3);belt(k);holster(k);kneepads(k);cargo(k)
    pouch_box(0,0,.11,.13,.05,flap=.42,zip_=False);k.stick(WA(),.24,.925,LO,h=.006);pouch_box(0,0,.12,.12,.05);k.stick(WA(),.38,.93,LO,h=.006);pouch_mag(0,0,flap=True);k.stick(WA(),-.22,1.055,TR,h=.012);pouch_box(0,0,.19,.21,.055);k.stick(BK(),0,1.12,TR,h=.028);radio(0,0,.26);k.stick(BK(),.115,1.21,TR,h=.024)
def armorcollar(h=.085,role='shell',z=1.525,off=.030): # бронеплиты вокруг ворота
    for a0,a1,hh,dz in((.52,1.62,h,.0),(1.72,2.60,h*1.02,.006),(2.70,3.58,h*1.05,.008)):
        for sg in((1,-1) if a0<2.7 else (1,)):
            n=14;a=np.linspace(a0,a1,n);R=[]
            for t in np.linspace(0,1,8): r=.090+off+.012*t+.010*np.sin(a*.5);e=.010*np.sin(np.linspace(0,1,n)*math.pi)**.3;R.append(np.c_[np.sin(a)*r,YC+.006-np.cos(a)*r*1.02,z-hh/2+dz+hh*t+(e-.010)*(1 if t>.5 else -1)*abs(2*t-1)-.020*sm(1.2,.5,a)])
            Q,F=grid(R);Q=Q*np.array([sg,1,1]);c=Q.mean(0);nn=np.cross(Q[F[5][1]]-Q[F[5][0]],Q[F[5][2]]-Q[F[5][0]]);F=F if nn@(Q[F[5][0]]-np.array([0,YC,Q[F[5][0]][2]]))>0 else [f[::-1] for f in F];P2,F2=thick(Q,F,.009);o=mesh('ac',P2,F2);bev(o,.0028,2,40);apply(o);k.add(co(o),polys(o),role,['spine_03','neck_01']);bpy.data.objects.remove(o)
def breach():
    boots(k,.240,h=.034,bulk=.003,strap=1);balaclava('soft',.001,.004,1.46);HM.shell(lambda a:.30-.62*sm(.55,1.2,abs(a))-.02*sm(2,3,abs(a)),.022,.008,'shell',80,22,rim=('rubber',.0045))
    # литая маска: щель, рёбра, фильтры
    def ol(t): c=math.cos(t*2*math.pi);s_=math.sin(t*2*math.pi);return (math.copysign(abs(c)**.55,c)*(1.02-.42*max(0,-s_)**1.5),-.27+math.copysign(abs(s_)**.62,s_)*.62)
    HM.panel(ol,lambda q:.030+.016*np.exp(-(q[:,0]/.40)**2)*np.exp(-((q[:,1]+.30)/.34)**2)+.004*np.cos(q[:,0]*2),.008,'shell',56,12);sl=lambda w,h,e0:(lambda t:(math.copysign(abs(math.cos(t*2*math.pi))**.35,math.cos(t*2*math.pi))*w,e0+math.copysign(abs(math.sin(t*2*math.pi))**.5,math.sin(t*2*math.pi))*h));HM.panel(sl(.70,.105,.03),lambda q:.042+.004*np.exp(-(q[:,0]/.4)**2),.010,'poly',48,3);HM.panel(sl(.60,.050,.03),.046,.006,'glass',48,3)
    [filt(sg) for sg in(1,-1)];[HM.strap([(-.30+.02*i,-.40-i*.075),(.30-.02*i,-.40-i*.075)],.006,.004,.047,'poly',10) for i in range(4)];[(lathe([(0,.012),(.005,.012),(.007,.009)],'metal',0,0,16,'z'),HM.stick(sg*1.12,-.05,.030)) for sg in(1,-1)]
    HM.drape(0,.74,.022,lambda:slab(.09,.030,.004,'accent',r=.006,b=.0012));HM.headset(1.62,-.08,.017,False,0,cup=.95)
    for sg in(1,-1): # рельсы, болты и рёбра купола
        ext([(-.050,-.009,.004),(.050,-.009,.004),(.044,.011,.004),(-.046,.011,.004)],.0075,'poly',z=.0035,bv=.0014,cuts=[slot(-.038,-.010,-.003,.005,.03,0),slot(.004,.034,-.003,.005,.03,0)]);[screw(x,.003,.007,1,.0034) for x in(-.045,.043)];sub(G.out[0][0],.018,0);HM.stick(sg*1.50,.46,.0225,tw=-sg*.08)
        HM.strap([(sg*.45,.98),(sg*.52,1.12),(sg*1.0,1.36)],.012,.0045,.0225,'poly2');[(screw(0,0,0,1,.0046),HM.stick(sg*a,e,.0225)) for a,e in((2.2,.35),(2.75,.02),(.95,.62))]
    HM.strap([(math.pi-.35,.10),(math.pi-.2,.06),(math.pi+.2,.06),(math.pi+.35,.10)],.020,.004,.0225,'web') if False else None;collar(k,.07,1.525,'soft',.0,.009,.012)
    carrier(.29,.345,4,1,.15);mags(2,1.055,.082,.028,x0=-.045);pouch_box(0,0,.095,.13,.045,flap=.42,zip_=False);k.stick(F_(),.085,1.055,TR,h=.028);[ (lathe([(0,.0135),(.085,.0135),(.088,.011),(.100,.007)],'scarf',0,.015,16,'y'),k.stick(F_(),x,1.245,TR,h=.030)) for x in(-.085,-.050,-.015)];slab(.125,.030,.018,'nylon',r=.006,b=.004,x=-.050,y=1.272,z=.028);k.on(F_(),TR,su=.03)
    coil();crowbar();belt(k,.985,.052,rows=1);holster(k);kneepads(k,1);cargo(k);shoulder(k,'shell',2,.14)
    for u,w,h_ in((.21,.11,.15),(.34,.10,.13),(-.33,.11,.14)): pouch_box(0,0,w,h_,.055,flap=.4,zip_=False,role='leather');k.stick(WA(),u,.915,LO,h=.008)
def vanguard():
    boots(k,.235,h=.033,bulk=.002,strap=1);head(2400);balaclava('soft',.022,.0038,1.46);br=HM.helmet('shell',.022,.34,-.10,-.34,rails=True);H2=Head(k,k.skin+[BVHTree.FromPolygons([tuple(p) for p in k.out[-1]['P']],k.out[-1]['F'])],2)
    # забрало: толстое тонированное стекло в раме
    def ol(t): c=math.cos(t*2*math.pi);s_=math.sin(t*2*math.pi);return (math.copysign(abs(c)**.42,c)*(1.22-.22*max(0,-s_)),-.06+math.copysign(abs(s_)**.55,s_)*(.36 if s_>0 else .56))
    HM.panel(ol,.050,.006,'glass',60,8);t=np.arange(60)/60;c=np.array([ol(x) for x in t]);k.add(*tube(HM.p(c[:,0],c[:,1],.049),.0058,8,True),'poly','Head')
    for sg in(1,-1): lathe([(0,.022),(.012,.022),(.016,.018),(.018,.010)],'poly2',0,0,24,'z');screw(0,0,.018,1,.007);HM.stick(sg*1.36,.20,.036)
    collar(k,.07,1.520,'soft',.04,.009,.012);armorcollar(.098,off=.036);carrier(.31,.36,4,1,.165);mags(3,1.055,.088,.028,w=.080);slab(.17,.085,.030,'nylon',r=.012,b=.008,y=1.305,z=.026);web(-.075,.075,1.305,z=.0585);k.on(F_(),TR,su=.03);shoulder(k,'shell',4,.170);thighplate();shins();kneepads(k);belt(k,.985,.055)
    m=F_();ext([(-.085,-.095,.03),(.085,-.095,.03),(.105,.065,.012),(-.105,.065,.012)],.016,'nylon',z=.008,bv=.006,seg=3);web(-.07,.07,.01,z=.0165);web(-.065,.065,-.03,z=.0165);k.stick(m,0,.905,['pelvis'],h=.010);holster(k,v=.30) if False else None
    [ (pouch_mag(0,0,flap=True),k.stick(WA(),u,1.05,TR,h=.012)) for u in(.225,-.225)];pouch_box(0,0,.12,.13,.055,flap=.42,zip_=False);k.stick(WA(),.34,.92,LO,h=.008);pouch_box(0,0,.12,.13,.055,flap=.42,zip_=False);k.stick(WA(),-.34,.92,LO,h=.008);pack(.27,.30,.075,1.225)
def ghost():
    boots(k,.220,h=.028);head(5200);balaclava('soft',.017,.0036,1.46);X,F=hoodup(B,sk,'ghost_h',deep=1.0,ease=.026);softset(k,X,F,'cloth',6000,['Head','neck_01','spine_03'],th=.003,W=hoodW)
    zipper(k,.86,1.06);plate(k,'front',.255,.31,1.205,.018,.075,range(3),1.095);plate(k,'back',.255,.31,1.205,.018,.075,range(5),1.10);overs(k,.090,.044,pad=0);cummer(k,1.115,.095,.122,.378,2);mags(3,1.055,.080,.021,w=.072);pouch_box(0,0,.16,.075,.020);k.stick(F_(),0,1.255,TR,h=.018)
    belt(k,.985,.042);holster(k);pouch_mag(0,0,w=.042,h=.095,d=.022);k.stick(WA(),.19,.940,LO,h=.006);pouch_mag(0,0,w=.042,h=.095,d=.022);k.stick(WA(),.245,.940,LO,h=.006);pouch_box(0,0,.13,.15,.045,flap=.35,zip_=False);k.stick(WA(),.36,.90,LO,h=.006);cargo(k,h=.15,w=.12,t=.009);sleeve_pocket(k);kneepads(k)
    pouch_box(0,0,.18,.22,.045);k.stick(BK(),0,1.12,TR,h=.020);strip2(F_(),(.10,1.37),(-.13,1.02),.028,z=.030) if False else None;radio(0,0,.10);k.stick(WA(),-.235,1.055,TR,h=.012)
def pts(L,s_=1): return [(a*s_,b,*c) for a,b,*c in L]
def phantom():
    boots(k,.250,h=.028,lace='poly');balaclava('soft',.001,.004,1.46)
    # закрытый шлем: купол, сплошное тонированное стекло, подбородочная дуга с прорезями, один янтарный огонь
    HM.shell(lambda a:.50-1.12*sm(.78,1.18,abs(a))+.16*sm(2.0,2.7,abs(a)),lambda a,e:.021+.004*np.exp(-((np.abs(a)-1.5)/.5)**2)*sm(1.1,.3,e),.008,'shell',120,34,rim=('poly',.0036))
    def ol(t): c=math.cos(t*2*math.pi);s_=math.sin(t*2*math.pi);return (math.copysign(abs(c)**.42,c)*(1.06-.16*max(0,-s_)),.09+math.copysign(abs(s_)**.55,s_)*(.44 if s_>0 else .47))
    HM.panel(ol,lambda q:.0215+.010*np.exp(-(q[:,0]/.7)**2)*np.exp(-((q[:,1]-.02)/.6)**2),.006,'glass',72,12);t=np.arange(72)/72;c=np.array([ol(x) for x in t]);k.add(*tube(HM.p(c[:,0],c[:,1],.0235+.010*np.exp(-(c[:,0]/.7)**2)*np.exp(-((c[:,1]-.02)/.6)**2)),.0066,8,True),'poly','Head')
    def ch(t): c=math.cos(t*2*math.pi);s_=math.sin(t*2*math.pi);return (math.copysign(abs(c)**.45,c)*(1.10-.42*max(0,-s_)**1.3),-.68+math.copysign(abs(s_)**.55,s_)*.33)
    HM.panel(ch,lambda q:.0255+.012*np.exp(-(q[:,0]/.42)**2)*np.exp(-((q[:,1]+.52)/.30)**2)+.0035*np.clip(np.cos(q[:,0]*3),0,1),.009,'shell',72,14)
    for sg in(1,-1):
        for i in range(3): HM.strap([(sg*(.17+.02*i),-.50-.085*i),(sg*(.52+.02*i),-.47-.085*i)],.0062,.0035,.0385-.0015*i,'poly',9)
        ext([(-.024,-.030,.010),(.022,-.030,.008),(.026,.022,.010),(-.014,.032,.010)],.010,'poly2',z=.004,bv=.004,seg=3);lathe([(0,.012),(.004,.012),(.006,.009)],'metal',0,0,20,'z',at=0);HM.stick(sg*1.62,-.02,.024);HM.strap([(sg*.34,.72),(sg*.40,1.05),(sg*.75,1.30)],.010,.004,.0225,'poly2');HM.strap([(sg*2.2,.55),(sg*2.2,-.10)],.012,.004,.0225,'poly2')
    HM.strap([(.55,.66),(1.05,.60)],.0052,.003,.0265,'glow',10);HM.strap([(-.92,.62),(-1.05,.60)],.0052,.003,.0265,'glow',5)
    collar(k,.075,1.530,'soft',.0,.007,.010);collar(k,.030,1.505,'shell',.35,.008,.014)
    m=F_();b_=.0045 # литые пластины груди и пресса
    def pl(L,t=.013,role='shell',z=0): ext(pts(L),t,role,z=z+t/2,bv=b_,seg=3)
    for sg in(1,-1):
        q=pts([(.006,1.195,.010),(.105,1.170,.022),(.150,1.250,.020),(.128,1.375,.020),(.060,1.405,.014),(.006,1.350,.010)],sg);pl(q[::sg]);q=pts([(.030,1.225,.008),(.098,1.208,.014),(.122,1.258,.012),(.106,1.335,.012),(.054,1.345,.010)],sg);pl(q[::sg],.006,'poly2',.011)
        for i,(y,w) in enumerate(((1.145,.090),(1.100,.082),(1.055,.074))): q=pts([(.004,y-.018,.004),(w-.012,y-.022,.010),(w,y+.012,.008),(.004,y+.018,.004)],sg);pl(q[::sg],.010)
    box(-.0022,.0022,1.215,1.330,.004,'glow',z=.012,bv=.0006,seg=1);k.on(m,TR,su=.024,sv=.024)
    m=BK();pl([(-.110,1.180,.02),(.110,1.180,.02),(.150,1.300,.03),(.090,1.405,.02),(-.090,1.405,.02),(-.150,1.300,.03)],.014);[pl([(-.030,y-.016,.006),(.030,y-.016,.006),(.036,y+.014,.006),(-.036,y+.014,.006)],.012) for y in(1.150,1.110,1.070,1.030)];k.on(m,TR,su=.024,sv=.024);ext([(-.065,-.090,.02),(.065,-.090,.02),(.080,.080,.02),(-.080,.080,.02)],.040,'poly2',z=.020,bv=.010,seg=3);box(-.030,.030,.030,.034,.042,'glow',z=.020,bv=.0006,seg=1);[box(-.045,.045,y,y+.006,.043,'poly',z=.020,bv=.0015) for y in(-.05,-.032,-.014)];k.stick(m,0,1.29,TR,h=.013)
    cummer(k,1.10,.075,.112,.40,0,'nylon',.007);overs(k,.100,.040,v0=.085,pad=0,buck=0,t=.010,role='shell');mags(2,1.045,.076,.013,w=.066,x0=0,hh=.10) if False else None
    shoulder(k,'shell',3,.140,y0=.268);m=k.M('fore',smooth=2.6,grow=1);slab(.075,.150,.009,'shell',r=.022,b=.004,y=.135,seg=2);slab(.034,.100,.006,'poly2',r=.010,b=.003,y=.140,z=.008,seg=2);box(-.0018,.0018,.105,.175,.003,'glow',z=.0145,bv=.0005,seg=1);k.on(m,['lowerarm_l'],su=.014,sv=.02,mirror=True)
    thighplate(v=.225,h=.17,w=.120);shins();kneepads(k);belt(k,.985,.044,role='nylon',rows=0);holster(k);[ (pouch_mag(0,0,w=.070,h=.115),k.stick(WA(),u,.925,LO,h=.006)) for u in(.13,.215,.30)];pouch_box(0,0,.11,.11,.045);k.stick(WA(),-.36,.93,LO,h=.006)
    m=armmap(k);n=len(k.out);k.team=0;slab(.045,.010,.003,'accent',r=.003,b=.001,y=.120);slab(.045,.010,.003,'accent',r=.003,b=.001,y=.138);k.team=1;slab(.045,.010,.003,'accent',r=.003,b=.001,y=.120);slab(.028,.010,.003,'accent',r=.003,b=.001,y=.138)
    G_=G.out;G.out=G_[:2];k.team=0;k.on(m,['upperarm_l'],su=.012,mirror=True);G.out=G_[2:];k.team=1;k.on(m,['upperarm_l'],su=.012,mirror=True);k.team=None
RECIPE=dict(nomad=nomad,raven=raven,frost=frost,sentinel=sentinel,breach=breach,vanguard=vanguard,ghost=ghost,phantom=phantom)
