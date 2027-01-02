
document.getElementById("view").addEventListener("click",e=>{ const t=e.target; if(!t.closest) return; const a=t.closest("#cx-hum2add"), d=t.closest("[data-hum2del]"); if(!a&&!d) return;
  const c=cxCond(); c.hum2=(c.hum2||[]).slice(); if(a&&c.hum2.length<4) c.hum2.push(8); if(d) c.hum2.splice(+d.dataset.hum2del,1); if(!c.hum2.length) delete c.hum2;
  CX.shareMsg=""; CX.shareUrl=""; render(); });

(function(){
const LANGS=[["ja","日本語"],["en","English"],["es","Español"],["ko","한국어"],["zh-CN","简体中文"],["zh-TW","繁體中文"]];
const TR=new Set();   // 11/23 訳したあとの文(中国語は漢字なので、訳した文をもう一度訳そうとしない)
const DICT=window.AI18N=window.AI18N||{};   // 訳は lang/<言語>.js(見ている言語の分だけ読む)
const HAS=new Set(["en", "es", "ko", "zh-CN", "zh-TW"]), SRC=(document.currentScript&&document.currentScript.src)||"", DSRC=l=>SRC.replace(/s4\.js/,"lang/"+l.toLowerCase()+".js");
const STORE="aniimo-lang";
const JP=/[、-〿぀-ヿ㐀-鿿！-～]/;
const NUM=/\d+(?:[,.]\d+)*/g;
const PHR=new Set(["B","STRONG","EM","I","A","BR","CODE","U","S","SUP","SUB","MARK","WBR"]);
const SKIP=new Set(["SCRIPT","STYLE","SVG","svg","TEXTAREA"]);
const ATTRS=["aria-label","title","placeholder","alt"];
let LANG="ja";
try{const l=localStorage.getItem(STORE); if(l) LANG=l;}catch(e){}
const NAV=()=>{const n=(navigator.language||"").toLowerCase(); return n.startsWith("ja")?"ja":n.startsWith("es")?"es":n.startsWith("ko")?"ko":/^zh-(tw|hk|mo|hant)/.test(n)?"zh-TW":n.startsWith("zh")?"zh-CN":"en";};
if(LANG==="ja"){try{if(!localStorage.getItem(STORE)) LANG=NAV();}catch(e){LANG=NAV();}}
if(window.APAGE) LANG=window.APAGE;   // 12/25 言語別の入口ページ(/en/ など)
try{const q=new URLSearchParams(location.search).get("lang"); if(q){const m={"ja":"ja","en":"en","es":"es","ko":"ko","zh-cn":"zh-CN","zh-tw":"zh-TW"}[q.toLowerCase()]; if(m) LANG=m;}}catch(e){}   // 11/23 言語ごとのURL(?lang=)
if(!HAS.has(LANG)) LANG="ja";
const miss=new Set(); window.__i18nMiss=miss;
function norm(s){const nums=[];const k=s.replace(/\s+/g," ").trim().replace(NUM,m=>{nums.push(m);return "{"+(nums.length-1)+"}";});return [k,nums];}
function fmtNum(m,mult){
  const dec=(m.match(/\.(\d+)$/)||[0,""])[1].length; let v=parseFloat(m.replace(/,/g,"")); if(!isFinite(v)) return m;
  if(mult){v=v*mult;}
  const big=Math.abs(v)>=10000||(m.includes(",")&&!mult);
  return v.toLocaleString({es:"es-ES",ko:"ko-KR","zh-CN":"zh-CN","zh-TW":"zh-TW"}[LANG]||"en-US",{minimumFractionDigits:mult?0:dec,maximumFractionDigits:mult?0:dec,useGrouping:big});
}
function subst(v,nums){return v.replace(/\{(\d+)(?:\|(\w+))?\}/g,(x,i,mod)=>{const m=nums[+i]; if(m===undefined) return x; if(mod==="raw") return m; if(mod==="man") return fmtNum(m,10000); if(mod==="mil") return (parseFloat(m.replace(/,/g,""))/100).toLocaleString(LANG==="es"?"es-ES":"en-US",{maximumFractionDigits:2}); return fmtNum(m);});}
function LVFX(t){ if(typeof t!=="string") return t; t=t.replace(/Lv(?=\d)/g,"Lv."); if(LANG==="en"||LANG==="es") t=t.replace(/([A-Za-z\u00C0-\u00FF])\((?=[A-Za-z\u00C0-\u00FF])/g,"$1 ("); return t; }   /* 12/1 訳した時点で「Lv.3」・かっこ前の空白にする(あとで直すと一瞬「Lv3」が見える) */
function look(raw){const r=look0(raw); if(r!==null) TR.add(r.replace(/\s+/g," ").trim()); return r;}
const LVN={};
function inTR(v){const x=v.replace(/\s+/g," ").trim(); return TR.has(x)||(x.indexOf("Lv.")>=0&&(TR.has(x.replace(/Lv\.(?=\d)/g,"Lv"))||TR.has(x.replace(/ \(/g,"(").replace(/Lv\.(?=\d)/g,"Lv"))))||(x.indexOf(" (")>=0&&TR.has(x.replace(/ \(/g,"(")));}   /* 11/30 表示の最後に「Lv.」や空白を足した訳文も、訳したものとして扱う */
function look0(raw){const [k,nums]=norm(raw); if(k==="{0}枠"&&nums[0]==="1"){ if(LANG==="en") return "1 slot"; if(LANG==="es") return "1 hueco"; } const d=DICT[LANG]||{}; let v=d[k]; if(v===undefined&&k.indexOf("Lv.{")>=0){ if(!LVN[LANG]){const o={}; for(const kk of Object.keys(d)){const n=kk.split("Lv.{").join("Lv{"); if(!(n in o)) o[n]=d[kk];} LVN[LANG]=o;} v=LVN[LANG][k.split("Lv.{").join("Lv{")];}   /* 11/30 「Lv.3」に直した文も「Lv{0}」の辞書で引く */ if(v===undefined){ if(raw.includes("<br>")){const ps=raw.split("<br>"); const tr=ps.map(p=>{const [k2,n2]=norm(p); const v2=d[k2]; return v2===undefined?(JP.test(k2)?null:p):LVFX(subst(v2,n2));}); if(tr.every(x=>x!==null)) return tr.join("<br>");} if(JP.test(k)) miss.add(k); return null;} return LVFX(subst(v,nums));}   // 10/14 <br> で区切った行は1行ずつでも訳す
function isPhr(el){return PHR.has(el.tagName)||(el.tagName==="SPAN"&&!el.className);}
function deepPhr(el){if(!isPhr(el)) return false; for(const c of el.children){if(!deepPhr(c)) return false;} return true;}
function text(n){if(n.parentNode&&SKIP.has(n.parentNode.tagName)) return; const v=n.nodeValue; if(!JP.test(v)||inTR(v)) return; const t=look(v); if(t===null) return; if(n.__ja===undefined) n.__ja=v; const lead=v.match(/^\s*/)[0], tail=v.match(/\s*$/)[0]; n.nodeValue=lead+t+tail;}
/* 12/4 es: 日本語を含まない「Lv.3」「Lv.2→3」などの短い文字列も「Nv. 3」に(ボタン・表・順番の一覧) */
function esLv(root){ if(LANG!=="es") return; const fx=n=>{ if(n.parentNode&&SKIP.has(n.parentNode.tagName)) return; const v=n.nodeValue; if(/^\s*[~+-]?\d{1,3}(?:,\d{3})+\s*$/.test(v)){ if(n.__ja===undefined) n.__ja=v; n.nodeValue=v.replace(/,/g,"."); return; } if(!/Lv\.?\s?\d/.test(v)) return; if(n.__ja===undefined) n.__ja=v; n.nodeValue=v.replace(/Lv\.?\s?(?=\d)/g,"Nv. "); };
  if(root.nodeType===3){fx(root);return;} if(root.nodeType!==1||SKIP.has(root.tagName)||(root.closest&&root.closest("[data-noi18n]"))) return; const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()) fx(n); }
function walk(el){
  if(el.nodeType===3){text(el);return;}
  if(el.nodeType!==1||SKIP.has(el.tagName)||el.hasAttribute("data-noi18n")) return;
  for(const a of ATTRS){const v=el.getAttribute(a); if(v&&JP.test(v)&&!inTR(v)){const t=look(v); if(t!==null){if(!el.__jaA) el.__jaA={}; if(el.__jaA[a]===undefined) el.__jaA[a]=v; el.setAttribute(a,t);}}}
  if(!JP.test(el.textContent)&&!el.querySelector('[placeholder],[aria-label],[title],[alt]')) return;   // 11/24 文字のない入力欄の placeholder も訳す
  const kids=[...el.childNodes];
  const own=kids.some(n=>n.nodeType===3&&JP.test(n.nodeValue));
  const mixed=own&&kids.some(n=>n.nodeType===1)&&kids.every(n=>n.nodeType!==1||deepPhr(n));
  if(mixed){const h=el.innerHTML; if(el.__trh===h) return; const t=look(h); if(t!==null){if(el.__ja===undefined) el.__ja=h; el.innerHTML=t; el.__trh=el.innerHTML;} return;}
  kids.forEach(walk);
}
function restore(root){
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT); const els=[]; let n=root; while(n){els.push(n); n=tw.nextNode();}
  for(const x of els){ if(x.nodeType===3){if(x.__ja!==undefined){x.nodeValue=x.__ja; delete x.__ja;}} else { if(x.__jaA){for(const a in x.__jaA) x.setAttribute(a,x.__jaA[a]); delete x.__jaA;} } }
  for(const x of els){ if(x.nodeType===1&&x.__ja!==undefined&&x.isConnected){x.innerHTML=x.__ja; delete x.__ja; delete x.__trh;} }
}
let obs=null, busy=false;
function apply(root){ if(LANG==="ja") return; busy=true; try{walk(root); esLv(root);}finally{busy=false;} if(obs) obs.takeRecords(); }
let WANT="";
function setLang(l,first){
  if(!HAS.has(l)) l="ja";
  WANT=l; if(l!=="ja"&&!DICT[l]&&!first){ const x=document.createElement("script"); x.src=DSRC(l); const ng=()=>{ x.remove(); if(WANT!==l) return; const q=document.getElementById("lang-sel"); if(q){ q.value=LANG==="ja"||DICT[LANG]?LANG:"ja"; q.dispatchEvent(new Event("change")); } }; x.onload=()=>{ if(!DICT[l]) return ng(); if(WANT===l) setLang(l); }; x.onerror=ng; document.head.appendChild(x); return; }
  try{ const u=new URL(location.href); if(u.searchParams.has("lang")&&u.searchParams.get("lang")!==l){ u.searchParams.set("lang",l); history.replaceState(null,"",u); } }catch(e){}
  busy=true; restore(document.body); if(document.title.__ja){} busy=false; if(obs) obs.takeRecords();
  LANG=l; TR.clear(); try{localStorage.setItem(STORE,l);}catch(e){}
  document.documentElement.lang=l;
  const sel=document.getElementById("lang-sel"); if(sel) sel.value=l;
  if(typeof render==="function") render();
  apply(document.body);
  if(!window.__jaTitle) window.__jaTitle=document.title;
  document.title=l==="ja"?window.__jaTitle:(look(window.__jaTitle)||window.__jaTitle);
}
window.i18nLang=()=>LANG; window.i18nT=s=>LANG==="ja"?s:(look(s)??s); window.i18nSet=setLang;
window.i18nInit=function(){
  const sel=document.getElementById("lang-sel");
  if(sel){sel.innerHTML=LANGS.filter(x=>x[0]==="ja"||HAS.has(x[0])).map(x=>`<option value="${x[0]}">${x[1]}</option>`).join(""); sel.value=LANG; sel.addEventListener("change",()=>{ setLang(sel.value); try{ if(window.AROOT&&/^https?:/.test(location.protocol)){ const u=new URL(({en:"en/",es:"es/",ko:"ko/","zh-CN":"zh-cn/","zh-TW":"zh-tw/"})[sel.value]||"",window.AROOT); const q=new URLSearchParams(location.search); q.delete("lang"); u.search=q.toString(); u.hash=location.hash; history.replaceState(null,"",u); } }catch(e){} });}
  obs=new MutationObserver(recs=>{ if(busy||LANG==="ja") return; const set=new Set(); for(const r of recs){ if(r.type==="characterData") set.add(r.target); else r.addedNodes.forEach(n=>set.add(n)); } busy=true; try{set.forEach(n=>{if(n.isConnected){ walk(n); esLv(n); }});}finally{busy=false;} obs.takeRecords(); });
  obs.observe(document.body,{childList:true,subtree:true,characterData:true});
  setLang(LANG,LANG==="ja"||!!DICT[LANG]);
};
if(LANG!=="ja") document.write('<script src="'+DSRC(LANG)+'"><\/script>');
})();

document.write("<script>i18nInit();<\/script>");
