// Каталог раскрасок и наклеек: магазин, инвентарь и проверка на сервере берут его отсюда. Рисунок раскраски — в gunmesh.js, наклейки — в stickers.js.
export const FINISH={
  std:{r:0,name:'Заводская',price:0,sw:['#3a3d42','#8a5730'],desc:'Металл, полимер и дерево как с завода'},
  ember:{r:1,name:'Тлеющий уголь',price:300,sw:['#1b1b1e','#a01f2b'],desc:'Чёрный корпус, раскалённые трещины'},
  dune:{r:1,name:'Дюна',price:300,sw:['#a98b5f','#6b5238'],desc:'Песочный полимер и бронза'},
  topo:{r:1,name:'Топография',price:350,sw:['#24564f','#d9b77a'],desc:'Линии высот со старой карты перевала'},
  splinter:{r:1,name:'Осколок',price:350,sw:['#5f6a73','#c8742c'],desc:'Острые грани серого, ржавого и белого'},
  taiga:{r:2,name:'Тайга',price:450,sw:['#3b4732','#c99a63'],desc:'Тёмная зелень и светлое дерево'},
  weave:{r:2,name:'Углеткань',price:500,sw:['#15171a','#4a4f56'],desc:'Плетёный углепластик под лаком'},
  ink:{r:2,name:'Чернила',price:500,sw:['#efe9dc','#16171b'],desc:'Белая эмаль и разлитая тушь'},
  scale:{r:2,name:'Прибой',price:550,sw:['#17466b','#e9e3d0'],desc:'Синяя чешуя волн с белыми гребнями'},
  rime:{r:3,name:'Изморозь',price:600,sw:['#d5dce2','#8fa9bb'],desc:'Белая керамика и холодная сталь'},
  kumach:{r:3,name:'Кумач',price:700,sw:['#9c1f24','#f0e2c4'],desc:'Красное полотно с вышитым узором'},
  comb:{r:3,name:'Соты',price:750,sw:['#33383e','#ff8a2a'],desc:'Шестигранная броня, часть ячеек светится'},
  neon:{r:3,name:'Ночная смена',price:800,sw:['#17131f','#ff3f8e'],desc:'Розовые и бирюзовые полосы на чёрном'},
  dusk:{r:3,name:'Закат на рейде',price:800,sw:['#3c1f5e','#ff8f3f'],desc:'Переход от фиолетового неба к оранжевой воде'},
  brass:{r:4,name:'Старая латунь',price:900,sw:['#a87b36','#5b2f1c'],desc:'Латунь, потёртая до блеска'},
  damask:{r:4,name:'Булат',price:1100,sw:['#2b2f35','#b9bec4'],desc:'Слоистая сталь с протравленным узором'},
  arc:{r:4,name:'Разряд',price:1200,sw:['#0d1524','#46c8ff'],desc:'Тёмно-синий корпус, по которому бегут молнии'},
  pearl:{r:4,name:'Жемчуг',price:1300,sw:['#efe6f2','#9fd0dc'],desc:'Перламутр: цвет меняется от поворота'},
};
// k: 0 бумага, 1 голограмма, 2 фольга; место в листе — порядок в списке
export const STICKER={
  volt:{name:'VOLTLINE',r:0,k:0,price:80,desc:'Знак игры'},
  kot:{name:'Рыжий кот',r:0,k:0,price:100,desc:'Тот самый, пропавший'},
  chai:{name:'Чай в дороге',r:0,k:0,price:100,desc:'Стакан в подстаканнике'},
  pelmen:{name:'Пельмень',r:0,k:0,price:100,desc:'Сытый и довольный'},
  grib:{name:'Мухомор',r:0,k:0,price:100,desc:'Не есть'},
  kaktus:{name:'Колючий',r:0,k:0,price:100,desc:'Кактус в горшке'},
  v380:{name:'380 вольт',r:1,k:0,price:150,desc:'Знак опасного напряжения'},
  raketa:{name:'Поехали',r:1,k:0,price:180,desc:'Ракета на взлёте'},
  ryba:{name:'Скелет щуки',r:1,k:0,price:180,desc:'Всё, что осталось от рыбалки'},
  sova:{name:'Ночная сова',r:1,k:0,price:200,desc:'Видит в темноте'},
  tashu:{name:'Тащу!',r:1,k:0,price:200,desc:'Для тех, кто один против пятерых'},
  mimo:{name:'Мимо',r:1,k:0,price:200,desc:'Бывает с каждым'},
  krasava:{name:'Красавчик',r:1,k:0,price:200,desc:'Похвала от команды'},
  osmi:{name:'Осьминог',r:2,k:0,price:280,desc:'Восемь рук, ни одной пустой'},
  matr:{name:'Матрёшка',r:2,k:0,price:280,desc:'Внутри ещё одна'},
  lampa:{name:'Перегорел',r:3,k:1,price:450,desc:'Лампочка с черепом внутри'},
  glaz:{name:'Всё вижу',r:3,k:1,price:450,desc:'Глаз в лучах'},
  volna:{name:'Девятый вал',r:3,k:1,price:450,desc:'Волна и солнце'},
  luna:{name:'Лунатик',r:3,k:1,price:450,desc:'Спящий месяц'},
  disk:{name:'Двойные сутки',r:3,k:1,price:500,desc:'Виниловая пластинка'},
  sneg:{name:'Полярник',r:4,k:2,price:700,desc:'Снежинка'},
  shest:{name:'Механик',r:4,k:2,price:700,desc:'Шестерня и ключ'},
  korona:{name:'Лучший в матче',r:4,k:2,price:900,desc:'Корона'},
  zmey:{name:'Змей',r:4,k:2,price:900,desc:'Свернувшийся дракон'},
};
export const SK=Object.keys(STICKER),SLOTS=4;
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
// вид оружия одной строкой: «раскраска:наклейка,наклейка,наклейка,наклейка»
export const packLook=(fin,st)=>st&&st.some(Boolean)?`${fin}:${st.map(s=>s||'').join(',')}`:fin;
export function parseLook(s){const[f,k='']=String(s||'std').split(':'),a=k.split(',');return{fin:own(FINISH,f)?f:'std',st:Array.from({length:SLOTS},(_,i)=>own(STICKER,a[i])?a[i]:null)}}
// то, что прислал игрок, перед показом остальным: только известные названия, не больше числа образцов
export function cleanGuns(o,ids){const r={};if(o&&typeof o==='object')for(const id of ids){if(!own(o,id)||typeof o[id]!=='string'||o[id].length>80)continue;const l=parseLook(o[id]),s=packLook(l.fin,l.st);if(s!=='std')r[id]=s}return r}
