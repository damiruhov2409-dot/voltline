# Бесшовные материалы оружия: воронёная сталь, литой полимер, насечка рукояти, орех под маслом, резина. python guntex.py public/assets/tex
import numpy as np,subprocess,sys,os
N=1024;R=np.random.default_rng(41);F=np.float32;out=sys.argv[1]
u=np.arange(N)/N;X,Y=np.meshgrid(u,u)
fx=np.fft.fftfreq(N)*N;KX,KY=np.meshgrid(fx,fx)
def band(lo,hi,ax=1,ay=1,seed=None): # бесшовный шум в полосе частот (волн на плитку); ax, ay — вытянутость
    r=np.random.default_rng(seed) if seed is not None else R;k=np.hypot(KX*ax,KY*ay);m=np.exp(-(np.log(np.maximum(k,1e-6)/np.sqrt(lo*hi))/(.5*np.log(hi/lo)+1e-6))**2);m[0,0]=0
    a=np.fft.ifft2(np.fft.fft2(r.standard_normal((N,N)))*m).real;return (a/a.std()).astype(F)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def blur(a,s): return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s/N)**2*(KX**2+KY**2))).real.astype(F)
def nrm(h,k): # h в пикселях
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/2*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))/2*k;l=np.sqrt(dx*dx+dy*dy+1);return np.dstack([-dx/l*.5+.5,dy/l*.5+.5,1/l*.5+.5])
def save(n,c,h,k,ao,ro,me):
    if c.ndim==2: c=np.dstack([c]*3)
    for s,a,q in((n+'_c',c,3),(n+'_n',nrm(h,k),2),(n+'_o',np.dstack([ao,ro,me]),4)):
        b=(np.clip(a,0,1)*255+.5).astype(np.uint8).tobytes();subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{N}x{N}','-i','-','-q:v',str(q),f'{out}/{s}.jpg'],input=b,check=True)
    print(n)
def scratches(n,l0,l1,w=1.1,seed=1): # тонкие царапины с переходом через край
    r=np.random.default_rng(seed);a=np.zeros((N,N),F)
    for _ in range(n):
        L=r.uniform(l0,l1);t=r.normal(0,.5) if r.random()<.6 else r.uniform(0,np.pi);x,y=r.random(2)*N;m=int(L*1.4);s=np.linspace(0,L,m);bend=r.normal(0,.0008);px=x+np.cos(t+bend*s)*s;py=y+np.sin(t+bend*s)*s;v=r.uniform(.25,1)*np.sin(np.linspace(0,np.pi,m))**.5;np.maximum.at(a,(py.astype(int)%N,px.astype(int)%N),v.astype(F))
    return blur(a,w)*2.2*w
I=np.ones((N,N),F)
# сталь: мелкая дробеструйная зернистость, пятна оксидировки, редкие царапины
g=band(150,420);p=band(3,9);p2=band(14,40);sc=scratches(170,20,190)
save('gsteel',.88+.012*p+.012*p2+.020*g+.16*sc,g*.22-sc*1.3,.55,I,np.clip(.52+.028*p+.022*p2+.030*g-.16*sc,.2,.95),I)
# полимер: крупитчатая фактура литья, потёртости глаже
a=band(70,150);b=band(150,380);wear=sm(-.6,2.4,band(1.2,5)+.6*band(6,30));h=np.maximum(a*.8+b*.5,-.6)*(1-.35*wear)
save('gpoly',.88+.010*band(3,30)+.02*b-.02*np.clip(-a,0,2)+.02*wear,h,.62,np.clip(1-.10*np.clip(-a,0,2),0,1),np.clip(.70+.045*b+.03*a-.07*wear,.3,1),I*0)
# рукоять: пирамидки шагом 1/32 плитки по диагонали
q=32;s=(X+Y)*q%1;t=(X-Y)*q%1;d=np.minimum(np.minimum(s,1-s),np.minimum(t,1-t))*2;top=np.minimum(d*1.5,.86)*14+band(150,400)*.25;w=sm(.6,1.9,band(2,5))
save('ggrip',.74+.24*sm(.05,.7,d)+.03*band(3,9)+.05*w,top*(1-.35*w),.42,np.clip(.50+.55*sm(0,.6,d),0,1),np.clip(.80-.15*w*sm(.5,.9,d)+.03*band(100,300),.3,1),I*0)
# орех: волокна вдоль X, годовые линии с изгибом, поры
wr=band(1.2,3.5,1,1);yy=Y*13+.20*wr+.05*band(3,9,.6,1);ring=np.abs((yy%1)*2-1);fib=band(40,240,.05,1) if False else band(120,360,14,1);por=sm(1.55,2.4,band(110,300,9,1));dark=sm(.35,1,ring)**2;fig=band(4,12,1,.35)
A=np.array([.52,.315,.185]);B=np.array([.255,.135,.075]);C=np.array([.63,.42,.255]);k=np.clip(.30+.50*dark+.10*fib+.07*wr,0,1)[...,None];c=C*(1-k)+B*k;c=c*(1+.045*fig[...,None])*(1-.45*por[...,None])
save('gwalnut',np.clip(c*1.25,0,1),fib*.35-por*1.8-dark*.3,.5,np.clip(1-.3*por,0,1),np.clip(.40+.05*fib+.28*por+.05*wr,.15,1),I*0)
# резина: матовая, с пылью в порах
b=band(120,360);save('grub',.90+.03*band(3,9)+.03*b,b*.45,.6,I,np.clip(.88+.04*b,.5,1),I*0)
