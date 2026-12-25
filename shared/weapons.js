// Всё оружие вымышленное. rpm — темп, spread — разброс в градусах, recoil.path — рисунок отдачи: [выстрел, вверх, вбок] в градусах.
export const WEAPONS = {
  blade:  {name:'Штык',cat:'melee',slot:3,price:0,dmg:45,rpm:110,range:2.1,speed:5.9,mag:0,res:0,reload:0,spread:0,move:0,auto:true,reward:900,armor:.85},
  chizh:  {name:'Чиж',cat:'pistol',slot:2,price:0,dmg:28,rpm:380,range:90,speed:5.7,mag:14,res:56,reload:1.8,spread:.35,move:2.2,auto:false,reward:300,armor:.55,fall:.80,recoil:{path:[[2,1.9,.15],[5,3.6,-.35],[9,4.5,.5],[14,4.9,-.1]],recover:9,kick:1}},
  strizh: {name:'Стриж',cat:'pistol',slot:2,price:300,dmg:25,rpm:460,range:80,speed:5.7,mag:20,res:80,reload:1.9,spread:.45,move:1.8,auto:false,reward:300,armor:.6,fall:.78,recoil:{path:[[2,1.5,-.2],[6,3.5,-.8],[11,4.7,.6],[20,5.4,.9]],recover:11,kick:.9}},
  faza:   {name:'Фаза',cat:'pistol',slot:2,price:500,dmg:23,rpm:780,range:70,speed:5.6,mag:18,res:72,reload:2.1,spread:.7,move:2,auto:true,reward:300,armor:.62,fall:.74,recoil:{path:[[3,3.2,.3],[7,6.6,-1.1],[11,8.2,1.5],[15,8.9,2.4],[18,9.2,1]],recover:12,kick:.9}},
  kulak:  {name:'Кулак',cat:'pistol',slot:2,price:700,dmg:55,rpm:170,range:120,speed:5.5,mag:6,res:30,reload:2.8,spread:.25,move:4,auto:false,reward:300,armor:.88,fall:.86,recoil:{path:[[1,3.6,.3],[2,5.9,-.5],[4,8.4,.8],[6,9.4,-.3]],recover:4.5,kick:2}},
  osa:    {name:'Оса',cat:'smg',slot:1,price:1100,dmg:24,rpm:900,range:70,speed:5.7,mag:28,res:112,reload:2.1,spread:.6,move:1.3,auto:true,reward:600,armor:.6,fall:.72,recoil:{path:[[4,2.7,.2],[9,5.4,1.7],[14,6.9,2.4],[19,7.4,.4],[24,7.5,-1.9],[28,7.6,-2.3]],recover:14,kick:.75}},
  shmel:  {name:'Шмель',cat:'smg',slot:1,price:1400,dmg:29,rpm:660,range:78,speed:5.6,mag:25,res:100,reload:2.2,spread:.45,move:1.5,auto:true,reward:600,armor:.65,fall:.76,recoil:{path:[[4,2.8,-.5],[9,5.2,-1.6],[14,6.4,-.4],[19,6.9,1.2],[25,7.1,.3]],recover:12,kick:.85}},
  strekot:{name:'Стрекот',cat:'smg',slot:1,price:1900,dmg:26,rpm:760,range:85,speed:5.5,mag:40,res:120,reload:2.5,spread:.5,move:1.6,auto:true,reward:500,armor:.68,fall:.80,recoil:{path:[[6,2.9,-.4],[13,5.1,-2.2],[20,6.1,.2],[27,6.5,2.5],[34,6.6,1],[40,6.7,-1.2]],recover:13,kick:.75}},
  duplet: {name:'Дуплет',cat:'shotgun',slot:1,price:1000,dmg:17,pellets:12,rpm:190,range:25,speed:5.5,mag:2,res:24,reload:2.3,spread:4.2,move:.8,auto:false,reward:800,armor:.5,fall:.36,recoil:{path:[[1,5.7,.6],[2,8.1,-.4]],recover:2.6,kick:2.6}},
  molot:  {name:'Молот',cat:'shotgun',slot:1,price:1500,dmg:20,pellets:9,rpm:72,range:35,speed:5.3,mag:6,res:24,reload:3.1,spread:2.7,move:.8,auto:false,reward:800,armor:.5,fall:.5,recoil:{path:[[1,4.3,.35],[3,7.2,-.5],[6,8,.2]],recover:2.6,kick:2.3}},
  linza:  {name:'Линза',cat:'rifle',slot:1,price:2900,dmg:32,rpm:690,range:140,speed:5.2,mag:28,res:84,reload:2.6,spread:.16,move:4.4,auto:true,reward:300,armor:.74,fall:.95,recoil:{path:[[4,3.9,.1],[9,7.2,-1],[14,8.6,-2.3],[19,9.1,.3],[24,9.3,2.2],[28,9.4,1.4]],recover:12,kick:1.1}},
  granit: {name:'Гранит',cat:'rifle',slot:1,price:2700,dmg:36,rpm:590,range:140,speed:5.0,mag:30,res:90,reload:2.5,spread:.2,move:5,auto:true,reward:300,armor:.8,fall:.96,recoil:{path:[[3,3.9,-.2],[7,8.2,.5],[11,10.8,2.3],[16,11.7,3.4],[21,12,-.6],[26,12.1,-3.6],[30,12.2,-2.4]],recover:11,kick:1.45}},
  klin:   {name:'Клин',cat:'rifle',slot:1,price:2300,dmg:28,rpm:640,range:140,speed:5.2,mag:25,res:100,reload:2.8,spread:.22,move:4,auto:true,reward:300,armor:.7,fall:.94,recoil:{path:[[4,3,.4],[9,5.6,1.5],[13,6.9,.1],[17,7.5,-1.7],[21,7.8,-.5],[25,7.9,1.2]],recover:12,kick:1}},
  lis:    {name:'Лис',cat:'sniper',slot:1,price:1700,dmg:78,rpm:55,range:200,speed:5.5,mag:8,res:32,reload:3,spread:2.4,move:3.4,auto:false,reward:300,armor:.85,fall:.98,scope:true,recoil:{path:[[1,3.8,.2],[3,5.7,-.2],[8,6.2,.1]],recover:2,kick:2.2}},
  igla:   {name:'Игла',cat:'sniper',slot:1,price:4600,dmg:115,rpm:41,range:200,speed:4.6,mag:5,res:20,reload:3.5,spread:3.2,move:6,auto:false,reward:150,armor:.97,fall:.99,scope:true,recoil:{path:[[1,5,-.3],[3,7.6,.3],[5,8,0]],recover:1.8,kick:3}},
  val:    {name:'Вал',cat:'heavy',slot:1,price:3900,dmg:31,rpm:760,range:120,speed:4.4,mag:80,res:160,reload:4.6,spread:.6,move:6,auto:true,reward:300,armor:.75,fall:.92,recoil:{path:[[6,3.9,-.5],[14,7.2,-2.9],[24,9,-3.8],[34,9.7,1],[46,10,4.2],[58,10.1,1.2],[70,10.2,-2.6],[80,10.3,-.8]],recover:14,kick:1.2}},
};
export const NADES=['he','flash','smoke','fire'];
export const GEAR = {
  armor:{name:'Бронежилет',price:650,desc:'Снижает урон в корпус'},
  helmet:{name:'Шлем',price:350,desc:'Спасает от одного попадания в голову из слабого ствола'},
  kit:{name:'Декодер',price:400,desc:'Отключение вдвое быстрее',team:1},
  he:{name:'Искра',price:300,desc:'Осколочная граната: до 95 урона'},
  flash:{name:'Зарница',price:200,desc:'Ослепляет на пару секунд',max:2},
  smoke:{name:'Туман',price:300,desc:'Дымовая завеса на 15 секунд, гасит огонь'},
  fire:{name:'Жар',price:400,desc:'Зажигательная бутылка: огонь на 7 секунд, гаснет в дыму'},
};
export const SHELF=[
  {name:'Пистолеты',ids:['chizh','strizh','faza','kulak']},
  {name:'ПП и дробовики',ids:['osa','shmel','strekot','duplet','molot']},
  {name:'Винтовки',ids:['klin','granit','linza']},
  {name:'Дальний бой',ids:['lis','igla','val']},
  {name:'Защита и гранаты',ids:['armor','helmet','kit','he','flash','smoke','fire']},
];
// Предсказуемый рисунок отдачи: [вверх, вбок] в градусах для i-го выстрела очереди. Точки path соединяет гладкая кривая без выбросов.
const CURVE=new Map();
function curve(w){
  let c=CURVE.get(w);if(c)return c;const p=[[0,0,0],...w.recoil.path],n=p.length,m=[1,2].map(k=>{const d=[];for(let i=0;i<n-1;i++)d.push((p[i+1][k]-p[i][k])/(p[i+1][0]-p[i][0]));return p.map((_,i)=>!i?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))});
  CURVE.set(w,c={p,m});return c;
}
export function recoilAt(w,i){
  if(!w.recoil||i<=0)return[0,0];const{p,m}=curve(w),n=p.length;if(i>=p[n-1][0])return[p[n-1][1],p[n-1][2]];
  let j=0;while(i>p[j+1][0])j++;const h=p[j+1][0]-p[j][0],t=(i-p[j][0])/h,t2=t*t,t3=t2*t;
  return[1,2].map(k=>(2*t3-3*t2+1)*p[j][k]+(t3-2*t2+t)*h*m[k-1][j]+(3*t2-2*t3)*p[j+1][k]+(t3-t2)*h*m[k-1][j+1]);
}
// обратный ход: на каком выстреле очереди ствол поднят на up градусов
export function recoilN(w,up){if(!w.recoil||up<=.01)return 0;let a=0,b=w.recoil.path.at(-1)[0];if(up>=recoilAt(w,b)[0])return b;for(let i=0;i<18;i++){const c=(a+b)/2;recoilAt(w,c)[0]<up?a=c:b=c}return(a+b)/2}
export function spreadOf(w,{speed=0,ground=true,crouch=false,scoped=false,shots=0}){
  let s=w.scope&&scoped?.04:w.spread+Math.min(.55,shots*.045);
  s+=w.move*Math.max(0,Math.min(1,(speed-1.6)/3.4));
  if(!ground) s+=7;
  return crouch&&ground?s*.75:s;
}
