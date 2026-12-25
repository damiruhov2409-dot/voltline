# Бесшовные фактуры снаряжения: рипстоп, кордура, вязка, кожа, поры лица. python agenttex.py public/assets/tex
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'guntex.py'),encoding='utf8').read();exec(src[:src.index('# сталь: мелкая')])
tri=lambda t:np.abs((t%1)*2-1)
# рипстоп: диагональная саржа и усиленная клетка
n=96;w=np.sin((X*n+Y*n)*2*np.pi)*.5+.5;fib=band(200,420);g=8;rx=np.maximum(sm(.055,.0,np.abs((X*g)%1-.5)),sm(.055,.0,np.abs((Y*g)%1-.5)));h=w*1.5+rx*1.6+fib*.25;p=band(2,7)
save('acloth',.86+.05*w+.012*p+.03*fib-.03*(1-rx)*0+.03*rx,h,.55,np.clip(.80+.20*w,0,1),np.clip(.86+.03*fib-.03*rx,.5,1),I*0)
# кордура: полотняное переплетение толстой нитью
n=44;a=X*n;b=Y*n;ch=((np.floor(a)+np.floor(b))%2);u1=np.sin(np.pi*(a%1));v1=np.sin(np.pi*(b%1));h=np.where(ch>0,u1**.6*(.55+.45*v1),v1**.6*(.55+.45*u1));th=band(160,400);jit=band(20,60)
save('acord',.78+.17*h+.03*th+.02*jit,h*3.4+th*.35,.62,np.clip(.45+.62*h,0,1),np.clip(.80-.05*h+.03*th,.4,1),I*0)
# вязка: петли столбиками
n=22;a=X*n;b=Y*n*1.0;s_=np.abs((a%1)-.5)*2;lp=np.sin((b+s_*.55)*2*np.pi)*.5+.5;h=(1-s_**2.2)*(.45+.55*lp);f=band(140,400)
save('aknit',.80+.17*h+.035*f,h*4.2+f*.5,.60,np.clip(.42+.66*h,0,1),np.clip(.92-.03*h+.02*f,.5,1),I*0)
# кожа ботинок: зерно с заломами
r=np.random.default_rng(3);pt=r.random((900,2));best=np.full((N,N),9.,F);sec=best.copy()
for q in pt:
    dx=np.abs(X-q[0]);dx=np.minimum(dx,1-dx);dy=np.abs(Y-q[1]);dy=np.minimum(dy,1-dy);d=np.hypot(dx,dy);m=d<best;sec=np.where(m,best,np.minimum(sec,d));best=np.where(m,d,best)
cr=sm(.0,.010,sec-best);f=band(120,400);cz=np.abs(band(3,10,1,2.2));fold=sm(.22,.0,cz)
save('aleath',.84+.10*cr-.10*fold+.02*f,cr*3.0-fold*3.2+f*.35,.55,np.clip(.55+.45*cr-.2*fold,0,1),np.clip(.52-.08*cr+.16*fold+.03*f,.2,1),I*0)
# лицо: поры и мелкие складки
r=np.random.default_rng(8);k=np.zeros((N,N),F);q=(r.random((5200,2))*N).astype(int);np.add.at(k,(q[:,1],q[:,0]),r.uniform(.4,1,5200).astype(F));po=blur(k,2.3);po=po/po.max();fl=np.abs(band(40,110))+.6*np.abs(band(70,160));ln=sm(.30,.0,fl)
save('askin',.93-.10*po-.02*ln+.010*band(4,20),-po*4.6-ln*.9+band(60,200)*.25,.55,np.clip(1-.35*po,0,1),np.clip(.50+.10*po-.03*band(3,12)+.02*ln,.2,1),I*0)
