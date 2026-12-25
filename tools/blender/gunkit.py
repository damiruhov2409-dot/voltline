# Набор для сборки оружия: профили с фасками, трубы, планки, винты, надписи. Оси: x вперёд, y вверх, z вправо; метры.
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from vb import *
import bmesh
ROLES=['body','alt','wood','metal','light','rubber','grip','mark','glass','brass','red']
class G: part='main';out=[];piv={}
def pivot(n,x,y,z=0): G.piv[n]=[x,y,z]
def part(n): G.part=n
def put(o,role): G.out.append((o,G.part,role));return o
def rc(pts,n=4): # скругление углов: (x,y[,r])
    out=[];m=len(pts)
    for i in range(m):
        p=np.array(pts[i][:2],float);r=pts[i][2] if len(pts[i])>2 else 0
        if r<=0: out.append(p);continue
        a=np.array(pts[i-1][:2],float)-p;b=np.array(pts[(i+1)%m][:2],float)-p;la=np.linalg.norm(a);lb=np.linalg.norm(b);a/=la;b/=lb;c=np.clip(a@b,-.9999,.9999);h=math.acos(c)/2;d=min(r/math.tan(h),la*.48,lb*.48);r=d*math.tan(h);s=p+a*d;e=p+b*d;ce=p+(a+b)/np.linalg.norm(a+b)*(r/math.sin(h));u=s-ce;v=e-ce;t=math.acos(np.clip(u@v/(r*r),-1,1))
        for k in range(n+1): f=k/n;w=(math.sin((1-f)*t)*u+math.sin(f*t)*v)/max(math.sin(t),1e-9);out.append(ce+w)
    return out
def _bm(b,name): m=bpy.data.meshes.new(name);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(m);b.free();m.polygons.foreach_set('use_smooth',[True]*len(m.polygons));return link(bpy.data.objects.new(name,m))
def bev(o,w=.0010,seg=2,ang=32):
    if w>0: mod(o,'BEVEL',width=w,segments=seg,limit_method='ANGLE',angle_limit=math.radians(ang),harden_normals=False,use_clamp_overlap=True,miter_outer='MITER_ARC')
    return o
def raw_ext(pts,z0,z1,half=None): # выдавленный профиль; half(x,y) — полуширина в точке
    b=bmesh.new();A=[];B=[];cz=(z0+z1)/2
    for x,y in pts: h=(z1-z0)/2 if half is None else half(x,y);A.append(b.verts.new((x,y,cz-h)));B.append(b.verts.new((x,y,cz+h)))
    n=len(pts);b.faces.new(A);b.faces.new(B[::-1])
    for i in range(n): b.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n]))
    return _bm(b,'e')
def cut(o,*tools): # вычитание
    for t in tools:
        m=o.modifiers.new('b','BOOLEAN');m.operation='DIFFERENCE';m.solver='EXACT';m.object=t;active(o);bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(t)
    return o
