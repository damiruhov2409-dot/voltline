# Агент: общая сетка, развёртка, запекание рельефа и затенения, роспись лица и швов, три уровня подробности, запись файла.
from agwear import *
import subprocess,time
ROLES=['cloth','pants','soft','scarf','nylon','web','velcro','poly','poly2','shell','metal','rubber','boot','boot2','leather','skin','eye','glass','accent','mark','hair','fur','glow','cap','foam']
SZ=2048;STRIP=.985
def fattr(o,n,v): a=o.data.attributes.new(n,'INT','FACE');a.data.foreach_set('value',np.broadcast_to(np.asarray(v,np.int32),(len(o.data.polygons),)).astype(np.int32))
def getf(o,n): a=np.empty(len(o.data.polygons),np.int32);o.data.attributes[n].data.foreach_get('value',a);return a
def getv(o,n): a=np.empty(len(o.data.vertices),np.int32);o.data.attributes[n].data.foreach_get('value',a);return a
def keep(o,q): # оставить грани q
    b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.faces[i] for i in np.nonzero(~q)[0]],context='FACES');b.to_mesh(o.data);b.free();return o
def emit(o,make,size,hi=None,typ='EMIT',flt=True,smp=1,margin=8,also=None): # запекание узлов материала в массив
    s=bpy.context.scene;mt=bpy.data.materials.new('mk');mt.use_nodes=True;t=mt.node_tree;t.nodes.clear();u=t.nodes.new('ShaderNodeOutputMaterial')
    if typ=='EMIT': e=t.nodes.new('ShaderNodeEmission');t.links.new(make(t),e.inputs[0]);t.links.new(e.outputs[0],u.inputs[0])
    else: t.links.new(t.nodes.new('ShaderNodeBsdfDiffuse').outputs[0],u.inputs[0])
    img=bpy.data.images.new('mk',size,size,float_buffer=flt);img.colorspace_settings.name='Non-Color';n=t.nodes.new('ShaderNodeTexImage');n.image=img;t.nodes.active=n;o.data.materials.clear();o.data.materials.append(mt);active(o);s.cycles.samples=smp;b=s.render.bake;b.margin=margin;b.margin_type='EXTEND'
    if hi is not None: hi.data.materials.clear();hi.data.materials.append(mt);hi.select_set(True)
    b.use_selected_to_active=hi is not None;b.cage_extrusion=.009;b.max_ray_distance=.022;hid=[q for q in s.objects if q not in(o,hi,also)]
    for q in hid: q.hide_render=True
    bpy.ops.object.bake(type=typ);a=np.empty(size*size*4,np.float32);img.pixels.foreach_get(a);bpy.data.images.remove(img)
    for q in hid: q.hide_render=False
    o.data.materials.clear();return a.reshape(size,size,4)
def webp(a,path,q=86):
    b=(np.clip(a[::-1],0,1)*255+.5).astype(np.uint8);h,w=b.shape[:2];subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-i','-','-c:v','libwebp','-quality',str(q),'-compression_level','5',path],input=b.tobytes(),check=True)
def half(a): return (a[::2,::2]+a[1::2,::2]+a[::2,1::2]+a[1::2,1::2])/4
def hsh(x,y,z): v=np.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-np.floor(v)
def noise(P): # гладкий шум −1…1
    i=np.floor(P);f=P-i;f=f*f*(3-2*f);r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+hsh(i[...,0]+a,i[...,1]+b,i[...,2]+c)*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r*2-1
