// Отражения для оружия и рук: маленькая круговая съёмка мира с места игрока. Грани снимаются по одной за кадр, поэтому нагрузка незаметна.
import * as T from 'three';
export class Probe{
  constructor(ren,size=128){this.r=ren;this.pm=new T.PMREMGenerator(ren);this.rt=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:false});this.c=new T.CubeCamera(.08,220,this.rt);this.face=-1;this.p=new T.Vector3(1e9,0,0);this.at=new T.Vector3(1e9,0,0);this.env=[null,null];this.i=0}
  get texture(){return this.env[this.i]?.texture||null}
  clear(){this.face=-1;this.at.set(1e9,0,0);this.p.set(1e9,0,0)}
  shoot(scene,draw,f){const r=this.r,c=this.c;c.position.copy(this.p);if(c.coordinateSystem!==r.coordinateSystem){c.coordinateSystem=r.coordinateSystem;c.updateCoordinateSystem()}c.updateMatrixWorld();const tm=r.toneMapping,rt=r.getRenderTarget();r.toneMapping=T.NoToneMapping;r.setRenderTarget(this.rt,f);r.clear();draw(c.children[f]);r.setRenderTarget(rt);r.toneMapping=tm}
  bake(){const k=1-this.i,rt=this.r.getRenderTarget();this.env[k]=this.pm.fromCubemap(this.rt.texture,this.env[k]);this.i=k;this.at.copy(this.p);this.r.setRenderTarget(rt)}
  // сразу все шесть граней — при загрузке карты
  full(scene,pos,draw){this.p.copy(pos);for(let f=0;f<6;f++)this.shoot(scene,draw,f);this.bake();this.face=-1}
  // по грани за кадр, когда игрок отошёл на step метров; true — отражения обновились
  step(scene,pos,draw,step=2.5){if(this.face<0){if(pos.distanceToSquared(this.at)<step*step)return false;this.p.copy(pos);this.face=0}this.shoot(scene,draw,this.face++);if(this.face<6)return false;this.bake();this.face=-1;return true}
}
