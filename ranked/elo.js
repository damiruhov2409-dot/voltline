// EloCalculator: чистые функции, без состояния и без данных клиента.
export const avg=l=>l.reduce((a,b)=>a+b,0)/(l.length||1);
export const expected=(own,opp)=>1/(1+10**((opp-own)/400));
// изменение для каждого в команде: own, opp — средний Elo команд
export const delta=(own,opp,win,k=50,scale=1)=>{const d=k*((win?1:0)-expected(own,opp));return Math.round((win?Math.max(1,d):Math.min(-1,d))*scale)||0};
export function level(elo,t){let l=1;while(l<t.length&&elo>=t[l])l++;return{level:l,lo:t[l-1],hi:t[l]??null}}
// повторные матчи одним составом: n — сколько уже сыграно за сутки
export const farmScale=(n,f)=>n<f.full?1:n<f.half?.5:0;
// сколько побед нужно сейчас: 13 в основное время, дальше овертаймы по ot раундов за сторону
export const target=(played,half,ot)=>played<half*2?half+1:half+ot*(Math.floor((played-half*2)/(ot*2))+1)+1;
// меняются ли стороны перед следующим раундом
export const swaps=(played,half,ot)=>played===half||played>half*2&&(played-half*2)%(ot*2)===ot;
// делит игроков на две команды с самым близким средним Elo; в команде A средний не выше
export function split(l){
  const n=l.length/2,sum=l.reduce((a,p)=>a+p.elo,0);let best=null,bd=1e9;
  const go=(i,a,s)=>{if(a.length===n){const d=Math.abs(sum-2*s);if(d<bd){bd=d;best=a}return}for(let j=i;j<=l.length-(n-a.length);j++)go(j+1,[...a,l[j]],s+l[j].elo)};go(1,[l[0]],l[0].elo);
  const r=l.filter(p=>!best.includes(p));return avg(best.map(p=>p.elo))<=avg(r.map(p=>p.elo))?[best,r]:[r,best]}