def ext(pts,w,role,z=0,bv=.0010,seg=2,n=4,half=None,cuts=(),ang=32): o=raw_ext(rc(pts,n),z-w/2,z+w/2,half);cut(o,*cuts);return put(bev(o,bv,seg,ang),role)
def box(x0,x1,y0,y1,w,role,z=0,bv=.0008,seg=2,r=0,cuts=()): return ext([(x0,y0,r),(x1,y0,r),(x1,y1,r),(x0,y1,r)],w,role,z,bv,seg,cuts=cuts)
def tb(x0,x1,y0,y1,z0,z1): return raw_ext([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1) # ящик-резец
def ring_mesh(R,caps=True,close=False): # кольца точек → сетка
    b=bmesh.new();V=[[b.verts.new(tuple(map(float,p))) for p in r] for r in R];n=len(R[0]);m=len(R)
    for i in range(m if close else m-1):
        for j in range(n): b.faces.new((V[i][j],V[i][(j+1)%n],V[(i+1)%m][(j+1)%n],V[(i+1)%m][j]))
    if caps and not close: b.faces.new(V[0][::-1]);b.faces.new(V[-1])
    return _bm(b,'r')
def lathe(pr,role,y=0,z=0,seg=28,axis='x',at=0,bv=0,closed=False): # тело вращения: (вдоль, радиус)
    R=[]
    for x,r in pr:
        r=max(r,1e-5);t=np.arange(seg)/seg*2*np.pi+np.pi/seg;c,s=np.cos(t)*r,np.sin(t)*r
        R.append(np.c_[np.full(seg,x),y+c,z+s] if axis=='x' else np.c_[at+c,y+s,np.full(seg,x)] if axis=='z' else np.c_[at+c,np.full(seg,x),z+s])
    o=ring_mesh(R,not closed,closed);return put(bev(o,bv,2),role) if role else o
def rod(x0,x1,r,role,y=0,z=0,seg=28,c=.0008,bore=0): # стержень с фаской, с отверстием
    c=min(c,r*.4,(x1-x0)*.4)
    if bore: return lathe([(x0,bore),(x0,r-c),(x0+c,r),(x1-c,r),(x1,r-c),(x1,bore+c*.6),(x1-c*.6,bore),(x1-min(.03,(x1-x0)*.7),bore*.98)],role,y,z,seg)
    return lathe([(x0,r-c),(x0+c,r),(x1-c,r),(x1,r-c)],role,y,z,seg)
def pin(x,y,w,r,role='metal',z=0,seg=18,c=.0005): c=min(c,r*.4);return lathe([(z-w/2,r-c),(z-w/2+c,r),(z+w/2-c,r),(z+w/2,r-c)],role,y,axis='z',at=x,seg=seg)
def tubez(x,y,w,r,z=0,seg=24): return lathe([(z-w/2,r),(z+w/2,r)],None,y,axis='z',at=x,seg=seg) # резец поперёк
def tubex(x0,x1,r,y,z=0,seg=24): return lathe([(x0,r),(x1,r)],None,y,z,seg)
def slot(x0,x1,y0,y1,w,z=0): # резец-окно со скруглёнными концами
    r=min(x1-x0,y1-y0)*.499;return raw_ext(rc([(x0,y0,r),(x1,y0,r),(x1,y1,r),(x0,y1,r)],5),z-w/2,z+w/2)
_SC={}
def screw(x,y,z,side,r=.0032,role='metal',h=.0011,kind='hex'): # головка винта с утопленным шлицем
    k=(round(r,5),h,kind)
    if k not in _SC:
        o=lathe([(-.001,r),(h*.55,r),(h,r*.82)],None,0,axis='z',at=0,seg=20);q=lathe([(h*.15,r*.5),(h+.002,r*.5)],None,0,axis='z',at=0,seg=6) if kind=='hex' else raw_ext([(-r*.16,-r*1.2),(r*.16,-r*1.2),(r*.16,r*1.2),(-r*.16,r*1.2)],h*.35,h+.002);cut(o,q);_SC[k]=o.data.copy();bpy.data.objects.remove(o)
    m=_SC[k].copy();o=link(bpy.data.objects.new('s',m));P=co(o)
    if side<0: P=P*np.array([1,1,-1]);setco(o,P);m.flip_normals()
    setco(o,co(o)+np.array([x,y,z]));return put(o,role)
def rail(x0,x1,y,role,up=1,w=.0211,z=0,vert=0,h=.0092): # планка с поперечными пазами. vert: ±1 — сбоку
    p=.01001;n=int((x1-x0-.004)/p);s0=x0+((x1-x0)-n*p)/2+p*.5;st=[(x0,1)]
    for i in range(n): a=s0+i*p-.00262;b=a+.00524;st+=[(a,1),(a,0),(b,0),(b,1)]
    st.append((x1,1));hw=w/2;pr=lambda t:[(-hw*.74,0),(-hw*.74,h*.30),(-hw,h*.56),(-hw,h*.66),(-hw*.75,h) if t else(-hw*.97,h*.69),(hw*.75,h) if t else(hw*.97,h*.69),(hw,h*.66),(hw,h*.56),(hw*.74,h*.30),(hw*.74,0)]
    R=[]
    for x,t in st:
        q=pr(t);R.append([(x,y+up*b,z+a) if not vert else(x,y+a,z+vert*b) for a,b in q])
    return put(bev(ring_mesh(R),.00035,1,40),role)
def loft(sec,role,n=28,p=2.6,bv=0,sub=0,ax='path'): # сечения (x,y,наклон,полудлина вдоль x',полуширина z[,степень]); наклон 0 — сечение горизонтально
    R=[];t=np.arange(n)/n*2*np.pi
    for s in sec:
        x,y,a,hx,hz=s[:5];q=s[5] if len(s)>5 else p;c,d=np.cos(t),np.sin(t);k=(np.abs(c)**q+np.abs(d)**q)**(-1/q);u=c*k*hx;v=d*k*hz;R.append(np.c_[x+u*math.cos(a),y+u*math.sin(a),v])
    o=ring_mesh(R)
    if sub: subsurf(o,sub)
    return put(bev(o,bv,3,45),role)
def smoothsec(keys,n): # сглаженная вставка сечений между ключевыми
    K_=np.array([list(k)+[2.6]*(6-len(k)) for k in keys],float);t=np.linspace(0,len(K_)-1,n);o=[]
    for u in t:
        i=min(int(u),len(K_)-2);f=u-i;a=K_[max(i-1,0)];b=K_[i];c=K_[i+1];d=K_[min(i+2,len(K_)-1)];o.append(.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f**3))
    return o
