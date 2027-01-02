// 11/22 早見表「自分の条件で計算」の裏の計算(Web Worker)。highs.js・calc.js・gen.js・post.js と tpl/ を同じフォルダから読む
importScripts('highs.js?v=fc0102d', 'simchk.js?v=fc0102d', 'calc.js?v=fc0102d', 'gen.js?v=fc0102d', 'post.js?v=fc0102d', 'envlay.js?v=fc0102d', 'envneat.js?v=fc0102d');
let H = null, S = null, GEN = null, POST = null, SIM = null; const TPL = {};
async function ready() {
  if (!H) { const bin = await (await fetch('highs.wasm?v=fc0102d')).arrayBuffer();
    H = await new Promise((ok, ng) => { Module({ instantiateWasm: (info, receive) => { WebAssembly.instantiate(bin, info).then(r => receive(r.instance), ng); return {}; } }).then(ok, ng); }); }
  if (!S) { S = await (await fetch('tpl/static.json?v=fc0102d')).json(); GEN = AniimoGen.make(S); POST = AniimoPost.make(S); SIM = AniimoSim.make(S); }
}
async function tpl(lv) { if (!TPL[lv]) TPL[lv] = await (await fetch(`tpl/lv${lv}.json?v=fc0102d`)).json(); return TPL[lv]; }
// 12/25 Lv.12〜14 で推奨Lvの低い鉱石を電力モードにした枠は、アニモより遅い → 鉱砂から引く分
function oreCut(r) { const W = { '電遅:鉱山': 0.512, '電遅:鉱:粘土': 0.256, '電遅:鉱:岩石': 0.24 }; let c = 0; (r.names || []).forEach((n, k) => { if (W[n]) c += W[n] * r.x[k]; }); return c; }
function pwSlow(r) { const o = {}; (r.names || []).forEach((n, k) => { const p = { '電遅:鉱山': '貝殻', '電遅:鉱:粘土': '粘土', '電遅:鉱:岩石': '岩石' }[n]; if (p) o[p] = Math.round(r.x[k]); }); return o; }
function toPage(T, r, lv, cond) {
  const xs = []; T.vars.forEach((v, k) => { if (Math.abs(r.x[k]) > 1e-6) xs.push([v[0], r.x[k]]); });
  const rawM = (cond.must || []).map(m => m.item).filter(i => !(i in S.INS)), mset = new Set((cond.must || []).map(m => m.item));
  if (rawM.length) for (const q of xs) { const m = q[0].match(/^(?:作|サブ):(.+)$/); if (!m || mset.has(m[1]) || !rawM.some(i => (S.INS[m[1]] || {})[i])) continue; const d = Math.floor(q[1] * 1440 + 1e-4); if (d >= 1) q[1] = (d + 1e-5) / 1440; }
  const sw = cond.sw ? Object.fromEntries(xs.filter(([k]) => k.startsWith('z:')).map(([k, v]) => [k.slice(2), v])) : null;
  const mx = {}; if (cond.fl) for (const [f, ls] of Object.entries(cond.fl)) mx[f] = Math.max(0, ...ls);   // 11/25 施設Lvの条件
  const ms = cond.ms ? { sub: {}, sec: {}, z: {} } : null;   // サブの量(1日の個数)と、アニモの台の1個あたりの秒(全速)
  if (ms) for (const [r, c0] of Object.entries(T._c0 || {})) ms.sec[r] = 0.9 * 60 / c0;
  if (ms && r.names) r.names.forEach((nm, k) => { if (nm.startsWith('z:') && r.x[k] > 1.5) ms.z[nm.slice(2)] = Math.round(r.x[k]); if (nm.startsWith('サブ:') && r.x[k] * 1440 >= 0.5) ms.sub[nm.slice(3)] = r.x[k] * 1440; });
  const human = []; if (cond.human > 0 && r.names) r.names.forEach((nm, k) => { if (nm.startsWith('人:') && r.x[k] * 24 >= 0.05) human.push([nm.slice(2), Math.round(r.x[k] * 24 * 10) / 10]); });   // 11/26 プレイヤーの放置作業(レシピ, 1日の時間)
  const page = POST.page(GEN.config(xs, { coin: r.coin, occ: r.occ }, lv, Object.assign(cond.fl ? { mx, fl: cond.fl, poleW: cond.pole_w } : {}, { hum: human.map(h => h[0]), oreCut: oreCut(r), pwSlow: pwSlow(r) })), lv, { fl: cond.fl, poles: cond.poles, ms, poleW: cond.pole_w, poleLv: cond.poleLv, poleL4: cond.poleL4, noPwF: cond.noPwF, sw, swMax: cond.swMax, must: (cond.must || []).map(m => m.item) });
  page.human = human;
  if (r.lbCut) page.lbCut = r.lbCut;   // 11/27 必ず含める品物のために木材・鉱砂の下限を下げた割合(%)
  // 11/27 ユーザー: 放置作業をどこでするか分かるように、表の井戸・鉱山の行に印(電力モードの台では人は作業できない)
  for (const [v, h] of human) { const [a, b] = v.split(':'); const fac = (a === '井') ? '井戸' : '鉱山';
    const p = v === '鉱山' ? '貝殻' : a === '井' ? (b.startsWith('高速') ? '高速レシピ・' + b.slice(2) : b.replace(/^通常/, '')) : ({ '銅': '銅鉱石', '石英': '石英鉱石', '銀': '銀鉱石' }[b] || b);
    const occ = (page.areas || []).find(x => x[0] === 'アニモを占有する施設'); if (!occ) continue;
    const base = x => String(x).replace(/^高速レシピ・/, '');   // 11/27 同じ水でも表示が「高速レシピ・」付きのことがある(Lv.5 の井戸水など)
    let rows = occ[1].filter(r => r.fac === fac && r.p === p); if (!rows.length) rows = occ[1].filter(r => r.fac === fac && base(r.p) === base(p));
    const r = rows.find(r => !(r.tag && r.tag[0] === 'pw')) || rows[0];
    if (r) { r.hum = h; r.humv = v; const e = human.find(x => x[0] === v); if (e) e[2] = r.p; } }
  return page;
}
// 11/24 ユーザー: 組めないときは原因を出す。必ず含める品物の材料のうち、取り合いの余りを外すと組めるものを探す(切り替えなしのとき)
function why(T, cond, PH) {
  if (cond.sw || !Array.isArray(cond.must) || !cond.must.length) return [];
  const tree = (it, acc) => { for (const k of Object.keys(S.INS[it] || {})) if (!acc.has(k)) { acc.add(k); tree(k, acc); } return acc; };
  const use = {}; for (const m of cond.must) for (const k of tree(m.item, new Set([m.item]))) (use[k] = use[k] || []).push(m.item);
  const has = new Set(T.vars.filter(v => v[0].startsWith('予:')).map(v => v[0].split(':')[1]));
  const out = [];
  for (const k of Object.keys(use)) { if (!has.has(k) && !T.vars.some(v => v[0].startsWith('止:' + k + ':'))) continue;
    const c = Object.assign({}, cond, { resOff: (cond.resOff || []).concat([k]) });
    if (AniimoCalc.calc(T, c, H, { quick: true, onPhase: PH })) { out.push([k, use[k].filter(x => x !== k), 'res']); continue; }   // 余りを残せないだけ(持っている材料にチェックで解決)
    if (AniimoCalc.calc(T, Object.assign({}, c, { stopOff: [k] }), H, { quick: true, onPhase: PH })) out.push([k, use[k].filter(x => x !== k), 'stop']); }   // 切り替えなしだと台が材料切れで止まる
  // 11/27 切り替えないと組めない(1台で2つ以上のレシピが要る)ときは、それを伝える
  if (!out.length && !cond.sw && AniimoCalc.calc(T, Object.assign({}, cond, { sw: true, ms: false, msGroups: undefined, swGroups: undefined }), H, { quick: true, onPhase: PH })) out.push(['', [], 'sw']);
  return out;
}
// 12/2 切り替えの上限・メイン＋サブのグループ(計算の前に cond に足す)
function prepGroups(T, cond, lv) {
  if (cond.sw && cond.swMax) {   // 11/24 ユーザー: 1台で切り替えるレシピの数の上限
    AniimoCalc.prep(T); cond.swGroups = [];
    for (const [f, rs0] of Object.entries(S.FACS)) { const cnt = cond.fl && cond.fl[f] ? cond.fl[f].filter(l => l > 0).length : ((S.FACCOUNT[String(lv)] || {})[f] || 1); if (!cnt) continue; const rs = rs0.filter(r => T.ix['z:' + r] !== undefined); if (rs.length > 1) cond.swGroups.push([rs, cond.swMax * cnt, cnt]); }
  }
  if (cond.ms) {   // 11/25 ユーザー: メイン＋サブ(切り替えなし + 空き時間のサブ1台1つまで)
    AniimoCalc.prep(T); cond.msGroups = [];
    for (const [f, rs0] of Object.entries(S.FACS)) { const cnt = cond.fl && cond.fl[f] ? cond.fl[f].filter(l => l > 0).length : ((S.FACCOUNT[String(lv)] || {})[f] || 1); if (!cnt) continue; const rs = rs0.filter(r => T.ix['z:' + r] !== undefined); if (rs.length) cond.msGroups.push([rs, cnt]); }
  }
}
// 12/2 ユーザー: 施設を買う・上げる順番を調べる。条件ごとに1回だけ解いて(quick)、1分あたりのコイン・木材・鉱砂を返す
async function rates(e) {
  const { id, lv, conds } = e.data;
  try {
    await ready(); const T = await tpl(lv);
    for (let k = 0; k < conds.length; k++) {
      const cond = conds[k]; prepGroups(T, cond, lv);
      const r = AniimoCalc.calc(T, cond, H, { quick: true }); let out = null;
      if (r) { const xs = []; T.vars.forEach((v, i) => { if (Math.abs(r.x[i]) > 1e-6) xs.push([v[0], r.x[i]]); });
        const mx = {}; if (cond.fl) for (const [f, ls] of Object.entries(cond.fl)) mx[f] = Math.max(0, ...ls);
        const g = GEN.config(xs, { coin: r.coin, occ: r.occ }, lv, Object.assign(cond.fl ? { mx, fl: cond.fl, poleW: cond.pole_w } : {}, { hum: [], oreCut: oreCut(r), pwSlow: pwSlow(r) }));
        out = { c: r.coin, w: g.wood, o: g.ore, tl: !!r.tl }; }
      postMessage({ type: 'rate', id, k, r: out });
    }
  } catch (err) { postMessage({ type: 'rate', id, err: String(err && err.message || err) }); }
}
// 12/29 食料に回す品物のうち、余力のあるレシピに先に使われてしまう量(1日の個数)
const FALI = { 'スノーパインの葉': '椒', 'ちびショウガ': '大根' }, FN = x => FALI[x] || x;
function foodLost(o) {
  const f = FN(o.foodN || ''), need = +String(o.foodC || 0).replace(/,/g, ''); if (!f || !need) return 0;
  const REC = {}; for (const r of S.R) REC[r[0]] = r[2]; const bal = {}, add = (k, v) => { k = FN(k); bal[k] = (bal[k] || 0) + v; };
  const M = []; for (const g of o.proc) if (!g.lvup) for (const i of g.items) if (REC[i.r]) { add(i.r, i.d); for (const k in REC[i.r]) if (REC[k]) add(k, -REC[i.r][k] * i.d); M.push([g, i]); }
  if (REC[f]) add(f, -need); for (const k in o.rawd || {}) if (!REC[k]) bal[FN(k)] = o.rawd[k];
  let ex = 0; for (const [g, i] of M) { if (i.sub) continue; const v = Object.keys(REC[i.r]).find(k => FN(k) === f); if (!v) continue;
    const w = S.WORK[i.r], rc = (S.RECLV[g.f] || {})[String(w[0])] || 3, sec = w[1] / (g.pw ? { 1: 1.2, 2: 1.5, 3: 1.8 }[rc] : { 3: 1, 2: 3, 1: 4 }[rc] * 1.2 * 0.9);
    let more = Math.max(0, 86400 / g.items.filter(x => !x.sub).length / sec - i.d); for (const k in REC[i.r]) if (FN(k) !== f) more = Math.min(more, Math.max(0, bal[FN(k)] || 0) / REC[i.r][k]); ex += more * REC[i.r][v]; }
  return Math.max(0, Math.min(need, ex - Math.max(0, bal[f] || 0))) / need; }
