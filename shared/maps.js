// Оригинальные карты. Всё начинается со сплошной стены, комнаты вырезаются.
function builder(W,H,top,lin=5){
  const n=W*H,m={W,H,h:new Float32Array(n).fill(top),c:new Float32Array(n).fill(99),t:new Uint8Array(n).fill(1),props:[],labels:[],boxes:[],doors:[],roofs:[],lamps:[],decor:[],lin,top};
  const each=(x,z,w,d,f)=>{for(let j=z;j<z+d;j++)for(let i=x;i<x+w;i++)if(i>0&&j>0&&i<W-1&&j<H-1)f(j*W+i,i-x,j-z)};
  m.room=(x,z,w,d,h=0,t=0)=>each(x,z,w,d,k=>{m.h[k]=h;m.t[k]=t});
  m.wall=(x,z,w,d,h=top)=>each(x,z,w,d,k=>{m.h[k]=h;m.t[k]=1});
  m.box=(x,z,w,d,h=1.1)=>{m.boxes.push({x,z,w,d,h,y:m.h[z*W+x]});each(x,z,w,d,k=>{m.h[k]+=h;m.t[k]=2})};
  // укрытие с видом k: в игре это сплошной блок по клеткам, модель заполняет его целиком
  m.block=(k,x,z,w,d,h=1.1)=>{m.boxes.push({x,z,w,d,h,y:m.h[z*W+x],k});each(x,z,w,d,i=>{m.h[i]+=h;m.t[i]=2})};
  // фонарный столб: стоит у стены, голова смотрит в сторону (rx,rz)
  m.post=(x,z,rx,rz,c='#ffc987')=>{const y=m.h[(z|0)*W+(x|0)];m.decor.push({k:'lampost',x,y,z,rx,rz});m.lamps.push({x:x+rx*1.4,y:y+5.9,z:z+rz*1.4,c,r:12,i:2.2,k:'none'})};
  // ряд ламп по сетке помещения
  m.lit=(x,z,w,d,y,o={})=>{const a=Math.max(1,Math.round(w/(o.s||6))),b=Math.max(1,Math.round(d/(o.s||6)));for(let i=0;i<a;i++)for(let j=0;j<b;j++)m.lamps.push({x:x+(i+.5)*w/a,y,z:z+(j+.5)*d/b,c:o.c||'#ffd49a',r:o.r||10,i:o.i||1.6,k:o.k||'bulk',w:o.w})};
  // крытое помещение: пол h, потолок c; open — световой проём в крыше
  m.hall=(x,z,w,d,h,c)=>{m.room(x,z,w,d,h);m.roofs.push({x,z,w,d,c});each(x,z,w,d,k=>m.c[k]=c)};
  m.cover=(x,z,w,d,c)=>{m.roofs.push({x,z,w,d,c});each(x,z,w,d,k=>m.c[k]=c)};
  m.open=(x,z,w,d)=>{(m.lights??=[]).push({x,z,w,d});each(x,z,w,d,k=>m.c[k]=99)};
  m.lamp=(x,y,z,c='#ffd9a8',r=9,i=1,k='bulk')=>m.lamps.push({x,y,z,c,r,i,k});
  m.deco=(k,x,y,z,o={})=>m.decor.push({k,x,y,z,...o});
  m.stairs=(x,z,w,d,ax,a,b)=>each(x,z,w,d,(k,i,j)=>{const q=ax==='x'?(i+1)/(w+1):(j+1)/(d+1);m.h[k]=a+(b-a)*q;m.t[k]=3});
  m.door=(x,z,w,d,c)=>{m.doors.push({x,z,w,d,c});each(x,z,w,d,k=>m.c[k]=c)};
  m.prop=(type,x,z,s=1)=>m.props.push({type,x,z,s});
  m.label=(name,x,z)=>m.labels.push({name,x,z});
  // дома разной высоты: сплошные участки стен режутся на прямоугольники
  m.finish=seed=>{
    const used=new Uint8Array(n);let r=seed;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
    for(let z=0;z<H;z++)for(let x=0;x<W;x++){
      const ok=(i,j)=>i<W&&j<H&&!used[j*W+i]&&m.t[j*W+i]===1&&m.h[j*W+i]===top;if(!ok(x,z))continue;
      const mw=5+(rnd()*8|0),md=5+(rnd()*8|0);let w=1,d=1;while(w<mw&&ok(x+w,z))w++;
      grow:while(d<md){for(let i=0;i<w;i++)if(!ok(x+i,z+d))break grow;d++}
      const near=m.props.some(p=>p.x>x-3&&p.x<x+w+3&&p.z>z-3&&p.z<z+d+3),h=!near&&w>2&&d>2?top+[0,.9,1.8,2.7,3.4][rnd()*5|0]:top;
      for(let j=0;j<d;j++)for(let i=0;i<w;i++){used[(z+j)*W+x+i]=1;m.h[(z+j)*W+x+i]=h}
    }
    return m;
  };
  return m;
}
function shipyard(){
  const m=builder(80,60,5.5);
  m.room(2,23,11,14);                                  // атака
  m.room(13,26,53,8);                                  // канал
  m.room(14,6,6,20); m.room(20,6,18,10); m.stairs(38,8,6,5,'x',0,-1.5);
  m.room(44,3,17,15,-1.5);                             // A: сухой док
  m.stairs(46,18,5,8,'z',-1.5,0);
  m.room(14,34,6,19); m.room(20,46,20,7); m.stairs(40,47,6,5,'x',0,1.5);
  m.room(46,42,17,15,1.5);                             // B: пирс
  m.stairs(48,34,5,8,'z',0,1.5);
  m.room(28,34,4,12);
  m.room(67,20,11,20);                                 // оборона
  m.room(66,26,2,8);
  m.room(68,8,6,12); m.stairs(61,9,7,5,'x',-1.5,0);
  m.room(68,40,6,12); m.stairs(63,46,5,6,'x',1.5,0);
  m.wall(35,28,6,4,7); m.wall(27,9,2,4); 
  m.door(37,8,1,5,2.6); m.door(28,34,4,1,2.7); m.door(13,26,1,8,3); m.door(65,26,1,8,3); m.door(46,25,5,1,2.8); m.door(48,34,5,1,2.8); m.door(39,47,1,5,2.8);
  m.box(17,14,3,2); m.box(22,6,2,2); m.box(33,13,3,2,1.1); m.box(24,30,2,2); m.box(45,31,3,2,1.1); m.box(56,26,2,3); m.box(56,31,1,2,2);
  m.box(49,8,3,2,1.1); m.box(52,8,1,2,2.1); m.box(56,12,2,3); m.box(46,15,2,2); m.box(57,4,2,2,2);
  m.box(50,48,2,3,1.1); m.box(55,51,3,2,1.1); m.box(58,44,2,2,2); m.box(47,54,2,2); m.box(30,50,2,2); m.box(14,44,2,2); m.box(70,14,2,2); m.box(70,43,2,2); 
  m.sites=[{n:'A',x:48,z:6,w:10,d:9},{n:'B',x:49,z:45,w:11,d:9}];
  m.spawns=[[3,24,9,12],[69,22,8,16]]; m.via={A:[[30,10],[48,22],[41,10]],B:[[28,49],[50,37],[30,40]]};
  [[30,2],[64,4],[42,38],[8,14],[60,38]].forEach(([x,z])=>m.prop('crane',x,z)); 
  [[23,20],[56,22],[8,46],[36,41]].forEach(([x,z])=>m.prop('tank',x,z));
  m.label('Склад',28,11);m.label('Канал',26,28);m.label('Набережная',28,49);m.label('Сухой док',53,5);m.label('Пирс',55,54);
  return Object.assign(m,{id:'shipyard',name:'Соляная верфь',desc:'Сухой док внизу, пирс наверху, канал посередине',
    pal:{wall:['plaster',3.2,'#f3e2c4'],wall2:['brick',2.2,'#ffffff'],floor:['paving',4,'#f0e2c8'],roof:['concrete',5,'#cbbfa8'],trim:'#a89b84',paint:['#2f6f73','#8c4a2c','#3f5a6b'],accent:'#d98a2b',grade:{ex:1.02,sat:1.02,con:1.05,lift:[-.004,.002,.008],gain:[1.02,1,.98]},ray:.024,sky:['#3b74ad','#dfe3da'],fog:'#d9d6c8',sun:'#ffe9c9',sunI:4.2,hemi:['#bcd6ef','#9b8464'],hemiI:.7,dir:[.5,.75,.42]}}).finish(4242);
}
function greenhouse(){
  const m=builder(72,72,5);
  m.room(29,2,16,9); m.room(28,60,17,10);
  m.room(45,4,16,6); m.room(56,10,8,20); m.stairs(56,30,8,4,'z',0,1);
  m.room(51,34,18,16,1);                               // A
  m.room(12,4,17,6); m.room(7,10,7,16); m.stairs(7,26,7,4,'z',0,-1);
  m.room(3,30,18,16,-1);                               // B
  m.room(33,11,8,15); m.room(25,25,22,22);
  m.stairs(47,33,4,6,'x',0,1); m.stairs(21,37,4,6,'x',-1,0);
  m.room(41,16,15,5);  m.room(14,15,19,4);
  m.stairs(56,50,7,4,'z',1,0); m.room(56,54,7,12); m.room(45,60,18,6);
  m.stairs(8,46,7,4,'z',-1,0); m.room(8,50,7,16); m.room(15,60,13,6);
  m.room(33,47,6,13);
  [[25,25],[43,25],[25,43],[43,43]].forEach(([x,z])=>m.wall(x,z,4,4));  // скошенный атриум
  m.wall(34,34,4,4,3.2);
  m.door(33,24,8,1,2.8); m.door(47,33,1,6,2.8); m.door(24,37,1,6,2.8); m.door(33,47,6,1,2.8); m.door(41,16,1,5,2.6); m.door(32,15,1,4,2.6); m.door(56,29,8,1,3); m.door(7,25,7,1,3);
  m.box(30,31,2,3,.9); m.box(40,38,2,3,.9); m.box(31,40,3,2,.9); m.box(39,30,3,2,.9); 
  m.box(56,39,3,3,1.1); m.box(62,38,2,2,2); m.box(61,44,3,2,1.1); m.box(53,46,2,2); m.box(66,35,2,3);
  m.box(8,36,3,2,1.1); m.box(13,39,2,3,1.1); m.box(4,42,2,3,2); m.box(17,32,2,2); m.box(11,31,2,1,1.1);
  m.box(58,16,2,2); m.box(62,23,2,3); m.box(8,19,2,2); m.box(37,18,2,2); m.box(20,7,2,2); m.box(50,6,2,2); m.box(34,54,2,2); m.box(59,58,2,2); m.box(9,56,2,2); m.box(22,15,2,1);
  m.sites=[{n:'A',x:54,z:37,w:12,d:10},{n:'B',x:5,z:33,w:12,d:10}];
  m.spawns=[[30,3,14,7],[29,61,15,8]]; m.via={A:[[59,20],[48,36],[50,18]],B:[[10,18],[22,39],[20,17]]};
  m.prop('bigtree',36,36,1.3);
  [[20,22],[50,26],[22,52],[49,54],[5,5],[67,25],[67,56],[3,54],[25,32],[46,48],[20,12],[50,13],[4,67],[66,68]].forEach(([x,z],i)=>m.prop('tree',x,z,.8+(i%3)*.2));
  m.prop('dome',44,5,1);m.prop('dome',27,54,.8);
  m.label('Атриум',36,29);m.label('Восточная галерея',60,20);m.label('Теплица',60,36);m.label('Пруд',12,44);m.label('Западная тропа',10,18);
  return Object.assign(m,{id:'greenhouse',name:'Оранжерея',desc:'Круглый атриум с деревом и два зелёных крыла',
    pal:{wall:['concrete',4,'#f4f5ee'],wall2:['brick',2.2,'#e8dccd'],floor:['moss',4,'#f2f2ea'],roof:['concrete',5,'#b9bdb0'],trim:'#8b9084',paint:['#3d5b46','#6d7467','#7c5a3a'],accent:'#7fae4a',grade:{ex:1.02,sat:.98,con:1.04,lift:[0,.004,.004],gain:[1.01,1.01,.97]},ray:.034,sky:['#5a8fb5','#e6ebe2'],fog:'#d3dccf',sun:'#fff4dc',sunI:3.7,hemi:['#cfe3ee','#77835f'],hemiI:.8,dir:[-.45,.8,.4]}}).finish(777);
}
function observatory(){
  const m=builder(84,58,5.5);
  m.room(3,42,14,13);                                  // атака
  m.room(5,9,7,33); m.stairs(12,10,12,5,'x',0,2);
  m.room(24,3,15,16,2);                                // B: терраса
  m.room(12,28,12,6); m.room(24,23,20,14); m.stairs(29,19,5,4,'z',2,0);
  m.room(17,44,42,7); m.room(59,41,7,10); m.room(32,37,5,7);
  m.room(44,27,14,6); m.room(58,24,17,17);             // A: зеркальное поле
  m.room(60,3,21,12,1); m.stairs(66,15,6,9,'z',1,0);
  m.stairs(39,8,8,5,'x',2,1); m.room(47,8,13,5,1); m.stairs(47,13,5,6,'z',1,0); m.room(47,19,5,8);
  m.room(75,28,6,5); m.room(77,15,4,13); m.stairs(77,15,4,4,'z',1,0);
  m.wall(31,28,5,4,6.5);
  m.door(11,28,1,6,2.8); m.door(23,28,1,6,2.8); m.door(32,37,5,1,2.7); m.door(44,27,1,6,2.8); m.door(59,41,7,1,3); m.door(17,44,1,7,3); m.door(47,19,5,1,2.8); m.door(75,28,1,5,2.7);
  m.box(8,22,2,2); m.box(5,34,2,2); m.box(26,25,2,2); m.box(39,33,2,3); m.box(40,24,2,2,2);
  m.box(28,8,3,2,1.1); m.box(34,11,2,3,1.1); m.box(25,15,2,2,2); m.box(35,4,2,2,1.1);
  m.box(63,29,3,2,1.1); m.box(69,33,2,3,1.1); m.box(66,33,1,2,2); m.box(59,25,2,2,2); m.box(72,37,2,2,1.1); m.box(61,37,2,2);
  m.box(27,44,2,2); m.box(40,48,3,2); m.box(51,44,2,3,1.1); m.box(52,30,2,2); m.box(54,8,2,2); m.box(64,46,2,2);
  m.sites=[{n:'A',x:61,z:27,w:11,d:11},{n:'B',x:26,z:5,w:11,d:11}];
  m.spawns=[[4,43,12,11],[62,4,17,10]]; m.via={A:[[38,46],[50,30],[34,40]],B:[[8,20],[31,21],[18,30]]};
  m.prop('scope',33,30,1); m.prop('scope',50,38,1.6); m.prop('dish',18,20,1.2); m.prop('dish',55,20,1); m.prop('dish',78,46,1.4);
  [[3,4],[17,5],[15,38],[24,54],[45,54],[70,20],[80,38],[70,50],[42,17],[26,40]].forEach(([x,z],i)=>m.prop('pine',x,z,.9+(i%3)*.25));
  m.label('Серпантин',8,18);m.label('Зал линз',34,34);m.label('Терраса',31,17);m.label('Зеркала',70,26);m.label('Ледник',38,46);
  return Object.assign(m,{id:'observatory',name:'Обсерватория',desc:'Горная станция в сумерках, снег и телескопы',
    pal:{wall:['stone',4,'#e6e4e6'],wall2:['concrete',4,'#d3d5da'],floor:['snow',4.5,'#f4f6fb'],roof:['snow',6,'#ffffff'],trim:'#77787f',paint:['#4a5260','#6a4632','#39505a'],accent:'#e0a03c',grade:{ex:.98,sat:.96,con:1.05,lift:[0,.002,.012],gain:[1.03,1,.97]},ray:.026,sky:['#4d6691','#f0cdb4'],fog:'#c9c4cc',sun:'#ffd2a6',sunI:3.6,hemi:['#b8cbea','#8f8e98'],hemiI:.85,dir:[.72,.5,-.42]}}).finish(99);
}
function caravan(){
  const m=builder(80,64,5.2);
  m.room(3,3,13,13);                                   // атака: ворота каравана
  m.room(16,5,29,7); m.room(45,7,5,5); m.stairs(50,7,6,5,'x',0,1);
  m.room(56,5,18,18,1);                                // A: базар на террасе
  m.room(5,16,7,19); m.room(7,35,6,7);
  m.room(4,42,19,16);                                  // B: постоялый двор
  m.room(13,13,8,7); m.room(17,18,8,8); m.room(22,24,8,7);
  m.room(28,23,21,18);                                 // площадь с башней
  m.room(30,12,5,11); m.room(44,16,5,7); m.stairs(49,17,7,5,'x',0,1);
  m.room(26,41,6,8); m.room(23,45,4,5);
  m.stairs(67,23,6,4,'z',1,0); m.room(67,27,6,22);
  m.room(49,33,18,5);
  m.room(61,48,16,13);                                 // оборона
  m.room(23,53,38,6);
  m.wall(36,29,5,5,8.4); m.wall(41,53,3,2); 
  m.door(16,5,1,7,3); m.door(5,16,7,1,2.8); m.door(7,41,6,1,2.7); m.door(28,24,1,7,2.8); m.door(30,22,5,1,2.7); m.door(44,22,5,1,2.7); m.door(49,33,1,5,2.8); m.door(26,41,6,1,2.7); m.door(22,45,1,5,2.7); m.door(23,53,1,6,2.8); m.door(67,48,6,1,2.9); m.door(60,53,1,6,2.9);
  m.box(24,10,2,2); m.box(37,5,2,2); m.box(19,15,2,2); m.box(7,24,2,2); m.box(10,31,2,2);
  m.box(30,37,3,2,1.1); m.box(44,25,2,3,1.1); m.box(45,37,2,2,2); m.box(32,26,2,2); 
  m.box(60,9,3,2,1.1); m.box(66,12,2,3,1.1); m.box(63,17,3,2,1.1); m.box(71,6,2,2,2); m.box(57,20,2,2,1.1); m.box(66,8,1,2,2);
  m.box(8,47,2,3,1.1); m.box(14,51,3,2,1.1); m.box(5,55,2,2,2); m.box(18,43,2,2,1.1); m.box(13,45,1,2,2);
  m.box(27,47,2,2); m.box(34,57,2,2); m.box(50,53,2,2); m.box(70,34,2,2); m.box(56,33,2,2); m.box(67,42,2,2); m.box(74,55,2,2);
  m.sites=[{n:'A',x:59,z:8,w:11,d:11},{n:'B',x:7,z:45,w:11,d:10}];
  m.spawns=[[4,4,11,11],[62,50,12,10]]; m.via={A:[[30,8],[46,19],[32,17]],B:[[8,28],[18,21],[28,43]]};
  m.prop('tower',38,31,1);
  [[19,14],[26,21],[46,14],[52,14],[34,44],[56,42],[17,38],[3,38],[64,30],[76,30],[52,27]].forEach(([x,z],i)=>m.prop('palm',x,z,.9+(i%3)*.14));
  [[40,16],[60,28],[14,30],[44,47]].forEach(([x,z])=>m.prop('cupola',x,z,1)); [[50,45],[24,35]].forEach(([x,z])=>m.prop('watertank',x,z,1));
  m.awnings=[[19,5,6,7,3.5],[32,5,5,7,3.7],[30,14,5,4,3.4],[60,7,6,4,4.1],[63,15,6,4,4.2],[69,29,4,5,3.6],[52,33,6,5,3.6],[7,43,5,4,3.4],[28,53,6,6,3.6],[45,53,5,6,3.5],[5,20,7,4,3.4]];
  m.label('Ворота',9,9);m.label('Ткацкий ряд',30,8);m.label('Базар',65,20);m.label('Площадь',32,33);m.label('Арык',8,28);m.label('Постоялый двор',13,56);m.label('Гончарная',45,56);m.label('Караульня',70,38);
  return Object.assign(m,{id:'caravan',name:'Караван',desc:'Пустынный городок: базар на террасе и постоялый двор',
    pal:{wall:['adobe',4.6,'#ece0cc'],wall2:['plaster',4.2,'#e6dccb'],floor:['sand',4.5,'#ecdfc8'],roof:['adobe',5,'#cfbd9f'],trim:'#b3a184',paint:['#2f6a78','#8a4a2a','#6d5a2e'],accent:'#b8322a',grade:{ex:.98,sat:.94,con:1.06,lift:[0,.002,.010],gain:[1.02,1,.97]},ray:.03,sky:['#3f7fb8','#ecdcbc'],fog:'#e2cfa8',sun:'#ffe6bd',sunI:4.6,hemi:['#c3dbef','#b8925e'],hemiI:.75,dir:[-.55,.72,-.38]}}).finish(31337);
}
// BLACKSITE — закрытый завод: склад, турбинный зал, яма градирни, коллектор под цехами, погрузочная площадка.
function blacksite(){
  const m=builder(86,66,6.5,6);
  m.room(3,25,13,15);                                                     // атака: проходная
  m.room(5,9,8,16); m.hall(14,5,20,14,0,4.8); m.room(35,5,12,13);         // двор, склад, эстакада
  m.hall(50,4,21,17,1,5.6); m.stairs(47,6,3,6,'x',0,1);                   // A: турбинный зал
  m.room(19,20,5,9); m.room(16,29,10,7); m.stairs(26,29,3,7,'x',0,-1);    // переулок, проезд
  m.room(29,24,18,17,-1); m.stairs(36,21,5,3,'z',0,-1); m.room(36,18,5,3);// яма градирни
  m.stairs(47,30,3,5,'x',-1,0); m.hall(50,26,14,11,0,3.6);                // пультовая
  m.open(55,11,3,3); m.open(61,11,3,3); m.open(20,10,3,3);
  m.stairs(58,21,4,5,'z',1,0); m.hall(54,37,4,6,0,3.0);
  m.room(5,40,8,21); m.stairs(13,45,4,5,'x',0,-1.5); m.hall(17,45,26,5,-1.5,1.5); m.stairs(43,45,4,5,'x',-1.5,0); // коллектор
  m.hall(32,41,4,4,-1.5,1.5);
  m.room(13,53,34,8);                                                     // пути
  m.room(47,43,22,18); m.room(64,48,5,10,1); m.stairs(64,58,5,3,'z',1,0); // B: погрузка
  m.room(74,6,8,20); m.stairs(71,8,3,5,'x',1,0); m.room(74,26,9,14); m.room(74,40,8,12); m.room(69,44,5,4); m.room(64,29,10,5); // оборона
  m.room(13,10,1,4); m.room(34,7,1,5); m.room(20,19,4,1);
  m.door(13,10,1,4,3.0); m.door(34,7,1,5,3.2); m.door(20,19,4,1,2.9); m.door(49,6,1,6,4.0); m.door(58,21,4,1,3.8); m.door(71,8,1,5,4.0);
  m.door(16,45,1,5,1.5); m.door(43,45,1,5,1.5); m.door(49,30,1,5,3.0); m.door(64,29,1,5,2.9); m.door(58,25,4,1,3.0); m.door(54,37,4,1,2.7); m.door(54,42,4,1,2.7); m.door(16,29,1,7,3.6); m.door(73,44,1,4,3.2); m.door(12,53,1,8,3.8);
  // укрытия
  m.block('crate',6,17,2,2); m.block('barrier',9,12,3,1,1); m.block('pallet',10,21,2,2,.55); m.block('barrier',12,30,1,3,1);
  m.block('shelf',18,7,2,8,2.8); m.block('shelf',23,8,2,8,2.8); m.block('crate',28,6,2,2); m.block('crate',29,13,3,2,1.1); m.block('crate',28,15,2,2,2.0); m.block('drums',15,16,2,2,1.0);
  m.block('cont',39,8,2,5,2.6); m.block('crate',44,13,2,2); m.block('barrier',36,14,2,1,1); m.block('drums',44,5,2,2,1.0);
  m.block('turbine',55,7,8,3,2.4); m.block('turbine',55,15,8,3,2.4); m.block('crate',66,11,2,2); m.block('cabinet',68,16,2,3,2.1); m.block('crate',52,12,1,2,1.1); m.block('crate',51,18,2,2,1.1); m.block('drums',67,5,2,2,1.0);
  m.block('crate',20,24,2,2); m.block('barrier',22,30,1,2,1); m.block('drums',17,34,2,1,1.0);
  m.block('cooler',35,29,6,7,3.6); m.block('pump',31,25,3,2,1.3); m.block('pump',42,37,3,2,1.3); m.block('barrier',31,37,1,3,1); m.block('pipe',42,26,4,1,1.0); m.block('crate',44,30,2,2,1.1);
  m.block('console',53,29,1,4,1.15); m.block('console',58,33,4,1,1.15); m.block('cabinet',56,26,2,1,2.1); m.block('crate',61,28,2,1,1.1);
  m.block('drums',21,45,2,1,1.0); m.block('crate',28,48,2,2); m.block('pipe',36,46,3,1,.9); m.block('crate',39,48,1,2,1.1); m.block('crate',7,46,2,2); m.block('barrier',10,54,1,3,1);
  m.block('wagon',17,55,9,3,2.8); m.block('wagon',34,57,9,3,2.8); m.block('crate',30,53,2,2); m.block('crate',28,58,2,3,1.1); m.block('barrier',38,53,1,2,1);
  m.block('cont',51,44,2,5,2.6); m.block('cont',49,56,5,2,2.6); m.block('crate',56,49,3,2,1.1); m.block('crate',60,53,2,3,1.1); m.block('crate',59,45,2,2,1.1); m.block('truck',57,57,6,3,2.6); m.block('crate',66,52,2,2,1.1); m.block('barrier',48,50,1,3,1);
  m.block('crate',77,14,2,2); m.block('barrier',75,20,3,1,1); m.block('crate',78,44,2,2); m.block('barrier',67,31,1,3,1); m.block('drums',74,50,2,1,1.0);
  m.sites=[{n:'A',x:54,z:10,w:11,d:5},{n:'B',x:54,z:46,w:9,d:9}];
  m.spawns=[[4,27,8,12],[75,27,7,12]];
  m.via={A:[[31,10],[38,20],[60,24]],B:[[56,40],[30,47],[27,54]]};                 // подходы: склад, градирня, пультовая | лестница, коллектор, пути
  m.lit(14,5,20,14,3.75,{i:2.3,r:11}); m.lit(50,4,21,17,4.5,{i:2,r:12}); m.lit(50,26,14,11,3.1,{k:'tube',c:'#dcebff',i:1.1,s:5,r:8}); m.lit(54,37,4,6,2.7,{k:'tube',c:'#dcebff',i:.8,r:7});
  m.lit(17,45,26,5,1.2,{k:'tube',c:'#cfe6d8',i:.9,s:5.4,r:7}); m.lit(32,41,4,4,1.2,{k:'tube',c:'#cfe6d8',i:.8,r:6});
  m.post(4.6,39.4,0,-1); m.post(12.4,60.4,0,-1); m.post(45.4,60.4,0,-1); m.post(68.4,43.6,-1,0); m.post(81.4,27.0,-1,0); m.post(74.5,24.5,0,-1); m.post(29.5,40.4,0,-1); m.post(46.4,24.6,-1,0);
  m.rails=[[13,47,56.5],[13,47,58.5]]; m.motes={k:'dust',c:'#ffe2b8',n:700}; m.steam=[[32.5,.5,27,1.2],[44,.5,38,1.2],[38,4.6,32.5,3.4],[46.6,-.2,45.6,.8],[13.4,2.6,24.2,.7],[62.5,2.7,43.2,.8]];
  m.fz=[[14,5,20,14,'slab'],[50,4,21,17,'slab'],[50,26,14,11,'slab'],[54,37,4,6,'slab'],[17,45,26,5,'pit'],[32,41,4,4,'pit'],[29,24,18,17,'pit'],[13,53,34,8,'gravel'],[64,48,5,10,'slab'],[35,5,12,13,'slab']];
  m.label('Проходная',8,37);m.label('Склад',26,17);m.label('Эстакада',41,16);m.label('Турбинный зал',62,19);m.label('Градирня',38,38);m.label('Пультовая',57,35);m.label('Коллектор',26,47);m.label('Пути',29,55);m.label('Погрузка',55,53);m.label('Вахта',78,32);
  return Object.assign(m,{id:'blacksite',name:'BLACKSITE',desc:'Закрытый завод: турбинный зал, яма градирни и коллектор под цехами',style:'industrial',stage:[54.3,54.7,2.2],
    pal:{wall:['panel',5,'#c2c1bb'],wall2:['brick',2.2,'#b08f7c'],inner:['plaster',4.5,'#a9aca4'],floor:['asphalt',7,'#ffffff'],fl:{slab:['slab',6,'#b9b9b4'],pit:['slab',5,'#97a29c'],gravel:['sand',4,'#8f8b84']},stair:['tread',1.6,'#a8acad'],dado:'#44605c',ground:['#6b675e','#54574f'],hills:5,amb:.06,roof:['concrete',5,'#7d8082'],trim:'#6d7174',paint:['#5b3a2a','#36474f','#6b6a3c'],accent:'#d8a02c',grade:{ex:1.06,sat:.95,con:1.07,lift:[-.002,.003,.010],gain:[1.03,1,.96]},ray:.028,sky:['#6d86a0','#e2d3bd'],fog:'#bdbcb6',sun:'#ffe0b8',sunI:4.6,hemi:['#cdd9e6','#857b6e'],hemiI:1.25,dir:[-.62,.56,.46]}}).finish(9137);
}
// DUST DISTRICT — старый город: ворота, дом с двором, крытый базар, цистерна под улицами, площадь с часовой башней.
function dust(){
  const m=builder(84,66,6,5.5);
  m.room(3,45,14,16);                                                       // атака: городские ворота
  m.room(4,13,8,32); m.room(4,5,20,8); m.stairs(24,6,4,6,'x',0,1);          // западная улица
  m.room(28,4,19,17,1); m.stairs(47,7,4,6,'x',1,0);                         // A: двор караван-сарая
  m.hall(15,18,11,13,0,3.5); m.room(12,22,3,4); m.room(26,24,3,4); m.room(19,13,4,5); // дом с двором
  m.room(12,38,17,6); m.room(29,25,20,17); m.stairs(35,21,5,4,'z',1,0);     // переулок, площадь
  m.hall(49,28,12,6,0,3.5); m.room(61,27,8,8); m.room(56,34,5,9);           // крытый базар
  m.stairs(17,46,4,4,'x',0,-1.5); m.hall(21,45,24,6,-1.5,1.5); m.stairs(45,46,5,4,'x',-1.5,0); m.room(50,46,2,4); m.stairs(36,42,5,3,'z',0,-1.5); // цистерна
  m.room(17,53,35,7); m.room(52,43,24,18); m.room(69,20,8,23);              // красильный ряд, B: площадь мастеров
  m.room(51,6,15,8); m.room(66,5,14,15);                                    // оборона: цитадель
  m.room(69,53,7,8,1); m.stairs(66,55,3,5,'x',0,1);                         // помост на B
  m.wall(36,4,2,5);
  m.open(18,22,5,5); m.open(26,46,3,3); m.open(52,30,3,2);
  m.wall(37,31,4,4,9.4);                                                    // часовая башня
  m.door(12,22,1,4,2.7); m.door(28,24,1,4,2.7); m.door(19,13,4,1,2.7); m.door(24,6,1,6,3.4); m.door(47,7,1,6,3.6); m.door(35,24,5,1,3.0); m.door(12,38,1,6,3.0); m.door(17,53,1,7,3.6); m.door(4,44,8,1,3.4); m.door(56,42,5,1,3.0); m.door(69,42,8,1,3.4); m.door(65,6,1,8,3.4); m.door(69,20,8,1,3.4); m.door(51,46,1,4,2.8); m.door(61,28,1,6,3.0);
  m.block('cart',8,58,3,2,1.2); m.block('crate',14,58,2,2); m.block('jars',4,58,2,2,1.0); m.block('stone',9,41,3,1,1.0);
  m.block('jars',4,24,2,2,1.0); m.block('crate',10,31,2,2); m.block('stall',4,34,2,3,1.1); m.block('cart',9,18,2,3,1.2); m.block('sacks',5,6,3,2,.6); m.block('crate',16,5,2,2); m.block('stall',18,11,4,2,1.1);
  m.block('well',32,10,3,3,.95); m.block('crate',41,8,2,3,1.1); m.block('crate',38,15,3,2,1.1); m.block('sacks',44,16,2,3,.6); m.block('crate',30,16,2,2,2.0); m.block('jars',39,4,2,2,1.0); m.block('stone',45,11,1,3,1.0);
  m.block('divan',15,19,2,3,.55); m.block('jars',24,19,2,2,1.0); m.block('divan',16,29,3,2,.55); m.block('shelf',24,28,2,3,2.3);
  m.block('sacks',20,38,2,2,.6); m.block('crate',24,42,2,2); m.block('stall',31,27,3,2,1.1); m.block('stall',43,36,2,3,1.1); m.block('crate',45,26,2,2); m.block('jars',30,37,2,2,1.0); m.block('cart',36,38,3,2,1.2); m.block('stone',42,30,1,3,1.0);
  m.block('stall',50,28,3,1,1.1); m.block('stall',55,33,3,1,1.1); m.block('rugs',58,28,2,2,1.0); m.block('crate',64,27,2,2); m.block('crate',56,37,2,2);
  m.block('pillar',25,47,1,1,3.1); m.block('pillar',31,47,1,1,3.1); m.block('pillar',37,47,1,1,3.1); m.block('pillar',42,49,1,1,3.1); m.block('crate',29,49,2,2,1.1); m.block('jars',22,45,2,1,1.0);
  m.block('vat',22,53,3,3,.95); m.block('vat',32,53,3,3,.95); m.block('crate',37,58,2,2); m.wall(27,53,2,4); m.wall(41,56,2,4); m.block('rugs',44,57,3,2,1.0); m.block('vat',47,53,3,2,.95);
  m.block('well',61,49,4,4,.95); m.block('stall',54,45,3,2,1.1); m.block('crate',55,55,2,3,1.1); m.block('crate',63,56,2,2,2.0); m.block('sacks',59,59,3,2,.6); m.block('crate',67,46,3,2,1.1); m.block('cart',72,47,2,3,1.2); m.block('crate',71,58,2,2,1.1); m.block('stone',57,51,1,3,1.0);
  m.block('crate',55,6,2,2); m.block('jars',60,12,2,2,1.0); m.block('cart',71,26,2,3,1.2); m.block('stone',74,34,3,1,1.0); m.block('crate',69,37,2,2); m.block('jars',78,6,2,2,1.0); 
  m.sites=[{n:'A',x:31,z:7,w:12,d:10},{n:'B',x:56,z:46,w:12,d:11}];
  m.spawns=[[4,47,12,10],[68,8,10,10]];
  m.via={A:[[17,9],[37,22],[20,15]],B:[[34,56],[30,48],[58,39]]};
  m.lit(15,18,11,13,2.6,{s:5,r:8,i:1.3,c:'#ffbf78'}); m.lit(49,28,12,6,2.7,{s:4,r:8,i:1.6,c:'#ffbf78'}); m.lit(21,45,24,6,.55,{s:6,r:8,i:1.5,c:'#ffb468'});
  m.decor.push({k:'clock',x:39,y:9.4,z:33});
  for(const[x,z,r,c]of[[22,33,2.3],[63,22,2.8],[31,43,1.9,'white'],[52,38,2.1],[14,33,1.7,'white'],[60,3,2],[2,30,1.6]])m.decor.push({k:'dome',x,y:m.h[z*84+x],z,r,c});
  for(const[x,y,z,x1,z1,v]of[[4,4.6,16,12,17.5,'flag'],[4,4.4,28,12,27,'wash'],[4,4.8,38,12,39,'flag'],[29,5.2,26,49,30,'flag'],[29,5.1,40,37,33.5,'flag'],[41,5.2,33,49,40,'lamp'],[18,4.6,53,24,60,'wash'],[33,4.7,53,38,60,'wash'],[44,4.7,53,50,60,'flag'],[52,5,44,76,52,'flag'],[52,5.1,56,69,48,'lamp'],[28,5.6,18,47,16,'flag'],[69,4.7,24,77,25,'wash'],[69,4.8,36,77,34,'flag']])m.decor.push({k:'line',x,y,z,x1,z1,v});
  for(const[x,z]of[[28.5,20.5],[46.4,4.5],[29.5,41.4],[48.4,25.6],[52.6,60.4],[75.4,43.6],[4.6,13.6],[23.4,5.6],[51.6,13.4],[79.4,19.4],[17,60.4],[68.5,34.4]]){const y=m.h[(z|0)*84+(x|0)];m.decor.push({k:'post',x,y,z});m.lamp(x,y+3.4,z,'#ffbe7c',8,1.0,'none')}
  m.decor.push({k:'rug',x:17,y:0,z:19.4,w:3,d:2},{k:'rug',x:20,y:0,z:28,w:3.4,d:2});
  m.awnings=[[4,18,8,4,3.7],[4,30,8,4,3.6],[12,38,6,6,3.5],[20,53,5,7,3.7],[44,53,5,7,3.7],[56,35,5,5,3.5],[69,28,8,4,3.6],[52,6,5,8,3.8]];
  m.fz=[[15,18,11,13,'slab'],[18,22,5,5,'tile'],[49,28,12,6,'pav'],[21,45,24,6,'pav'],[28,4,19,17,'pav'],[56,46,12,11,'pav']]; m.motes={k:'dust',c:'#ffdcae',n:800}; m.steam=[[24,1.2,54.5,1],[33.5,1.2,54.5,1],[48.5,1.2,54,.9]];
  [[3,43],[13,32],[50,24],[66,24],[79,36],[64,40],[24,35]].forEach(([x,z],i)=>m.prop('palm',x,z,.9+(i%3)*.16));
  m.label('Городские ворота',9,58);m.label('Западная улица',7,28);m.label('Караван-сарай',36,18);m.label('Дом с двором',17,26);m.label('Площадь',33,34);m.label('Базар',56,31);m.label('Цистерна',33,49);m.label('Красильный ряд',35,56);m.label('Площадь мастеров',58,57);m.label('Цитадель',74,14);
  return Object.assign(m,{id:'dust',name:'DUST DISTRICT',desc:'Старый город: крытый базар, цистерна под улицами и площадь мастеров',style:'oldtown',
    pal:{wall:['lime',4.5,'#e2c9a0'],wall2:['lime',4.5,'#d0a27c'],walls:[['lime',4.5,'#e6cfa6'],['lime',4.8,'#d9a27c'],['lime',4.2,'#efe6d2'],['lime',4.6,'#c9b48e'],['lime',5,'#a9bdb8']],inner:['lime',4.2,'#e4d4b8'],fl:{slab:['paving',3.4,'#c9a98a'],tile:['tile',2,'#ffffff'],pav:['paving',4,'#e0cfae']},stair:['stone',2.4,'#cdb995'],ground:['#c9ac7c','#a98c62'],hills:14,amb:.07,floor:['cobble',3.4,'#e6d9c4'],roof:['concrete',5,'#a8957a'],trim:'#a99676',paint:['#3b6b6a','#7a4a2c','#8c6a34'],accent:'#b8502a',grade:{ex:.98,sat:.93,con:1.06,lift:[-.002,.002,.012],gain:[1.03,1,.97]},ray:.032,sky:['#5b8fc0','#f3d9b4'],fog:'#dcc6a2',sun:'#ffdcae',sunI:4.8,hemi:['#cfe0ee','#b0906a'],hemiI:1.05,dir:[.58,.60,-.52]}}).finish(5171);
}
// FROSTLINE — полярная станция: ледяная пещера, лабораторный блок, буровая и антенное поле.
function frost(){
  const m=builder(84,66,6,5.5);
  m.room(3,25,12,16);                                                       // атака: вертодром
  m.room(5,8,8,17); m.stairs(13,8,4,5,'x',0,-1); m.hall(17,6,18,8,-1,2.3); m.stairs(35,8,5,5,'x',-1,0); // ледяная пещера
  m.hall(40,4,20,18,0,5.0);                                                 // A: буровая
  m.room(15,28,7,9); m.hall(22,26,16,12,0,3.2); m.room(38,24,12,16); m.room(44,22,5,2); // лаборатория, двор
  m.wall(22,26,1,12); m.room(22,31,1,5); m.wall(37,26,1,12); m.room(37,28,1,4); m.wall(29,26,1,7);
  m.hall(50,34,12,5,0,2.9); m.room(62,34,5,5);                              // переход
  m.room(5,41,8,15); m.room(13,48,26,8); m.stairs(39,49,5,6,'x',0,1.5);     // ледовый каньон
  m.room(44,43,21,17,1.5); m.stairs(45,40,4,3,'z',0,1.5); m.room(26,38,5,10); // B: антенное поле
  m.room(67,24,13,16); m.room(66,10,12,14); m.room(60,12,6,5);              // оборона: жилой блок
  m.room(68,40,9,14); m.stairs(65,46,3,5,'x',1.5,0);
  m.wall(24,48,3,3); m.wall(33,52,2,4);
  m.hall(52,52,6,7,1.5,4.4);                                                // пост связи на B
  m.wall(52,52,6,7); m.hall(53,53,4,5,1.5,4.4); m.room(54,52,2,1,1.5); m.room(57,55,1,2,1.5);
  m.open(47,10,6,6); m.open(28,9,2,3);
  m.door(13,8,1,5,2.8); m.door(39,8,1,5,2.8); m.door(21,31,1,5,2.8); m.door(38,28,1,4,2.8); m.door(44,22,5,1,2.9); m.door(50,34,1,5,2.7); m.door(61,34,1,5,2.7); m.door(60,12,1,5,3.0); m.door(26,37,5,1,2.7); m.door(54,52,2,1,3.9); m.door(57,55,1,2,3.9);
  m.block('case',3,25,2,2,1.1); m.block('snowcat',9,36,5,3,2.3); m.block('drift',12,25,3,1,1.0); m.block('fuel',3,34,2,3,1.2);
  m.block('drift',6,18,3,2,1.0); m.block('case',10,12,2,2,1.1); m.block('case',7,9,2,1,1.1); m.block('ice',21,7,2,2,1.4); m.block('ice',25,11,3,2,1.2); m.block('ice',31,6,2,3,1.4); m.block('case',30,12,2,1,1.0);
  m.block('derrick',48,11,4,4,4.6); m.block('gen',42,5,4,2,1.5); m.block('gen',54,18,4,2,1.5); m.block('case',42,16,2,3,1.1); m.block('case',55,7,3,2,1.1); m.block('rack',57,13,1,3,2.1); m.block('case',45,19,2,2,1.1); m.block('pipe',50,5,4,1,1.0); m.block('case',43,10,1,2,1.1);
  m.block('drift',16,29,2,2,1.0); m.block('bench',24,28,4,1,1.05); m.block('bench',25,35,5,1,1.05); m.block('rack',32,26,3,1,2.1); m.block('bench',33,32,1,4,1.05); m.block('case',23,36,2,2,1.1);
  m.block('case',41,27,2,2,1.1); m.block('snowcat',43,33,5,3,2.3); m.block('drift',47,25,3,2,1.0); m.block('fuel',38,37,2,2,1.2); m.block('case',56,38,2,1,1.1); m.block('case',53,34,1,1,1.1);
  m.block('drift',6,46,2,3,1.0); m.block('case',10,52,2,2,1.1); m.block('ice',17,48,2,3,1.4); m.block('drift',23,53,4,3,1.1); m.block('ice',30,49,3,2,1.2); m.block('case',37,53,2,2,1.1); m.block('drift',27,42,2,2,1.0);
  m.block('dish',47,54,3,3,1.2); m.block('dish',59,45,3,3,1.2); m.block('case',53,47,3,2,1.1); m.block('fuel',46,46,2,2,1.2); m.block('gen',61,55,2,4,1.5); m.block('case',49,50,2,2,2.0); m.block('case',58,50,2,1,1.1); m.block('drift',63,50,2,2,1.0); m.block('rack',53,57,2,1,2.1);
  m.block('drift',73,27,3,2,1.0); m.block('case',69,12,2,2,1.1); m.block('fuel',74,18,2,3,1.2); m.block('case',70,45,2,2,1.1); m.block('drift',74,50,3,2,1.0); m.block('case',63,38,2,1,1.1);
  m.sites=[{n:'A',x:43,z:8,w:13,d:10},{n:'B',x:47,z:45,w:13,d:7}];
  m.spawns=[[6,26,8,9],[69,29,10,10]];
  m.via={A:[[26,10],[46,26],[30,31]],B:[[24,51],[46,41],[28,44]]};
  m.lit(40,4,20,18,4.1,{i:2.1,r:12}); m.lit(23,26,14,12,3.12,{k:'tube',c:'#e4f1ff',i:1.3,s:4,r:8}); m.lit(50,34,12,5,2.82,{k:'tube',c:'#ffe2bd',i:1.1,s:4,r:7}); m.lit(53,53,4,5,4.3,{k:'tube',c:'#e4f1ff',i:1.2,r:7});
  for(const[x,z]of[[19,8],[24,12.5],[29,8.5],[33,12]])m.lamp(x,-.4,z,'#8fcdea',7.5,1.15,'none');
  m.post(14.4,40.4,-1,0,'#dcecff'); m.post(5.5,24.4,0,-1,'#dcecff'); m.post(12.4,55.4,0,-1,'#dcecff'); m.post(38.5,24.6,0,1,'#dcecff'); m.post(49.4,39.4,-1,0,'#dcecff'); m.post(44.6,59.4,1,0,'#dcecff'); m.post(64.4,43.6,-1,0,'#dcecff'); m.post(67.6,39.4,1,0,'#dcecff'); m.post(77.4,10.6,-1,0,'#dcecff'); m.post(76.4,53.4,-1,0,'#dcecff'); m.post(15.5,28.5,0,1,'#dcecff'); m.post(38.4,48.6,-1,0,'#dcecff');
  m.decor.push({k:'helipad',x:9,y:0,z:31},{k:'mast',x:51,y:6.5,z:40.8,h:19},{k:'mast',x:35,y:6.5,z:22,h:15},{k:'radome',x:58,y:6.4,z:26,r:3.6},{k:'radome',x:20,y:6.4,z:20,r:2.8},{k:'radome',x:72,y:6.4,z:57,r:3},{k:'mast',x:64,y:6.5,z:8,h:14});
  m.fz=[[40,4,20,18,'tread'],[22,26,16,12,'slab'],[50,34,12,5,'slab'],[53,53,4,5,'slab'],[17,6,18,8,'icef'],[44,43,21,17,'icef2']]; m.wz=[[13,5,28,10,'ice'],[5,41,8,15,'rock'],[13,48,31,8,'rock'],[5,8,8,17,'rock'],[26,38,5,10,'rock']];
  m.motes={k:'snow',c:'#ffffff',n:2600,wind:[1.7,.8]}; m.steam=[[44,1.5,6,1.2],[56,1.5,19,1.2],[62,3.0,57,1.3],[50.5,5.0,13,1.6],[21,3.5,27,.8]];
  m.label('Вертодром',8,34);m.label('Ледяная пещера',26,9);m.label('Буровая',56,16);m.label('Лаборатория',30,32);m.label('Двор',42,30);m.label('Переход',57,36);m.label('Каньон',21,51);m.label('Антенное поле',50,57);m.label('Пост связи',55,55);m.label('Жилой блок',74,33);
  return Object.assign(m,{id:'frost',name:'FROSTLINE',desc:'Полярная станция: ледяная пещера, буровая и антенное поле под сиянием',style:'polar',
    pal:{wall:['hull',5,'#d8dde0'],wall2:['hull',5,'#c96a35'],walls:[['hull',5,'#dfe4e6'],['hull',5,'#c9683a'],['hull',5,'#dfe4e6'],['hull',5,'#4c6a84'],['hull',5,'#cfd6d9']],wzm:{ice:['rock',4,'#c6e0ec'],rock:['rock',5,'#dfe7f0']},inner:['hull',5,'#dfe4e6'],fl:{tread:['tread',1.8,'#9aa3a8'],slab:['slab',4,'#aeb9c0'],icef:['packed',4,'#a8d4ea'],icef2:['packed',6,'#f2f7ff']},stair:['tread',1.6,'#aab4ba'],ground:['#e9eff7','#c3d0e0'],hills:26,amb:.09,aurora:.75,floor:['packed',5,'#ffffff'],roof:['packed',6,'#ffffff'],trim:'#6e7780',paint:['#c4612a','#33506a','#5d676e'],accent:'#e07a2c',grade:{ex:.98,sat:.88,con:1.06,lift:[-.002,.002,.012],gain:[1.02,1,.99]},ray:.022,sky:['#1d3354','#9fb2c6'],fog:'#93a6ba',sun:'#ffd9c4',sunI:2.4,hemi:['#9fbde0','#8b97a8'],hemiI:1.0,dir:[.66,.34,.60]}}).finish(2903);
}
export const MAPS={blacksite:blacksite(),dust:dust(),frost:frost(),caravan:caravan(),shipyard:shipyard(),greenhouse:greenhouse(),observatory:observatory()};
export const siteAt=(m,x,z)=>m.sites.find(s=>x>=s.x&&x<s.x+s.w&&z>=s.z&&z<s.z+s.d);