def pgrip(x,y,a,L,hd,hw,role='grip',flare=.12,fing=1,back=.004,cap='body',top=.0): # пистолетная рукоять: x,y — верх, a — наклон назад
    ca,sa=math.cos(a),math.sin(a);K_=[]
    for t in np.linspace(0,1,13):
        d=t*L-top;swell=math.exp(-((t-.42)/.26)**2);w=hw*(.90+.14*swell+flare*.5*max(0,t-.75)*4);f=(math.cos(t*L/.0195*2*math.pi)*.0011 if fing and .12<t<.86 else 0);h=hd*(.98+.06*swell+flare*max(0,t-.78)*3);bk=back*math.exp(-((t-.08)/.14)**2);K_.append((x-sa*d-bk*.5+f*.5,y-ca*d,-a*.0+(-a),h+bk*.5+f*.5,w,2.5))
    o=loft(smoothsec(K_,34),role,n=36);d=L-top;pl=loft([(x-sa*(d-.001),y-ca*(d-.001),-a,hd*(1.02+flare*.7),hw*(1.02+flare*.55),2.8),(x-sa*(d+.004),y-ca*(d+.004),-a,hd*(1.02+flare*.7),hw*(1.02+flare*.55),2.8)],cap,n=36,bv=.0012);return o
def trigger(x,y,h=.024,role='metal',curve=1): # спуск: верх в точке x,y
    p=[(x-.004,y+.004),(x+.005,y+.004),(x+.0042,y-h*.30),(x+.0068,y-h*.62),(x+.0112,y-h*.92,.001),(x+.0092,y-h,.001),(x+.0042,y-h*.74),(x+.0008,y-h*.42)] if curve else [(x-.003,y+.004),(x+.005,y+.004),(x+.0062,y-h,.0012),(x+.0022,y-h,.0012)];return ext(p,.0068,role,bv=.0011,seg=3)
def guard(x0,x1,y,d,w=.0125,t=.0026,role='body',fr=.010,rr=.008,slope=.0): # скоба: снизу от y на глубину d
    a=[(x0,y),(x0-slope,y-d,rr),(x1,y-d,fr),(x1+.002,y)];b=[(x1+.002-t,y),(x1-t,y-d+t,fr-t*.8),(x0-slope+t,y-d+t,rr-t*.6),(x0+t,y)];return ext(a+b,w,role,bv=.0008)
def text(s,x,y,z,size,side=1,role='mark',ang=0,font=None,align='LEFT'): # маркировка: плоские знаки на поверхности
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size;c.align_x=align;c.resolution_u=2;c.space_character=1.08;o=link(bpy.data.objects.new('t',c));bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();m=bpy.data.meshes.new_from_object(o.evaluated_get(dg));bpy.data.objects.remove(o);q=link(bpy.data.objects.new('t',m));P=co(q)*np.array([.86,1,1]);R=axis_rot((0,0,1),ang)
    P=P@R.T
    if side<0: P=np.c_[-P[:,0],P[:,1],-P[:,2]]
    setco(q,P+np.array([x,y,z+side*.00006]));return put(q,role)
def poly(pts,z,side,role='mark'): b=bmesh.new();v=[b.verts.new((x,y,z+side*.00006)) for x,y in (pts if side>0 else pts[::-1])];b.faces.new(v);m=bpy.data.meshes.new('p');b.normal_update();b.to_mesh(m);b.free();return put(link(bpy.data.objects.new('p',m)),role)
def volt(x,y,s,z,side,role='mark'): return poly([(x+a*s*side,y+b*s) for a,b in((.15,1),(.55,1),(.28,.25),(.62,.25),(-.25,-1),(.02,-.12),(-.32,-.12))][::(1 if side>0 else 1)],z,side,role)
def serr(x0,x1,n,y0,y1,w,dep=.0009,lean=0,z=0): # резцы насечки на боках
    out=[];p=(x1-x0)/n
    for i in range(n):
        a=x0+p*i;q=[(a,y0),(a+p*.52,y0),(a+p*.52+lean,y1),(a+lean,y1)]
        for s in(-1,1): out.append(raw_ext(q,z+s*(w/2)-dep,z+s*(w/2)+dep))
    return out