def fbm(P,n=3): return sum(noise(P*2**i+i*7.3)*.5**i for i in range(n))/1.75
srgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])**2.2
# ---------- роспись: возвращает отношение цвета к палитре (1 — без изменений)
def paint_face(P,C,E,o): # P — точки кожи, C — центр головы, E — центры глаз
    ez=E[:,2].mean();x=np.abs(P[:,0]);z=P[:,2]-ez;y=P[:,1]-E[:,1].mean();f=o.get('fem',0);sk=1 if not f else .94;n=fbm(P*160);n2=fbm(P*38+3);n3=noise(P*np.array([900,900,300]));c=np.ones((len(P),3));fr=sm(.055,.01,y)
    mul=lambda m,rgb:np.multiply(c,1+m[:,None]*(np.array(rgb)-1),out=c)
    mul(np.clip(n2*.5+.5,0,1),(1.05,.98,.95));mul(np.clip(n*.5+.5,0,1)**2,(.95,.92,.90));cheek=np.exp(-((x-.043)/.020)**2-((z+.036*sk)/.022)**2)*fr;mul(cheek,(1.06,.86,.82));tip=np.exp(-(x/.014)**2-((z+.040*sk)/.013)**2)*fr;mul(tip,(1.05,.84,.80));ear=sm(.068,.078,x)*sm(-.05,-.03,z)*sm(.04,.02,z);mul(ear,(1.05,.82,.78))
    sock=np.exp(-((x-.034)/.021)**2-((z+.002)/.013)**2)*fr;mul(sock,(.80,.72,.74));bag=np.exp(-((x-.033)/.015)**2-((z+.016)/.005)**2)*fr;mul(bag,(.92,.85,.86))
    m0=-.0815*sk if not f else -.0725;lw=.026 if not f else .0245;up=.0085;dn=.0100
    if f: up=.0085;dn=.0095
    arch=1-(x/lw)**2;lip=np.where(z>m0,sm(1.05,.80,(z-m0)/(up*np.clip(arch,.05,1)**.6*(1+.18*np.exp(-((x-.007)/.005)**2)))),sm(1.05,.80,(m0-z)/(dn*np.clip(arch,.05,1)**.7)))*sm(1.0,.9,x/lw)*fr;mul(lip,(.92,.60,.60) if f else (.88,.68,.66));line=np.exp(-((z-m0+.0008)/.0011)**2)*sm(1.08,.95,x/lw)*fr;mul(line,(.42,.28,.28));nos=np.exp(-((x-.0075)/.0042)**2-((z-(m0+.0285*sk))/.0032)**2)*fr;mul(nos*.8,(.35,.24,.24))
    h=srgb(o['hair'])/srgb(o['skin'])
    bx=np.clip((x-.012)/.044,0,1);bz=(.0205 if not f else .0225)+.0055*np.sin(bx*2.5)-.004*bx**3;bw=(.0050 if not f else .0034)*(1-.55*bx**1.5)*sm(0,.12,bx+.04);st=noise(np.stack([P[:,0]*380+np.sign(P[:,0])*z*700,z*260,y*60],1));br=sm(1.15,.55,np.abs(z-bz)/bw+.35*st)*sm(1.0,.93,bx)*sm(.009,.013,x)*fr;mul(np.clip(br,0,1)*.88,h*1.1)
    for e in E: d=np.linalg.norm(P-e,axis=1);R=.0121;l=np.exp(-((d-R-.0006)/.0011)**2)*sm(.014,.011,np.abs(P[:,0]-e[0]))*sm(.004,-.004,y);mul(l*(.90 if f else .72)*np.where(z>-.001,1,.5),(.10,.08,.08))
    if o.get('stubble'): m=beardm(P,C)*(.62+.38*noise(P*np.array([1100,1100,700])));mul(np.clip(m,0,1)*o['stubble'],(h*.8+.10).clip(0,1))
    if o.get('scalp'): # коротко стриженные волосы
        d=P-C;az=np.abs(np.arctan2(d[:,0],-d[:,1]));el=np.arcsin(np.clip(d[:,2]/np.linalg.norm(d,axis=1),-1,1));ln=np.interp(az,[0,.75,.95,1.15,1.32,1.55,1.80,2.2,3.15],[.62,.56,.42,-.02,-.10,.16,.05,-.34,-.46]);m=sm(-.05,.06,el-ln+.05*st)*(.80+.20*n3);mul(np.clip(m*o['scalp'],0,1),h*1.05)
    if o.get('black'): m=sm(1.25,.65,np.hypot((x-.034)/.030,(z)/.020))+sm(.022,.006,x)*sm(.030,.010,np.abs(z));mul(np.clip(m,0,1)*.88*(.8+.2*n),(.12,.12,.13))
    if o.get('scar'): u=P[:,0]-.030-(z+.03)*.35;m=np.exp(-(u/.0011)**2)*sm(-.062,-.052,z)*sm(.034,.026,z)*(np.abs(z)>.009)*(P[:,0]>0);mul(m,(1.25,.95,.90))
    if o.get('old'): m=np.exp(-(((z-.052-.006*np.round((z-.052)/.011))%.011-.0055)/.0012)**2)*sm(.050,.030,x)*sm(.035,.042,z)*sm(.08,.07,z);mul(m*.5,(.72,.62,.60))
    return c
