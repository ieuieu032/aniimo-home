// 12/29 計算した配置を、時間を追って動かしてみる試算(時々切り替える用)。材料の取り合いで、表のコインが実際には出ない配置を見つける
(function (G) {
const F={カエデシロップ:[9,30,21,'凍',21],ヤナギ:[5,8,1,0,1],竹:[10,30,8,0,8],'高速レシピ・竹':[23,30,8,0,21],レモン:[8,30,8,0,8],'高速レシピ・レモン':[42,30,8,0,47],桜:[7,30,21,'暖',21],リンゴ:[8,30,21,'涼',21],'高速レシピ・カエデシロップ':[30,30,21,'凍',75],シュロの皮:[6,30,47,'猛',47],クリ:[7,30,47,'暖',47],クルミ:[6,30,47,'日',47],天然ゴム:[3,30,75,'猛',75],ココナッツ:[5,30,75,'猛',75],カカオ:[6,30,122,'猛',122],オレンジの花:[8,30,122,'日',122],スターフルーツ:[6,30,197,'日',197],コーヒーチェリー:[10,30,197,0,197],'高速レシピ・カカオ':[9,30,122,'猛',197],'高速レシピ・ココナッツ':[8,30,75,'猛',122],スノーパイン:[8,30,0,'日',null],
小麦:[5,3,0,0],'高速レシピ・小麦':[42,15,0,0],ジャガイモ:[2,8,1,0],'高速レシピ・ジャガイモ':[46,30,1,0],イネ:[18,30,12,0],'高速レシピ・イネ':[79,30,12,0],大豆:[16,30,12,0],バラ:[8,30,21,'涼'],綿花:[7,30,21,0],イチゴ:[8,30,32,'涼'],'高速レシピ・イチゴ':[26,30,32,'涼'],ラベンダー:[7,30,32,'日'],サトウキビ:[6,30,32,'猛'],上級小麦:[15,30,0,0],高麗人参:[3,30,56,'涼'],ブドウ:[9,30,56,'日'],クランベリー:[7,30,97,'凍'],リュウゼツラン:[6,30,97,'猛'],'高速レシピ・リュウゼツラン':[10,30,97,'猛'],モロコシ:[10,30,165,'日'],上級ジャガイモ:[6,30,1,0],ちびショウガ:[8,30,0,'暖']};
const P={'鉱山|岩石':[.4,1,.5],'鉱山|粘土':[1/3,2,1.6],'鉱山|貝殻':[.2,2,32/6],'鉱山|銅鉱石':[1/6,3,11.2],'鉱山|石英鉱石':[2/15,3,21.5],'鉱山|宝石':[1/15,3,61],'鉱山|銀鉱石':[1/15,3,82.5],
'井戸|高速レシピ・井戸水':[.5,1],'井戸|井戸水':[1/3,1],'井戸|清水':[4/15,2],'井戸|高速レシピ・清水':[.68/1.2,3],'井戸|深層湧水':[.2,3],'井戸|高速レシピ・深層湧水':[.3,3],'井戸|天然鉱泉':[.2,3],'井戸|高速レシピ・天然鉱泉':[.3,3],'井戸|雪解けの冷泉':[.2,3],'井戸|高速レシピ・雪解けの冷泉':[.3,3],
'潮の砂城|高速レシピ・海塩':[1.288/1.68,2],'潮の砂城|海塩':[1/3,1],'潮の砂城|真珠':[1/15,3],'潮の砂城|高速レシピ・真珠':[2/15,3],'潮の砂城|ソフトクリーム':[1/15,3],'潮の砂城|高速レシピ・ソフトクリーム':[.1,3],'潮の砂城|綺羅貝のかけら':[1/15,3],'潮の砂城|高速レシピ・綺羅貝のかけら':[.1,3],'ミツドリハウス|ハチミツ':[2/15,3],'わたぐも草ベッド|高速レシピ・花びら':[13/30,3],'わたぐも草ベッド|羊毛':[2/15,2],'わたぐも草ベッド|高速レシピ・羊毛':[.2,3],'わたぐも草ベッド|花びら':[.2,3],'星降るハンモック|星':[1/15,3],'星降るハンモック|金粉の傘':[4/15,3],'花舞風車|鱗粉':[4/15,3],'花舞風車|高速レシピ・鱗粉':[.4,3],'ミツドリハウス|香晶':[.224/1.2,3],'ミツドリハウス|高速レシピ・香晶':[.56/1.2,3]};
function make(S) {
const AL={'カエデシロップ':'カエデ','シュロの皮':'シュロ','スノーパイン':'椒','スノーパインの葉':'椒','ちびショウガ':'大根'};const IT=p=>{const q=p.replace('高速レシピ・','');return AL[q]||q};
const SP={1:2.4,2:1.68,3:1.2},RBS={1:3,2:2.16,3:1.6},HF={1:2/2.4,2:2/2.1,3:2/1.8},PWS={1:1.2,2:1.5,3:1.8},ANS={1:4.8,2:3.6,3:1.2};
const REC=Object.fromEntries(S.R.map(r=>[r[0],{price:r[1],ins:r[2],pts:r[4]}]));const fac=r=>Object.keys(S.FACS).find(f=>S.FACS[f].includes(r));const recLv=r=>S.RECLV[fac(r)][String(S.WORK[r][0])]||3;
function rng(s){return()=>(s=(s*1103515245+12345)%2147483648)/2147483648}
// 毎分の生産(品物→個/分)と、1回分ずつの発生源
function sources(o){const out=[];let seed=0;const A=o.areas;for(const [nm,xs] of A)for(const x of xs){const tags=[(x.tag||[])[0],(x.tag2||[])[0]];const t=(x.sub||'').match(/時間は([\d.]+)倍/),m=t?+t[1]:1;
  if(/^(森|畑)/.test(nm)){if(tags.includes('rb'))throw new Error('畑森の虹');const f=F[x.p];if(!f)throw new Error('不明'+x.p);for(let i=0;i<x.n;i++)out.push({per:f[1]*60*m,k:IT(x.p),q:f[0]});seed+=x.n*f[2]*1440/f[1]/m;continue}
  if(/ヒーター|クーラー|ランプ|ポール/.test(x.fac))continue;const p=P[x.fac+'|'+x.p];if(!p)throw new Error('不明'+x.fac+x.p);
  const sp=tags.includes('pw')?1.2:tags.includes('rb')?RBS[p[1]]:SP[p[1]],rate=p[0]*sp/m;const q=({岩石:6,粘土:10,貝殻:6,銅鉱石:5,石英鉱石:4}[IT(x.p)])||(rate<.12?2:rate<.3?5:8);
  for(let i=0;i<x.n;i++)out.push({per:q/rate*60,k:IT(x.p),q});if(x.hum){const h=p[0]*SP[p[1]]*HF[p[1]]*x.hum*60;out.push({per:86400/Math.max(1,Math.round(h/q)),k:IT(x.p),q:h/Math.max(1,Math.round(h/q))})}}
 return{out,seed}}
function sim(lv,o,opt={}){let {subn=1,days=14,warm=7,hour=8,fh=20,stock=1,order='fast',duty=.9,sw=false,must=[],sd=777,careful=false}=opt;const T=days*86400,r=rng(sd);const st={},add=(k,v)=>{st[k]=(st[k]||0)+v};
 const {out,seed}=sources(o);for(const s of out)s.t=s.per*(.02+r());
 const M=[];const dup=o.proc.filter(g=>!g.lvup).flatMap(g=>{if(sw)return[g];const mn=g.items.filter(i=>!i.sub);if(mn.length<2)return[g];const sb=g.items.filter(i=>i.sub);return mn.map((m,k)=>({...g,items:[m].concat(k==0?sb:[])}))});
 for(const g of dup){const its=g.items.map(it=>({r:it.r,d:it.d,sec:S.WORK[it.r][1]/(g.pw?PWS[recLv(it.r)]:ANS[recLv(it.r)]*duty),ins:Object.entries(REC[it.r].ins).map(([k,v])=>[IT(k),v]),sub:sw||!!it.sub,own:it.own,made:0,w:0}));M.push({g,main:its.filter(i=>!i.sub),subs:its.filter(i=>i.sub),busy:null,queue:[],run:0,min:Math.min(...its.map(i=>i.sec)),z:r()})}
 if(stock)for(const m of M)for(const i of m.main.concat(m.subs))for(const [k,v] of i.ins)add(k,v*i.d*stock);
 const ord=M.slice().sort(order=='fast'?(a,b)=>a.min-b.min:order=='slow'?(a,b)=>b.min-a.min:order=='cheap'?(a,b)=>o2(a)-o2(b):(a,b)=>a.z-b.z);function o2(m){const i=(m.main[0]||m.subs[0]).r;return REC[i].price-Object.entries(REC[i].ins).reduce((a,[k,v])=>a+v*(REC[k]?REC[k].price:S.PRICE[IT(k)]||0),0)}
 const evs=[];for(let d=0;d<days;d++){for(let n=0;n<subn;n++)evs.push({t:d*86400+hour*3600+n*43200/subn*(subn>2?2:1),k:'sub',n});evs.push({t:d*86400+fh*3600,k:'food'})}evs.sort((a,b)=>a.t-b.t);
 const eat=[...(o.food||'').matchAll(/(?:食料は|と)([^と\d]+?)1日約([\d,]+)/g)].map(m=>[IT(m[1]),+m[2].replace(/,/g,'')]);const fs_={},ms_={};let ei=0,done=false,snap={},t=0;
 while(true){let nt=ei<evs.length?evs[ei].t:Infinity;for(const s of out)if(s.t<nt)nt=s.t;for(const m of M)if(m.busy&&m.end<nt)nt=m.end;if(nt>=T)break;t=nt;
  if(!done&&t>=warm*86400){done=true;snap={...st};for(const m of M){m.r0=m.run;for(const i of m.main.concat(m.subs))i.w=i.made}for(const k in fs_)fs_[k]=0;for(const k in ms_)ms_[k]=0}
  for(const s of out)while(s.t<=t){add(s.k,s.q);s.t+=s.per}for(const m of M)if(m.busy&&m.end<=t){add(IT(m.busy.r),1);m.busy.made++;m.busy=null}
  while(ei<evs.length&&evs[ei].t<=t){const e=evs[ei++];if(e.k=='food'){for(const [k,n] of eat){const h=Math.min(Math.max(0,st[k]||0),n);add(k,-h);fs_[k]=(fs_[k]||0)+n-h}
     for(const m of must){const h=Math.min(Math.max(0,st[IT(m.item)]||0),40);add(IT(m.item),-h);ms_[m.item]=(ms_[m.item]||0)+40-h;for(const [k,q] of m.owned||[])add(IT(k),Math.min(q*40,1e9))}continue}
   const rs={};for(const m of M)for(const i of m.subs){if(i.own){const all=M.flatMap(q=>q.subs).filter(q=>q.r==i.r&&q.own),sh=opt.dupOwn?1:i.d/all.reduce((a,q)=>a+q.d,0);const n=Math.floor(sh*Math.min(...i.ins.map(([k,v])=>Math.floor((st[k]||0)/v+1e-9)))+1e-9);m.queue=m.queue.filter(x=>x[0]!==i);if(n>0)m.queue.push([i,n]);continue}if(careful){i.owe=Math.min((i.owe||0)+i.d/subn,2*i.d);const n=Math.min(Math.round(i.owe),...i.ins.map(([k,v])=>Math.floor(((st[k]||0)-(rs[k]||0))/v+1e-9)));m.queue=m.queue.filter(x=>x[0]!==i);if(n>0){for(const [k,v] of i.ins)rs[k]=(rs[k]||0)+n*v;m.queue.push([i,n]);i.owe-=n}continue}const n=Math.floor(i.d/subn)+(e.n<i.d%subn?1:0);const q=m.queue.find(x=>x[0]===i);if(q)q[1]=Math.min(q[1]+n,2*i.d);else if(n>0)m.queue.push([i,n])}}
  if(order=='mix')for(let a=ord.length-1;a>0;a--){const b=Math.floor(r()*(a+1));[ord[a],ord[b]]=[ord[b],ord[a]]}
  for(const m of ord){if(m.busy)continue;let i=null;if(m.queue.length){i=(sw?m.queue.find(x=>x[0].ins.every(([k,v])=>(st[k]||0)>=v))||m.queue[0]:m.queue[0]);if(sw&&i!==m.queue[0]){m.queue=[i].concat(m.queue.filter(x=>x!==i))}i=i[0]}else i=m.main[0];if(!i)continue;if(i.ins.some(([k,v])=>(st[k]||0)<v-1e-9))continue;for(const [k,v] of i.ins)st[k]-=v;m.busy=i;m.end=t+i.sec;m.run+=i.sec;if(m.queue.length&&--m.queue[0][1]<=0)m.queue.shift()}}
 const dd=days-warm,made={},plan={};for(const m of M)for(const i of m.main.concat(m.subs)){made[i.r]=(made[i.r]||0)+(i.made-i.w)/dd;plan[i.r]=(plan[i.r]||0)+i.d}
 let coin=-seed;const gain={};for(const k in st)gain[k]=(st[k]-(snap[k]||0))/dd;const pr=k=>REC[k]?REC[k].price:S.PRICE[k];for(const k in gain)coin+=gain[k]*(pr(k)||0);
 
 // 表の個数どおりに作ったときのコイン(端数の差を分けるため)
 const day={},ad=(k,v)=>day[k]=(day[k]||0)+v;for(const s of out)ad(s.k,s.q*86400/s.per);for(const x in plan){ad(IT(x),plan[x]);for(const k in REC[x].ins)ad(IT(k),-REC[x].ins[k]*plan[x])}for(const [k,n] of eat)ad(k,-n);for(const m of must){ad(IT(m.item),-40);for(const [k,q] of m.owned||[])ad(IT(k),q*40)}let sc=-seed;for(const k in day)sc+=day[k]*(pr(k)||0);
 const f0={},mm={};for(const k in fs_)f0[k]=fs_[k]/dd;for(const k in ms_)mm[k]=ms_[k]/dd;const over={};for(const m of M)over[m.g.f+':'+m.g.items.map(i=>i.r).join('+')]=m.run/T;
 return{coin:coin/1440,stat:sc/1440,made,plan,gain,short:f0,mshort:mm,eat,day,util:M.map(m=>[m.g.f,m.g.items.map(i=>i.r+(i.sub?(i.own?'(使切)':'(サブ)'):'')).join('+'),+((m.run-m.r0)/dd/86400).toFixed(2)])}}
  // 表のコインに対する実際のコインと、食料の足りない割合(24日回して、後ろの12日で見る)
  return (lv, o, must) => { try { let v = 0, f = 0; for (const sd of [1, 2, 3]) { const z = sim(lv, o, { order: 'mix', sd, days: 24, warm: 12, must: must || [] }); v += z.coin / 3; for (const k in z.short) { const n = (z.eat.find(e => e[0] === k) || [0, 1])[1]; f = Math.max(f, z.short[k] / n); } } return { coin: v, food: f, v: v * (1 - 0.2 * f) }; } catch (e) { return null; } };
}
const API = { make };
if (typeof module !== 'undefined') module.exports = API; else G.AniimoSim = API;
})(typeof self !== 'undefined' ? self : this);