def sling(x,y,z=0,r=.009,role='metal',w=.0024): # антабка
    R=[];t=np.linspace(0,2*np.pi,28,endpoint=False)
    for a in t: c=np.array([x,y-r*.9,z]);d=np.array([math.cos(a),0,0])*r*1.25+np.array([0,math.sin(a),0])*r*.75;e=d/np.linalg.norm(d);R.append([c+d+e*math.cos(b)*w/2+np.array([0,0,1])*math.sin(b)*w/2 for b in np.arange(8)/8*2*np.pi])
    return put(ring_mesh(R,False,True),role)
def spring(x0,x1,r,n,role='metal',y=0,z=0,w=.0009):
    R=[];m=n*16
    for i in range(m+1): t=i/m;a=t*n*2*np.pi;c=np.array([x0+(x1-x0)*t,y+math.cos(a)*r,z+math.sin(a)*r]);e=np.array([0,math.cos(a),math.sin(a)]);R.append([c+e*math.cos(b)*w+np.array([1,0,0])*math.sin(b)*w for b in np.arange(6)/6*2*np.pi])
    return put(ring_mesh(R),role)
def curvemag(x,y,w,d,L,curve,role='body',lean=0,ribs=1,n=9,foot='alt',taper=0): # магазин дугой: x,y — центр верха, d — глубина вдоль ствола, curve — изгиб вперёд
    A=[];B=[];c=lambda t:(x+lean*t*L+curve*t*t,y-t*L+.0*t);
    for i in range(n+1):
        t=i/n;p=np.array(c(t));q=np.array([lean*L+2*curve*t,-L]);q/=np.linalg.norm(q);nn=np.array([-q[1],q[0]]);h=d/2*(1-taper*t);A.append(tuple(p+nn*h));B.append(tuple(p-nn*h))
    o=ext(A+B[::-1],w,role,bv=.0026,seg=3)
    if ribs: # продольные рёбра и выштамповки по бокам
        for off,ww in((-.23,.12),(.23,.12)):
            a2=[];b2=[]
            for i in range(n+1):
                t=.10+.80*i/n;p=np.array(c(t));q=np.array([lean*L+2*curve*t,-L]);q/=np.linalg.norm(q);nn=np.array([-q[1],q[0]]);a2.append(tuple(p+nn*d*(off+ww)));b2.append(tuple(p+nn*d*(off-ww)))
            for s in(-1,1): ext(a2+b2[::-1],.0022,role,z=s*(w/2),bv=.0009)
    t=1;p=np.array(c(1));q=np.array([lean*L+2*curve,-L]);q/=np.linalg.norm(q);nn=np.array([-q[1],q[0]]);h=d/2*(1-taper);e=[p+nn*(h+.0025),p+nn*(h+.0025)+q*.0075,p-nn*(h+.0025)+q*.0075,p-nn*(h+.0025)];ext([(*v,.002) for v in e],w+.004,foot,bv=.0014);return c
def rounds(x,y,n=2,a=.0,r=.0045,L=.028,z=.0035,role='brass'): # верхние патроны в магазине
    for i in range(n): s=1 if i%2 else -1;lathe([(x-L*.5,r*.9),(x-L*.5+.001,r),(x+L*.12,r),(x+L*.2,r*.7)],role,y-i*r*1.6,s*z);lathe([(x+L*.2,r*.66),(x+L*.32,r*.6),(x+L*.45,r*.34),(x+L*.5,r*.1)],'red' if role=='red' else 'brass',y-i*r*1.6,s*z)