def beardm(P,C): # борода и усы, та же область, что у прядей
    x=np.abs(P[:,0]);z=P[:,2]-C[2];y=P[:,1]-C[1];jaw=sm(-.012-.55*(.075-x).clip(-.03,.05)*0-.043,-.078,z+.020*sm(.035,.065,x)-.052*sm(.052,.075,x));must=np.exp(-((z+.0725)/.008)**2)*sm(.034,.026,x)*sm(0,-.05,y);mouth=np.exp(-((z+.0815)/.0065)**4)*sm(.027,.020,x)*sm(0,-.05,y);return np.clip(np.maximum(jaw,must)*sm(.045,.015,y)*sm(-.150,-.132,z)*(1-mouth),0,1)
def paint_eye(P,E,iris,base):
    c=np.ones((len(P),3));e=E[np.argmin(np.stack([np.linalg.norm(P-a,axis=1) for a in E]),0)];d=P-e;r=np.hypot(d[:,0],d[:,2]);fr=d[:,1]<0;a=np.arctan2(d[:,2],d[:,0]);R=.0060;R=.0062;m=sm(R+.0004,R-.0003,r)*fr;fib=.72+.5*(.5+.5*np.sin(a*37+np.sin(a*11)*2))*sm(.0022,.0050,r);ir=.80*srgb(iris)/srgb(base)*fib[:,None]*(1.25-.75*sm(R*.72,R,r))[:,None];ir[r<.0029]=.010;s=.62*(1-.16*sm(.006,.0115,r)[:,None]*np.array([.5,1.1,1.1]));v=noise(np.stack([a*9,r*900,0*a],1));s=s*(1-.10*np.clip(v,0,1)*sm(.007,.011,r))[:,None]*np.array([1,.97,.96]);c=s*(1-m[:,None])+ir*m[:,None];return c*(1-.62*sm(.0005,.0085,d[:,2]))[:,None]*(1-.35*sm(.007,.0118,np.abs(d[:,0])))[:,None]
def seams(role,P,name): # швы: расстояние до линии, м
    x=np.abs(P[:,0]);y=P[:,1];z=P[:,2];L=[]
    if role=='cloth': L+=[np.where(x<.20,np.abs(y-.030)+9*(z>1.33),9),np.abs(x-.205-.05*sm(1.40,1.28,z)),np.where(x>.22,np.abs(z-1.430)+9*(y<-.05),9),np.where((x<.19)&(y>.03),np.abs(z-1.385),9),np.where((x>.42)&(x<.52),np.abs(np.abs(x-.47)-.035),9)]
    if role=='pants': L+=[np.where(x>.088,np.abs(y+.004),9),np.where(x<.088,np.abs(y+.010),9)+9*(z>.80),np.abs(z-.990),np.where((y<0),np.abs(np.abs(z-.525)-.085),9),np.where(z>.80,x+0*y,9)]
    return np.minimum.reduce(L) if L else np.full(len(P),9.)