onmessage = async (e) => {
  if (e.data && e.data.type === 'rate') return rates(e);
  if (e.data && e.data.type === 'envlay') {   // 11/29 ヒーター・クーラーの置き方の例
    try { if (!H) { const bin = await (await fetch('highs.wasm?v=fc0102d')).arrayBuffer(); H = await new Promise((ok, ng) => { Module({ instantiateWasm: (info, receive) => { WebAssembly.instantiate(bin, info).then(r => receive(r.instance), ng); return {}; } }).then(ok, ng); }); }
      // 12/3 決まった形で組み立てる(設備を一列・格子に、物は設備のまわりの格子に)。入らなければ今までの探し方
      const o = e.data.opt || {}; let r = ENVNEAT.solveNeat(H, e.data.devs, e.data.groups, { maxMs: o.maxMs || 20000, alt: o.alt || 0 });
      if (!r) r = ENVLAY.compose(H, e.data.devs, e.data.groups, { maxMs: 20000 });   // 12/23 重なる2台の位置を全部試す
      if (!r) r = ENVLAY.solveMIP(H, e.data.devs, e.data.groups, o);
      self.postMessage({ type: 'envlay', id: e.data.id, r }); }
    catch (err) { self.postMessage({ type: 'envlay', id: e.data.id, r: null, err: String(err && err.message || err) }); }
    return; }
  const { id, lv, cond } = e.data; const FB = e.data.fb, COND0 = FB || cond.sw ? null : JSON.stringify(cond), postMessage = m => self.postMessage(FB && (m.type === 'none' || m.type === 'error') ? FB : m);
  try {
    await ready(); const T = await tpl(lv); const t0 = Date.now();
    const PH = k => postMessage({ id, type: 'phase', k });   // 12/1 ユーザー: 今何の計算をしているか
    prepGroups(T, cond, lv);   // 12/2 下の「買う順番」でも使うので関数に
    let full = AniimoCalc.calc(T, cond, H, { onStep: (n, r, p) => postMessage({ id, type: 'step', n, p }), onPhase: PH }); let anyTL = !!(full && full.tl);   // 11/22 ユーザー: 仮の結果は出さない
    if (!full && AniimoCalc.tl()) { postMessage({ id, type: 'none', why: [], tl: true }); return; }   // 12/29 時間の上限までに1つも見つからなかった
    if (!full) {   // 11/27 占有アニモの上限で組めないときは、この条件で組める一番少ない数を探して伝える
      let occMin; if (cond.occMax !== undefined && cond.occMax !== null) { const c0 = Object.assign({}, cond); delete c0.occMax; const r0 = AniimoCalc.calc(T, c0, H, { quick: true, onPhase: PH });
        if (r0) { let lo = cond.occMax + 1, hi = Math.round(r0.occ); while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (AniimoCalc.calc(T, Object.assign({}, cond, { occMax: mid }), H, { quick: true, onPhase: PH })) hi = mid; else lo = mid + 1; } occMin = hi; } }
      postMessage({ id, type: 'none', why: occMin ? [] : why(T, cond, PH), occMin }); return; }
    // 11/29 ユーザー: ヒーターとクーラーを重ねる配置は、範囲の重なりのルール(ほかの設備の範囲にかけない)で実際に並べられるか確かめる。
    //   並べられなければ、その組み合わせ(とそれより多く置くもの)を除いて解き直す
    let envBad = false;
    for (let it = 0; it < 12 && cond.envChk !== false; it++) {
      const sp = ENVLAY.specFromX(full.names || T.vars.map(v => v[0]), full.x); if (!sp) { envBad = false; break; }
      postMessage({ id, type: 'envchk', it });
      const ck = ENVLAY.check(H, sp.devs, sp.groups, { maxMs: 120000 }); if (ck.ok) { envBad = false; break; }
      envBad = true;
      const tab = !cond.envTab && ENVLAY.tabHit(sp); cond.envTab = true;   // 12/23 表で除けるときは、除く範囲を広げる計算(1分前後)を省く
      if (!tab) cond.envCuts = (cond.envCuts || []).concat([ENVLAY.shrink(H, sp, { how: ck.how })]);
      const f2 = AniimoCalc.calc(T, cond, H, { onStep: (n, r, p) => postMessage({ id, type: 'step', n, p }), onPhase: PH });
      if (!f2) { postMessage({ id, type: 'none', why: [], env: true }); return; }
      full = f2; anyTL = anyTL || !!f2.tl;
    }
    if (envBad) { postMessage({ id, type: 'none', why: [], env: true }); return; }
    let o = toPage(T, full, lv, cond);
    // 11/27 1台のレシピ数の上限: 「使うレシピの数 ≦ 台数×上限」だけでは、1台まるごと使うレシピがあると1台に収まらないことがある → その施設の上限を1つずつ下げて解き直す
    const lvBad = () => [...new Set(o.proc.map(g => g.f))].filter(f => { const a = ((cond.fl || {})[f] || []).slice().sort((x, y) => y - x); if (!a.length) return false; return o.proc.filter(g => g.f === f && !g.lvup).map(g => Math.max(...g.items.map(i => +(S.WORK[i.r] || [1])[0] || 1))).sort((x, y) => y - x).some((x, k) => x > (a[k] || 0)); });   // 12/29 低いLvの台に作れないレシピが入る施設
    for (let it = 0; cond.sw && cond.swMax && it < 8; it++) {
      const bad = new Set(o.proc.filter(g => !g.lvup && g.items.length > cond.swMax).map(g => g.f).concat(lvBad())); if (!bad.size) break;
      let ch = false; for (const gr of cond.swGroups) { const f = Object.keys(S.FACS).find(k => S.FACS[k].includes(gr[0][0])); if (bad.has(f) && gr[1] > gr[2]) { gr[1] -= 1; ch = true; } }
      if (!ch) break; const f2 = AniimoCalc.calc(T, cond, H, { onPhase: PH }); if (!f2) break; full = f2; anyTL = anyTL || !!f2.tl; o = toPage(T, full, lv, cond);
    }
    // 11/27 メイン＋サブ: サブの置き場がなくなって台数より多くなったサブ、11/28 「使い切りOKのサブだけ」で材料を取り合うサブ を外して解き直す
    // 12/25 前は別々の繰り返しで、後のほうで解き直したときに台数を見直していなかった → 1つにまとめる
    const subOver = () => { const extra = [];
      for (const f of new Set(o.proc.map(g => g.f))) { const us = o.proc.filter(g => g.f === f && !g.lvup);
        const cnt = cond.fl && cond.fl[f] ? cond.fl[f].filter(l => l > 0).length : ((S.FACCOUNT[String(lv)] || {})[f] || 1);
        if (us.length > cnt) for (const g of us) if (g.items.every(i => i.sub)) for (const i of g.items) extra.push('サブ:' + i.r); }
      for (const f of lvBad()) { const lo = Math.min(...cond.fl[f].filter(l => l > 0)), rq = r => +(S.WORK[r] || [1])[0] || 1, us = o.proc.filter(g => g.f === f && !g.lvup).flatMap(g => g.items).filter(i => (i.sub || i.own) && rq(i.r) > lo).sort((x, y) => rq(y.r) - rq(x.r)); if (us[0]) extra.push('サブ:' + us[0].r); }   // 12/29
      return [...new Set(extra)]; };
    for (let it = 0; cond.ms && !cond.sw && it < 14; it++) {
      let bad = subOver();
      if (!bad.length && cond.msOwn) for (const g of o.proc) if (!g.lvup) for (const i of g.items) if (i.sub && !i.own) bad.push('サブ:' + i.r);
      if (!bad.length) break; if (cond.msOwn) postMessage({ id, type: 'envchk', it, k: 'own' });
      cond.noVarPrefix = (cond.noVarPrefix || []).concat(bad);
      const f2 = AniimoCalc.calc(T, cond, H, { onPhase: PH }); if (!f2) break; full = f2; anyTL = anyTL || !!f2.tl; o = toPage(T, full, lv, cond);
    }
    if (cond.ms && cond.msOwn) for (const g of o.proc) g.items = g.items.filter(i => !(i.sub && !i.own));   // 念のため(外しきれなかったサブは出さない)
    if (cond.foodSafe && foodLost(o) > 0.22) {   // 食料に回す品物を使う台が電力モードで速くなり、余力ができていることがある → アニモの台に
      const fn = FN(o.foodN), fs = [...new Set(o.proc.filter(g => g.pw && !g.lvup && g.items.some(i => Object.keys(S.INS[i.r] || {}).some(k => FN(k) === fn))).map(g => g.f))];
      if (fs.length) { cond.noPwF = fs; const o2 = toPage(T, full, lv, cond); if (foodLost(o2) < foodLost(o)) o = o2; } }
    const FIN = { id, type: 'final', o, solves: full.solves, ms: Date.now() - t0 + (FB ? FB.ms : 0), tl: anyTL };
    if (COND0 && foodLost(o) > 0.22) return onmessage({ data: { id, lv, cond: Object.assign(JSON.parse(COND0), { foodSafe: true }), fb: FIN, c0: COND0 } });   // 解き直しても組めないときは、いまの答えを出す
    const SS = e.data.ss, bad = (x, v) => v && (v.coin < x.o.coin * 0.98 || v.food > 0.3), again = (x, v, c1, st) => onmessage({ data: { id, lv, cond: Object.assign(JSON.parse(c1), { subSafe: st, subPen: x.o.coin * 0.002 }), fb: x, ss: { v, c1, st } } });
    if (SS) { const v = SIM(lv, o, cond.must), up = v && (v.v > SS.v.v || (v.v > SS.v.v * 0.99 && !bad(FIN, v) && bad(FB, SS.v))), x = Object.assign({}, up ? FIN : FB, { ms: FIN.ms }), w = up ? v : SS.v, nx = { 0.5: 1, 1: 2 }[SS.st]; if (nx && bad(x, w) && (cond.noLimit || x.ms < 300000)) return again(x, w, SS.c1, nx); postMessage(x); return; }   // 取り合いを少し嫌う(0.5)→ しない(1)→ 材料待ちもしない(2)の順に、試算が表どおりになるまで
    const ANS = FB && foodLost(o) > 0.22 && FB.o.coin > o.coin ? FB : FIN;
    if (cond.ms && !cond.sw && !cond.msOwn) { const v = SIM(lv, ANS.o, cond.must); if (bad(ANS, v)) return again(ANS, v, JSON.stringify(Object.assign(JSON.parse(e.data.c0 || COND0), ANS === FIN && cond.foodSafe ? { foodSafe: true } : {})), 0.5); }
    postMessage(ANS);   // 12/1 tl: 時間の上限で打ち切った
  } catch (err) { postMessage({ id, type: 'error', err: String(err && err.message || err) }); }
};