# ---------- сборка файла
def finish(name,out,tmp,size=2048,meta=None,lod=5200):
    groups=[];objs=[]
    for o,p,r in G.out:
        if len(o.modifiers): apply(o)
        k=(p,r)
        if k not in groups: groups.append(k)
        a=o.data.attributes.new('gid','INT','FACE');a.data.foreach_set('value',np.full(len(o.data.polygons),groups.index(k),np.int32));a=o.data.attributes.new('oid','INT','FACE');a.data.foreach_set('value',np.full(len(o.data.polygons),len(objs),np.int32));o.data.materials.clear();objs.append(o)
    a=join(objs);a.name='gun';m=a.data
    # твёрдые грани остаются резкими, фаски — гладкими
    active(a);mod(a,'EDGE_SPLIT',split_angle=math.radians(38),use_edge_sharp=False);w=mod(a,'WEIGHTED_NORMAL',mode='FACE_AREA_WITH_ANGLE',weight=60,keep_sharp=False);apply(a)
    edit(a,lambda:(sel_all(),bpy.ops.mesh.quads_convert_to_tris(quad_method='BEAUTY',ngon_method='BEAUTY'),bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0015,area_weight=.3,scale_to_bounds=False)))
    m=a.data;gid=np.empty(len(m.polygons),np.int32);m.attributes['gid'].data.foreach_get('value',gid);ps=sorted({p for p,_ in groups});ng=len(m.polygons);gi=np.empty(ng,np.int32);m.attributes['gid'].data.foreach_get('value',gid0:=gi);vv=np.empty(ng*3,np.int32);m.polygons.foreach_get('vertices',vv);P0=co(a);off=np.zeros(len(P0));off[vv]=np.repeat(np.array([0 if p=='main' else 1+ps.index(p) for p,_ in groups])[gi],3) # подвижные детали запекаются порознь
    P1=P0.copy();P1[:,2]+=off;setco(a,P1);bake_masks(a,tmp+f'/{name}_m.png',size,name);setco(a,P0)
    B=Bin(id=name,parts=[],lod=[],piv=G.piv,**(meta or {}));n=write(B,a,groups,'parts')
    # дальняя модель: та же развёртка, без надписей, около lod треугольников
    l=dup(a,'lod');active(l);mod(l,'WELD',merge_threshold=.00001);apply(l);bm=bmesh.new();bm.from_mesh(l.data);lay=bm.faces.layers.int['gid'];bmesh.ops.delete(bm,geom=[q for q in bm.faces if groups[q[lay]][1]=='mark'],context='FACES');bm.to_mesh(l.data);bm.free();decimate(l,min(1,lod/max(1,len(l.data.polygons))));mod(l,'EDGE_SPLIT',split_angle=math.radians(44),use_edge_sharp=False);mod(l,'WEIGHTED_NORMAL',mode='FACE_AREA_WITH_ANGLE',weight=60,keep_sharp=False);apply(l);k=write(B,l,groups,'lod')
    B.save(out+f'/{name}.bin');print(name,'треугольников',n,'вдали',k,'групп',len(groups));return a
def write(B,a,groups,key):
    m=a.data;gid=np.empty(len(m.polygons),np.int32);m.attributes['gid'].data.foreach_get('value',gid);ls=np.repeat(gid,[p.loop_total for p in m.polygons]);g=corners(a,extra=ls[:,None]);cg=ls[g['loop']];T_=0
    for i,(p,r) in enumerate(groups):
        t=g['I'][cg[g['I'][:,0]]==i]
        if not len(t): continue
        u,inv=np.unique(t,return_inverse=True);P_=g['P'][u];T_+=len(t);n=len(P_);k=float(np.abs(P_).max()/32000)
        B.h[key].append(dict(part=p,role=r,n=n,q=k,p=B.put(np.round(P_/k).astype(np.int16)),nr=B.put(np.round(g['N'][u]*127).astype(np.int8)),uv=B.put(np.round(np.clip(g['uv'][u],0,1)*65535).astype(np.uint16)),ix=B.put(inv.ravel().astype(np.uint16 if n<65536 else np.uint32))))
    return T_
def bake_masks(o,path,size,name): # R — затенение, G — выпуклые кромки, B — щели
    s=bpy.context.scene;mt=bpy.data.materials.new('mk');mt.use_nodes=True;t=mt.node_tree;t.nodes.clear()
    def ao(dist,smp): n=t.nodes.new('ShaderNodeAmbientOcclusion');n.samples=smp;n.inside=False;n.only_local=False;n.inputs['Distance'].default_value=dist;return n.outputs['AO']
    c=t.nodes.new('ShaderNodeCombineColor');t.links.new(ao(.045,24),c.inputs[0]);t.links.new(ao(.0045,16),c.inputs[2]);e=t.nodes.new('ShaderNodeEmission');t.links.new(c.outputs[0],e.inputs[0]);u=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],u.inputs[0])
    img=bpy.data.images.new('mk',size,size);img.colorspace_settings.name='Non-Color';n=t.nodes.new('ShaderNodeTexImage');n.image=img;t.nodes.active=n;o.data.materials.append(mt);active(o);s.cycles.samples=12;s.render.bake.margin=6;s.render.bake.margin_type='EXTEND';s.render.bake.use_selected_to_active=False;bpy.ops.object.bake(type='EMIT')
    a=np.empty(size*size*4,np.float32);img.pixels.foreach_get(a);a=a.reshape(size,size,4);a[...,1]=edges(o,size);a[...,3]=1;img.pixels.foreach_set(a.ravel());img.filepath_raw=path;img.file_format='PNG';img.save()
