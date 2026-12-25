// Мир — сетка 1×1 м: h — высота пола, c — низ перекрытия (99 = нет).
export const EYE=1.62, EYE_CR=1.08, R=.34, STEP=.55, LINTEL=5;
// BODY — ближе центры двух игроков не сходятся; HOP и FLY — предел скорости на отрыве от земли и в полёте, в долях обычного бега
export const BODY=.66, HOP=1.2, FLY=1.5;
export const idx=(m,x,z)=>x<0||z<0||x>=m.W||z>=m.H?-1:z*m.W+x;
const hAt=(m,x,z)=>{const i=idx(m,x,z);return i<0?12:m.h[i]};
const cAt=(m,x,z)=>{const i=idx(m,x,z);return i<0?99:m.c[i]};
export function floorAt(m,x,z,r=R){
  let f=-99; for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++) for(let j=Math.floor(z-r);j<=Math.floor(z+r);j++) f=Math.max(f,hAt(m,i,j)); return f;
}
export function ceilAt(m,x,z,r=R){
  let f=99; for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++) for(let j=Math.floor(z-r);j<=Math.floor(z+r);j++) f=Math.min(f,cAt(m,i,j)); return f;
}
export const heightOf=p=>p.crouch?1.3:1.8;
const fits=(m,x,y,z,up,ht)=>floorAt(m,x,z)<=y+up&&ceilAt(m,x,z)>=y+ht;
// bodies — живые игроки рядом {x,y,z,crouch,r?}: сквозь них не пройти, вдоль них скользят, на голове можно стоять
export function movePlayer(m,p,inp,dt,max,bodies){
  const run=max;
  if(inp.crouch) p.crouch=true; else if(p.crouch&&ceilAt(m,p.x,p.z)>=p.y+1.8) p.crouch=false;
  if(p.crouch) max*=.45; else if(inp.walk) max*=.52;
  let fx=inp.x||0,fz=inp.z||0; const l=Math.hypot(fx,fz); if(l>1){fx/=l;fz/=l}
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw), wx=fx*c+fz*s, wz=-fx*s+fz*c;
  if(p.ground&&!inp.jump){
    const sp=Math.hypot(p.vx,p.vz), drop=Math.max(sp,1.6)*7*dt, k=sp>0?Math.max(0,sp-drop)/sp:0; p.vx*=k;p.vz*=k;
  }
  // стрейф: в воздухе поперёк полёта можно добавить немного, поэтому скорость растёт, пока мышь поворачивает вместе с A или D
  const air=!p.ground, was=Math.hypot(p.vx,p.vz), cap=air?.12*run:max, cur=p.vx*wx+p.vz*wz, wl=Math.hypot(wx,wz);
  if(wl>0){const add=Math.max(0,Math.min(cap*wl-cur/wl,(air?12*run:9*max)*dt)); p.vx+=wx/wl*add;p.vz+=wz/wl*add}
  const limit=l=>{const v=Math.hypot(p.vx,p.vz);if(v>l){p.vx*=l/v;p.vz*=l/v}};
  if(air)limit(Math.max(was,FLY*run));
  if(inp.jump&&p.ground){limit(HOP*run);p.vy=6.9;p.ground=false;p.jumped=true}
  p.vy-=19*dt;
  const up=p.ground?STEP:.12, ht=heightOf(p);
  let ox=0,oz=0;
  if(bodies)for(const b of bodies){
    const r=b.r||BODY, top=b.y+heightOf(b);if(p.y>=top-(p.on?STEP:.12)||p.y+ht<=b.y)continue;
    let ux=p.x-b.x,uz=p.z-b.z,d=Math.hypot(ux,uz);if(d>r+Math.hypot(p.vx,p.vz)*dt)continue;if(d<1e-3){ux=d=1;uz=0}ux/=d;uz/=d;
    const vn=p.vx*ux+p.vz*uz, lo=Math.min(0,(r-d)/dt);if(vn<lo){p.vx+=ux*(lo-vn);p.vz+=uz*(lo-vn)}
    if(d<r){const k=Math.min(r-d,2.4*dt);ox+=ux*k;oz+=uz*k}
  }
  const nx=p.x+p.vx*dt+ox; if(fits(m,nx,p.y,p.z,up,ht)) p.x=nx; else p.vx=0;
  const nz=p.z+p.vz*dt+oz; if(fits(m,p.x,p.y,nz,up,ht)) p.z=nz; else p.vz=0;
  let f=floorAt(m,p.x,p.z),on=false; if(bodies)for(const b of bodies){const top=b.y+heightOf(b);if(top>f&&p.y>=top-(p.on?STEP:.12)&&Math.hypot(p.x-b.x,p.z-b.z)<BODY*.9){f=top;on=true}}
  p.on=on;let ny=p.y+p.vy*dt;
  if(p.vy>0&&ny+ht>ceilAt(m,p.x,p.z)){ny=p.y;p.vy=0}
  if(ny<=f||(p.ground&&p.vy<=0&&ny-f<STEP)){p.land=p.ground?0:-p.vy;ny=f;p.vy=0;p.ground=true} else {p.ground=false;p.land=0}
  p.y=ny;
}
export function raycast(m,ox,oy,oz,dx,dy,dz,max=200){
  const L=m.lin||LINTEL;let x=Math.floor(ox),z=Math.floor(oz),t=0,n=[0,1,0];
  const sx=dx>0?1:-1,sz=dz>0?1:-1, ix=dx?Math.abs(1/dx):1e9, iz=dz?Math.abs(1/dz):1e9;
  let tx=dx?(dx>0?x+1-ox:ox-x)*ix:1e9, tz=dz?(dz>0?z+1-oz:oz-z)*iz:1e9;
  for(let g=0;g<600&&t<=max;g++){
    const e=Math.min(tx,tz,max), h=hAt(m,x,z), c=cAt(m,x,z), y0=oy+dy*t, y1=oy+dy*e;
    if(y0<h-1e-4) return {t,n};
    if(y1<h) return {t:(h-oy)/dy,n:[0,1,0]};
    if(c<99){
      if(y0>c&&y0<L) return {t,n};
      if(y0<=c&&y1>c) return {t:(c-oy)/dy,n:[0,-1,0]};
      if(y0>=L&&y1<L) return {t:(L-oy)/dy,n:[0,1,0]};
    }
    if(e>=max) break;
    if(tx<tz){t=tx;tx+=ix;x+=sx;n=[-sx,0,0]} else {t=tz;tz+=iz;z+=sz;n=[0,0,-sz]}
  }
  return null;
}
export function sees(m,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;return !raycast(m,a[0],a[1],a[2],dx/l,dy/l,dz/l,l-.05)}
export const dirOf=(yaw,pitch)=>{const c=Math.cos(pitch);return[-Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c]};
export function stepNade(m,g,dt){
  g.vy-=13*dt; let left=dt;
  for(let k=0;k<3&&left>1e-5;k++){
    const v=Math.hypot(g.vx,g.vy,g.vz); if(v<.01) break;
    const d=[g.vx/v,g.vy/v,g.vz/v], h=raycast(m,g.x,g.y,g.z,...d,v*left+.06);
    if(!h){g.x+=g.vx*left;g.y+=g.vy*left;g.z+=g.vz*left;break}
    const go=Math.max(0,h.t-.06); g.x+=d[0]*go;g.y+=d[1]*go;g.z+=d[2]*go; left-=go/v;
    const vn=g.vx*h.n[0]+g.vy*h.n[1]+g.vz*h.n[2];
    g.vx=(g.vx-1.45*vn*h.n[0])*.72; g.vy=(g.vy-1.45*vn*h.n[1])*(h.n[1]?1:.8); g.vz=(g.vz-1.45*vn*h.n[2])*.72;
    if(h.n[1]>0&&Math.abs(g.vy)<1) g.vy=0;
  }
}
