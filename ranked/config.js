// Настройки рейтингового режима. RANK_TEST=1 — короткие матчи и 1×1, чтобы проверить всё двумя вкладками.
import {MAPS} from '../shared/maps.js';
export const TEST=process.env.RANK_TEST==='1';
export const CFG={
  sizes:TEST?[1,2,3,5]:[2,3,5],maps:Object.keys(MAPS),
  elo:{start:1000,k:50,floor:100,levels:[0,650,800,950,1100,1250,1400,1600,1800,2000]}, // levels — с какого Elo начинается уровень
  queue:{base:100,step:50,every:10e3,max:800}, // коридор Elo: ±base и ещё step за каждые every мс ожидания
  ready:20e3,missBan:60e3,          // не подтвердил матч — минута без поиска
  ban:15e3,side:15e3,               // ход капитана: бан карты, выбор стороны
  back:180e3,                       // сколько всего можно пробыть вне матча
  leave:{elo:15,bans:[30*60e3,2*3600e3,24*3600e3],reset:7*24*3600e3}, // за уход: поражение и ещё 15 Elo; запрет растёт, если повторять
  farm:{window:24*3600e3,full:3,half:6,rounds:3}, // один состав за сутки: 3 матча полный Elo, ещё 3 — половина, дальше 0; меньше 3 настоящих раундов очков не даёт
  sameIp:TEST,                      // пускать ли в один матч игроков с одного адреса
  rules:TEST?{half:2,ot:1,buy:6,live:60,post:4}:{half:12,ot:3,buy:15,live:105,post:5},
  warm:TEST?5:15,otMoney:10000};