def finish(k,name,out,tmp,opt,pal,team,C):
    t0=time.time();B=k.B;tick=lambda s:print(f'  {name}: {s} {time.time()-t0:.0f} с',flush=True);objs=[[],[]];hi=[];W=[];nv=0;Wf=[]
    ids_={id(d) for d in k.out};of=[];tw={};st={}
    for pi,d in enumerate(k.out): # парная деталь берёт развёртку у своей половины
        st[id(d)]=nv;x=d.get('twin')
        if x is not None and id(x) in ids_ and not(d['role'] in('hair','fur')): tw[id(x)]=nv;W.append(top4(d['W']));nv+=len(d['P']);continue
        o=mesh('p',d['P'],d['F']);fattr(o,'role',ROLES.index(d['role']));fattr(o,'part',pi+1);fattr(o,'team',0 if d['team'] is None else d['team']+1);a=o.data.attributes.new('vid','INT','POINT');a.data.foreach_set('value',np.arange(nv,nv+len(d['P']),dtype=np.int32));nv+=len(d['P']);W.append(top4(d['W']));tuft=d['role'] in('hair','fur') and d['edge']==180;fattr(o,'kind',3 if tuft else 1 if d['soft'] else 0)
        if not d['soft'] and d['edge']<180: o.data.set_sharp_from_angle(angle=math.radians(d['edge']))
        o.data.uv_layers.new(name='UVMap')
        if tuft: # пряди: одна общая полоска, корень темнее
            P=np.asarray(d['P']);n=len(o.data.loops);vi=np.empty(n,np.int32);o.data.loops.foreach_get('vertex_index',vi);u=np.zeros((n,2),np.float32);r=.35+.65*(vi%7)/6 if len(P)%7==0 and any(len(f)==3 for f in d['F']) and len(P)>90 else np.ones(n)*.8;r=np.where((len(P)%4==0)&(len(P)>400)&(len(P)%7!=0),.45+.55*((vi%4)==3),r);u[:,0]=.02+.9*r;u[:,1]=(1+STRIP)/2;o.data.uv_layers.active.data.foreach_set('uv',u.ravel());objs[1].append(o);continue
        if d['soft']:
            f=d.get('chart');q=len(o.data.polygons);cen=np.empty(q*3,np.float32);o.data.polygons.foreach_get('center',cen);nn=np.empty(q*3,np.float32);o.data.polygons.foreach_get('normal',nn);cen=cen.reshape(-1,3);nn=nn.reshape(-1,3)
            if f is not None:
                h=np.asarray(f(cen,nn),int);b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table()
                for e in b.edges:
                    if len(e.link_faces)==2 and h[e.link_faces[0].index]!=h[e.link_faces[1].index]: e.seam=True
                b.to_mesh(o.data);b.free();edit(o,lambda:(sel_all(),bpy.ops.uv.unwrap(method='CONFORMAL',margin=.002)))
            else: edit(o,lambda:(sel_all(),bpy.ops.uv.smart_project(angle_limit=math.radians(75),island_margin=.002)))
            if d['hi'] is not None: hi.append(mesh('h',*d['hi']))
            else: hi.append(dup(o,'h'))
        objs[0].append(o)
    W=np.concatenate(W);tv=-np.ones(len(W),int)
    for d in k.out:
        if id(d) in tw: tv[st[id(d)]:st[id(d)]+len(d['P'])]=np.arange(tw[id(d)],tw[id(d)]+len(d['P']))
    H=[o for o in objs[0] if getf(o,'kind')[0]==0];h=join(H) if len(H)>1 else H[0];edit(h,lambda:(sel_all(),bpy.ops.mesh.quads_convert_to_tris(quad_method='BEAUTY',ngon_method='BEAUTY'),bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.001,area_weight=.3)));a=join([h]+[o for o in objs[0] if o not in H]);tick('развёртка')
    # лицу — вдвое плотнее, прочее по площади
    edit(a,lambda:(sel_all(),bpy.ops.mesh.quads_convert_to_tris(quad_method='BEAUTY',ngon_method='BEAUTY'),bpy.ops.uv.select_all(action='SELECT'),bpy.ops.uv.average_islands_scale()));role=getf(a,'role');uv=np.empty(len(a.data.loops)*2,np.float32);l=a.data.uv_layers.active.data;l.foreach_get('uv',uv);uv=uv.reshape(-1,2);r3=np.repeat(role,3);s_=np.isin(r3,[ROLES.index('skin'),ROLES.index('eye')]);uv[s_]*=opt.get('face',1.9);kd=np.repeat(getf(a,'kind'),3);uv[(kd==1)&~s_]*=.92;l.foreach_set('uv',uv.ravel())
    edit(a,lambda:(sel_all(),bpy.ops.uv.select_all(action='SELECT'),bpy.ops.uv.pack_islands(margin=.0010,rotate=True,shape_method='AABB')));l=a.data.uv_layers.active.data;l.foreach_get('uv',u0:=np.empty(len(a.data.loops)*2,np.float32));uv=u0.reshape(-1,2);uv[:,1]*=STRIP;l.foreach_set('uv',uv.ravel());P=co(a);vv=np.empty(len(a.data.loops),np.int32);a.data.loops.foreach_get('vertex_index',vv);T=P[vv].reshape(-1,3,3);U=uv.reshape(-1,3,2);A3=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1).sum()/2;e1=U[:,1]-U[:,0];e2=U[:,2]-U[:,0];Au=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2;tx=math.sqrt(A3/Au)/SZ;tick(f'упаковка {Au:.2f}, {tx*1000:.2f} мм на точку')
    # запекание: детали второй стороны отодвинуты
    tm=getf(a,'team');off=np.zeros(len(P),bool);off[vv]=np.repeat(tm==2,3);P1=P.copy();P1[off,0]+=3;setco(a,P1);s=bpy.context.scene
    def aoN(t):
        def ao(dist,n_): n=t.nodes.new('ShaderNodeAmbientOcclusion');n.samples=n_;n.only_local=False;n.inputs['Distance'].default_value=dist;return n.outputs['AO']
        c=t.nodes.new('ShaderNodeCombineColor');t.links.new(ao(.11,16),c.inputs[0]);t.links.new(ao(.010,12),c.inputs[1]);return c.outputs[0]
    # вторые половины пар: зеркальная копия готовой сетки
    tq=tv[getv(a,'vid')];tw_=None
    if (tq>=0).any(): f3=np.empty(len(a.data.loops),np.int32);a.data.loops.foreach_get('vertex_index',f3);tw_=keep(dup(a,'twin'),(tq[f3.reshape(-1,3)]>=0).all(1));z=getv(tw_,'vid');tw_.data.attributes['vid'].data.foreach_set('value',tv[z].astype(np.int32));q_=co(tw_);far=q_[:,0]>2;q_[far,0]-=3;q_[:,0]*=-1;q_[far,0]-=3;setco(tw_,q_);tw_.data.flip_normals()
    li=[k.ni[x] for x in('thigh_l','calf_l','foot_l','ball_l')];ri=[k.ni[x] for x in('thigh_r','calf_r','foot_r','ball_r')]
    def opened(o): # ноги врозь: иначе они затеняют друг друга
        q=co(o);w=W[getv(o,'vid')];fr=np.where(q[:,0]>2,3,np.where(q[:,0]<-2,-3,0));q[:,0]-=fr;r=q.copy()
        for ix,s_ in((li,1),(ri,-1)): J=np.array([s_*.089,0,.932]);R=axis_rot((0,1,0),-s_*.24);d=(q-J)@R.T+J-q;r+=d*w[:,ix].sum(1)[:,None]
        r[:,0]+=fr;setco(o,r);return q+np.c_[fr,0*fr,0*fr]
    kp=[(o,opened(o)) for o in(a,tw_) if o is not None];AO=emit(a,aoN,SZ,flt=False,smp=10,also=tw_);[setco(o,q) for o,q in kp];tick('затенение')
    pos=emit(a,lambda t:t.nodes.new('ShaderNodeNewGeometry').outputs['Position'],SZ,margin=0)
    def idn(t): n=t.nodes.new('ShaderNodeAttribute');n.attribute_name='role';m=t.nodes.new('ShaderNodeAttribute');m.attribute_name='part';c=t.nodes.new('ShaderNodeCombineXYZ');t.links.new(n.outputs['Fac'],c.inputs[0]);t.links.new(m.outputs['Fac'],c.inputs[1]);return c.outputs[0]
    ids=emit(a,idn,SZ,margin=0);uc=uv.reshape(-1,3,2).mean(1);uc[:,0]=uc[:,0]*SZ;uc[:,1]*=SZ;pf=getf(a,'part');fa=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1);hit=np.round(ids[np.clip(uc[:,1].astype(int),0,SZ-1),np.clip(uc[:,0].astype(int),0,SZ-1),1]).astype(int);bad=(hit!=pf)&(hit>0);print(f'  {name}: чужая развёртка у {fa[bad].sum()/fa.sum()*100:.2f} % площади',sorted({(k.out[i-1]["role"]) for i in pf[bad&(fa>2e-5)]}))
    cov=pos[...,3]>.5;rid=np.where(cov,np.round(ids[...,0]),-1).astype(int);part=np.where(cov,np.round(ids[...,1]),0).astype(int);tick('координаты')
    so=keep(dup(a,'soft'),getf(a,'kind')==1);hj=join(hi) if len(hi)>1 else hi[0];hj.data.polygons.foreach_set('use_smooth',[True]*len(hj.data.polygons));nm=emit(so,None,SZ,hj,'NORMAL',False,2)[...,:3]*2-1;bad=(nm[...,2]<.30)|~np.isin(part,[i+1 for i,d in enumerate(k.out) if d['soft']]);nm[bad]=(0,0,1);tick('рельеф')
    hd=keep(dup(a,'hard'),(getf(a,'kind')==0));hd.data.attributes['part'].name='oid';ed_=K.edges(hd,SZ//2,.0030);[bpy.data.objects.remove(q) for q in(so,hj,hd)];tick('кромки')
    # швы и роспись
    Hh=np.zeros((SZ,SZ),np.float32);col=np.ones((SZ,SZ,3),np.float32);cav=AO[...,1].copy()
    for r in('cloth','pants','soft','scarf'): q=rid==ROLES.index(r);AO[q,0]=.34+.66*AO[q,0];cav[q]=.45+.55*cav[q] # складки в исходной позе плотнее, чем в игре
    for r in('cloth','pants'):
        q=rid==ROLES.index(r);p=pos[q][:,:3].astype(float)
        if not len(p): continue
        soft=np.isin(part[q],[i+1 for i,d in enumerate(k.out) if d['soft']==1 and d.get('chart') in(CH_J,CH_P)]);d=np.where(soft,seams(r,p,name),9);run=p[:,2]*.7+p[:,0]*.8+p[:,1]*.5;st=np.exp(-((np.abs(d)-.0055)/.0011)**2)*(np.sin(run*2*np.pi/.0052)>-.2);Hh[q]=-.0011*np.exp(-(d/.0014)**2)+.0006*sm(.0085,.006,np.abs(d))*(np.abs(d)>.0015)-.00035*st;cav[q]*=1-.45*np.exp(-(d/.0016)**2)-.18*st
        w=fbm(p*9+5);col[q]*=(1+.07*w)[:,None];dust=sm(.42,.16,p[:,2])*(.45+.55*np.clip(fbm(p*22),0,1)) if r=='pants' else 0*p[:,0];col[q]*=1+dust[:,None]*np.array([.22,.17,.10])*opt.get('dust',1)
        if opt.get('camo'): # свой пятнистый рисунок: крупные пятна и рваные мазки
            pp=p*np.array([1,1,1.5])
            for fq,th,cc,sd in opt['camo']: m=sm(th-.03,th+.03,fbm(pp*fq+sd,3)+.18*noise(pp*fq*5+sd));col[q]=col[q]*(1-m[:,None])+m[:,None]*np.array(cc)
    q=(rid==ROLES.index('cap'));p=pos[q][:,:3].astype(float)
    if len(p) and opt.get('capseam'): a_=np.arctan2(p[:,0]-C[0],-(p[:,1]-C[1]));rr=np.hypot(p[:,0]-C[0],p[:,1]-C[1]);d=np.abs((a_/(math.pi/3)-.5)%1-.5)*(math.pi/3)*rr+9*(p[:,2]<C[2]+.030);Hh[q]=-.0012*np.exp(-(d/.0014)**2)+.0006*sm(.0085,.006,d)*(d>.0015);cav[q]*=1-.4*np.exp(-(d/.0016)**2)
    E=B.eye.mean(1);q=rid==ROLES.index('skin')
    if q.any(): col[q]=paint_face(pos[q][:,:3].astype(float),C,E,{**opt.get('skin',{}),'hair':pal['hair'],'skin':pal['skin']})
    q=rid==ROLES.index('eye')
    if q.any(): col[q]=paint_eye(pos[q][:,:3].astype(float),E,opt.get('iris','#6b4a2b'),pal['eye'])
    for r in('boot','boot2','rubber'):
        q=rid==ROLES.index(r);p=pos[q][:,:3].astype(float)
        if len(p): d=sm(.16,.01,p[:,2])*(.5+.5*np.clip(fbm(p*30)*1.6,0,1))*(p[:,2]<.35);col[q]*=1+d[:,None]*np.array([.75,.58,.38])*opt.get('dust',1)
    # рельеф швов → наклон нормали, только внутри детали
    def grad(a,ax): f=np.roll(a,-1,ax)-a;g=a-np.roll(a,1,ax);sf=np.roll(part,-1,ax)==part;sg=np.roll(part,1,ax)==part;return (np.where(sf,f,0)+np.where(sg,g,0))/np.maximum(sf*1.+sg*1.,1)/tx
    nm[...,0]-=grad(Hh,1)*.8;nm[...,1]-=grad(Hh,0)*.8;nm/=np.linalg.norm(nm,axis=2,keepdims=True)
    def bleed(a,n=6): # за край островов
        f=cov.copy();a=a.copy()
        for _ in range(n):
            for dx,ax in((1,0),(-1,0),(1,1),(-1,1)): g=np.roll(f,dx,ax)&~f;a[g]=np.roll(a,dx,ax)[g];f=f|g
        return a
    col=bleed(col);nm=bleed(nm);cav=bleed(cav);y0=int(SZ*STRIP)+1;ramp=np.linspace(0,1,SZ)[None];AO[y0:,:,0]=np.clip(ramp*1.08,0,1);cav[y0:]=np.clip(ramp*1.2,0,1);nm[y0:]=(0,0,1);col[y0:]=1
    os.makedirs(out,exist_ok=True);webp(np.dstack([nm[...,0]*.5+.5,nm[...,1]*.5+.5,AO[...,0]]),f'{out}/{name}_n.webp',88);ed2=ed_;webp(np.dstack([ed2,half(cav),half(cav)*0+.5]),f'{out}/{name}_m.webp',84);webp(half(np.clip(col,0,2)**(1/2.2)*.7296),f'{out}/{name}_c.webp',88);tick('текстуры')
    # сетки: подробная, средняя, дальняя
    setco(a,P);L_=[a]+objs[1]
    if tw_ is not None: q_=co(tw_);q_[q_[:,0]<-2,0]+=3;setco(tw_,q_);L_.append(tw_)
    full=join(L_) if len(L_)>1 else a;active(full);edit(full,lambda:(sel_all(),bpy.ops.mesh.quads_convert_to_tris(quad_method='BEAUTY',ngon_method='BEAUTY')));from mathutils.kdtree import KDTree;Pf=co(full);vid=getv(full,'vid');kt=KDTree(len(Pf));[kt.insert(p,i) for i,p in enumerate(Pf)];kt.balance();bin_=Bin(id=name,v=2,roles=ROLES,pal=[{**pal,**t} for t in team],lod=[])
    for li,tgt in enumerate((0,opt.get('mid',30000),5600)):
        o=dup(full,'l')
        if li:
            q=getf(o,'role');kd=getf(o,'kind');drop=np.zeros(len(q),bool)
            if li==2: pt=getf(o,'part');big={i+1 for i,d in enumerate(k.out) if np.linalg.norm(np.ptp(d['P'],0))>.055};drop=~np.isin(pt,list(big))|np.isin(q,[ROLES.index(x) for x in('mark','eye')])|((kd==3)&(np.random.default_rng(1).random(len(q))<.0))
            tuf=(kd==3)
            if tuf.any(): g=np.arange(len(q));drop|=tuf&((getf(o,'part')*0+ (np.cumsum(np.ones(len(q)))//(9 if li==1 else 9))%(2 if li==1 else 7)!=0))
            keep(o,~drop);n=len(o.data.polygons);active(o);mod(o,'WELD',merge_threshold=.00002);apply(o);decimate(o,min(1,tgt/len(o.data.polygons)));edit(o,lambda:(sel_all(),bpy.ops.mesh.quads_convert_to_tris()));Pl=co(o);Wl=np.zeros((len(Pl),W.shape[1]))
            for i,p in enumerate(Pl): L=kt.find_n(p,3);w=np.array([1/(x[2]+.0005) for x in L]);w/=w.sum();Wl[i]=w@W[vid[[x[1] for x in L]]]
            o.data.set_sharp_from_angle(angle=math.radians(52));wv=Wl
        else: wv=W[vid]
        w0=len(o.data.vertices);sp=o.data.attributes.new('sv','INT','POINT');sp.data.foreach_set('value',np.arange(w0,dtype=np.int32));mod(o,'EDGE_SPLIT',use_edge_angle=False,use_edge_sharp=True);mod(o,'WEIGHTED_NORMAL',mode='FACE_AREA_WITH_ANGLE',weight=60,keep_sharp=False);apply(o);sv=getv(o,'sv');wv=wv[sv];rf=getf(o,'role');g=corners(o,extra=np.repeat(rf,3)[:,None]);tm=getf(o,'team')[g['poly']];od=np.argsort(tm,kind='stable');I=g['I'][od];ro=np.repeat(rf,3)[g['loop']];i,w=quant_w(wv[g['v']]);Pg=g['P']@g2b;Ng=g['N']@g2b;q=float(np.abs(Pg).max()/32000)
        bin_.h['lod'].append(dict(n=len(Pg),q=q,sets=[int((tm==t).sum()) for t in(0,1,2)],p=bin_.put(np.round(Pg/q).astype(np.int16)),nr=bin_.put(np.c_[np.round(Ng*127),ro].astype(np.int8)),uv=bin_.put(np.round(np.clip(g['uv'],0,1)*65535).astype(np.uint16)),bi=bin_.put(i.astype(np.uint8)),bw=bin_.put(w.astype(np.uint8)),ix=bin_.put(I.ravel().astype(np.uint16 if len(Pg)<65536 else np.uint32))));print(f'  {name}: уровень {li}: точек {len(Pg)}, треугольников {len(I)}');bpy.data.objects.remove(o)
    bin_.save(f'{out}/{name}.bin');tick('готово')