def edges(o,size,r=.0017): # сумма углов выпуклых рёбер рядом с точкой: 1 — острая кромка, 0 — плоскость или впадина
    m=o.data;nf=len(m.polygons);F=np.empty(nf*3,np.int32);m.polygons.foreach_get('vertices',F);F=F.reshape(-1,3);oid=np.empty(nf,np.int32);m.attributes['oid'].data.foreach_get('value',oid);P=co(o);fn=np.empty(nf*3,np.float32);m.polygons.foreach_get('normal',fn);fn=fn.reshape(-1,3);uv=np.empty(len(m.loops)*2,np.float32);m.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2)*size-.5
    _,w=np.unique(np.c_[np.round(P[F.ravel()]*2e6).astype(np.int64),np.repeat(oid,3)],axis=0,return_inverse=True);w=w.reshape(-1,3);cen=P[F].mean(1);E={}
    for f in range(nf):
        for k in range(3): a,b=int(w[f,k]),int(w[f,(k+1)%3]);E.setdefault((a,b) if a<b else (b,a),[]).append((f,k))
    seg=[];byv={}
    for q in E.values():
        if len(q)!=2: continue
        (f,k),(g,_)=q;d=float(np.clip(fn[f]@fn[g],-1,1));th=math.acos(d)
        if th<.17 or fn[f]@(cen[g]-cen[f])>-1e-9: continue
        i=len(seg);seg.append((*P[F[f,k]],*P[F[f,(k+1)%3]],min(th,1.6)));
        for v in(w[f,k],w[f,(k+1)%3]): byv.setdefault(int(v),[]).append(i)
    S=np.array(seg);near=[set() for _ in range(nf)];vf={}
    for f in range(nf):
        for v in w[f]: vf.setdefault(int(v),set()).update(int(x) for x in w[f])
    out=np.zeros((size,size),np.float32);fill=np.zeros((size,size),bool)
    for f in range(nf):
        c=set()
        for v in w[f]:
            for x in vf[int(v)]: c.update(byv.get(x,()))
        U=uv[f];lo=np.floor(U.min(0)).astype(int)-1;hi=np.ceil(U.max(0)).astype(int)+2;lo=np.maximum(lo,0);hi=np.minimum(hi,size);A,B_,C=U;D=(B_[0]-A[0])*(C[1]-A[1])-(B_[1]-A[1])*(C[0]-A[0])
        if abs(D)<1e-9 or (hi<=lo).any(): continue
        x,y=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1]));b=((x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]))/D;g=((B_[0]-A[0])*(y-A[1])-(B_[1]-A[1])*(x-A[0]))/D;e=.8/math.sqrt(abs(D)+1e-9);k=(b>-e)&(g>-e)&(b+g<1+e)
        if not k.any(): continue
        x,y,b,g=x[k],y[k],b[k,None],g[k,None];V=P[F[f]];p=V[0]*(1-b-g)+V[1]*b+V[2]*g;v=np.zeros(len(p))
        if c:
            q=S[list(c)];a=q[:,:3];d=q[:,3:6]-a;t=np.clip(((p[:,None]-a)*d).sum(2)/np.maximum((d*d).sum(1),1e-14),0,1);v=(np.maximum(0,1-np.linalg.norm(p[:,None]-a-d*t[...,None],axis=2)/r)*q[:,6]).sum(1)
        out[y,x]=np.maximum(out[y,x],v/1.35);fill[y,x]=True
    for _ in range(4):
        z=np.where(fill,out,0);n=np.maximum.reduce([np.roll(z,1,0),np.roll(z,-1,0),np.roll(z,1,1),np.roll(z,-1,1)]);out=np.where(fill,out,n);fill|=np.roll(fill,1,0)|np.roll(fill,-1,0)|np.roll(fill,1,1)|np.roll(fill,-1,1)
    return np.clip(out,0,1)
