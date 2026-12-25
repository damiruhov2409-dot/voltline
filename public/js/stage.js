// Живой фон главного меню: ночная площадка из игры, оперативник, красный контровой свет, пыль.
import * as T from 'three';import {buildWorld} from './world.js';import {useLight} from './light.js';import {Soldier,needAgent,agentReady,isAgent} from './models.js';import {gloveFor} from '/shared/items.js';
export class Stage{
  constructor(map,spot){
    this.s=new T.Scene();this.spot=spot;const[x,z,yaw]=spot;
    buildWorld(map,this.s,{pal:{sky:['#07090d','#2a1a1c'],fog:'#130f12',sun:'#9fb4d6',sunI:.85,hemi:['#39424f','#120d0d'],hemiI:.5,dir:[-.4,.7,.5]},env:.22,near:5,far:62,shadow:2048,night:true});
    this.y=map.h[(z|0)*map.W+(x|0)];this.g=new T.Group();this.g.position.set(x,this.y,z);this.g.rotation.y=yaw;this.s.add(this.g);
    const L=(c,i,px,py,pz,tx=0,ty=1.2,tz=0,an=.6,sh=false)=>{const l=new T.SpotLight(c,i,16,an,.7,1.6);l.position.set(px,py,pz);l.target.position.set(tx,ty,tz);if(sh){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0006;l.shadow.normalBias=.02}this.g.add(l,l.target);return l};
    L('#ffe6cf',74,2.4,3.1,-3.0,0,1.25,0,.55,true);this.rim=L('#ff5a4a',62,-2.2,2.6,2.6,0,1.3,0,.7,true);L('#ffb089',34,2.7,1.9,2.3,0,1.2,0,.6);L('#7fa3d6',26,-3.2,1.6,-2.6,0,1,0,.6);L('#ffe9de',20,-1.0,1.85,-3.4,0,1.45,0,.5);
    const n=420,p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([(Math.random()-.5)*9,Math.random()*4,(Math.random()-.5)*8],i*3);const c=document.createElement('canvas');c.width=c.height=32;const q=c.getContext('2d'),r=q.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');q.fillStyle=r;q.fillRect(0,0,32,32);
    this.dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(p,3)),new T.PointsMaterial({map:new T.CanvasTexture(c),color:'#ff8a80',size:.022,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));this.g.add(this.dust);
    this.cam=new T.PerspectiveCamera(27,1,.1,300);this.mx=this.my=this.shift=0;this.t=0;this.dress(0,0,'granit');
  }
  dress(team,skin,gun,glove,paint){const k=this.dk={};if(isAgent(skin)&&!agentReady(skin)){needAgent(skin).then(r=>{if(r&&this.dk===k)this.dress(team,skin,gun,glove,paint)});if(this.op)return}if(this.op)this.s.remove(this.op.o);this.op=new Soldier(team,skin,gloveFor(skin,glove),true);this.rest=1;this.gun=gun;this.paint=paint==='std'?undefined:paint;this.s.add(this.op.o);this.pose='idle';this.pt=0}
  // просмотр агента: вращение мышью, масштаб, показ движений
  look(on){this.view=on;if(!on){this.turn=0;this.zoom=1}}
  drag(dx){this.turn=(this.turn||0)+dx*.0095;this.spin=dx*.0095}
  wheel(d){this.zoom=Math.max(.75,Math.min(2.1,(this.zoom||1)*(d>0?.92:1.09)))}
  act(p){if(p===this.pose&&p!=='fire'&&p!=='inspect'&&p!=='die')return;this.pose=p;this.pt=0;if(p!=='die'&&this.op.dead)this.op.revive()}
  render(ren,dt,aspect,open,post){
    this.t+=dt;this.pt+=dt;const t=this.t;this.shift+=((open?1:0)-this.shift)*Math.min(1,dt*4);this.vk=(this.vk||0)+((this.view?1:0)-(this.vk||0))*Math.min(1,dt*4);this.zk=(this.zk||1)+((this.zoom||1)-(this.zk||1))*Math.min(1,dt*9);
    const ps=this.pose,yaw=this.spot[2]-.32+Math.sin(t*.21)*.05*(1-this.vk)+(this.turn||0),sp=ps==='walk'?1.4:ps==='run'?4.6:0,op=this.op;
    if(ps==='fire'&&this.pt>.11){this.pt=0;op.shot=0}if(ps==='inspect'&&this.pt>4.6)this.pt=0;if(ps==='inspect'&&this.pt<=dt)op.inspect?.();if(ps==='die'){if(!op.dead)op.die();else if(this.pt>3.2){op.revive();this.pt=0;this.pose='idle'}}
    const aim=ps==='fire'||ps==='reload'||ps==='crouch'?-.05:-.12;this.aim=(this.aim??aim)+(aim-(this.aim??aim))*Math.min(1,dt*7);
    const calm=ps==='idle'||ps==='walk';this.rest+=((calm?1:0)-this.rest)*Math.min(1,dt*5);op.update(dt,{rest:this.rest,look:-.02+Math.sin(t*.8)*.012,turn:(-.10+Math.sin(t*.33)*.10)*(1-this.vk*.6),x:this.spot[0],y:this.y,z:this.spot[1],yaw,pitch:this.aim,vx:-Math.sin(yaw)*sp,vz:-Math.cos(yaw)*sp,crouch:ps==='crouch',ground:true,w:this.gun,paint:this.paint,act:0,reload:ps==='reload'&&this.pt%3.2<2.4});
    this.rim.intensity=62+7*Math.sin(t*1.7)+3*Math.sin(t*7.3);const p=this.dust.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)+dt*.05;if(y>4)y=0;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(t*.4+i)*dt*.03)}p.needsUpdate=true;
    // оперативник стоит в правой части кадра при любом соотношении сторон
    const w=Math.min(1,aspect/1.78),z=1+(this.zk-1)*this.vk,off=(.92+this.shift*.34-.10*this.vk)*w/z,d=(5.1-.75*this.vk)/Math.max(.94,w)/z,cy=1.12+.42*Math.max(0,1-1/z)*this.vk*1.3-.14*this.vk;this.cam.aspect=aspect;this.cam.updateProjectionMatrix();this.cam.position.set(off+this.mx*.12*(1-this.vk),cy+.22-this.my*.06,-d);this.cam.lookAt(off+this.mx*.03,cy,0);this.cam.position.applyMatrix4(this.g.matrixWorld);this.cam.quaternion.premultiply(this.g.quaternion);
    const draw=()=>{useLight(this.s.userData.lv);ren.render(this.s,this.cam);useLight(null)};if(!post)return draw();Object.assign(post.grade,{ex:1.05,sat:1.02,con:1.04,lift:[.004,.002,.006],gain:[1,1,1]});post.sun=this.s.userData.sun;post.ray=.05;post.render(draw,this.cam,null,null,t);
  }
}
