
(function(){ try{ const box=document.getElementById("warnbox"); if(!box) return; const ids=[...box.querySelectorAll("[data-warn]")].map(x=>x.dataset.warn);
  let seen=[]; try{ seen=JSON.parse(localStorage.getItem("aniimo-warnseen")||"[]")||[]; }catch(e){}
  if(ids.every(i=>seen.includes(i))) box.open=false;   // 11/29 ユーザー: 一度見た注意は次から1行にたたむ
  try{ localStorage.setItem("aniimo-warnseen",JSON.stringify([...new Set(seen.concat(ids))])); }catch(e){} }catch(e){} })();
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-goto]"); if(!b) return; const t=document.getElementById(b.dataset.goto); if(!t) return;
  if(t.tagName==="DETAILS") t.open=true; t.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}); });
