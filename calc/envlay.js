// 11/29 ユーザー: ヒーター・クーラーを重ねる配置のとき、全部が収まる配置例を図で出す
//   平らな土地・1マス単位。ヒーター本体2×2・クーラー本体4×4、範囲はどちらも18×18(本体が真ん中)。範囲に1マスでもかかれば効果。
//   植える・置くものは、決められた設備(の組み合わせ)の範囲だけにかかること(12/11〜 重なりは envOk のルール)。
//   ランダムに設備を並べ → 近い所から詰める、を時間いっぱい繰り返して、一番正方形に近くて小さいものを返す。
(function (root) {
  // 12/11 ユーザー: 12/10 のアップデートから、猛暑に暖かい・猛暑を重ねても猛暑のまま(クーラーの凍結も同じ)。暖かい同士は猛暑、涼しい同士は凍結。
  //   ヒーターとクーラーが両方かかるのは1台ずつのときだけ(暖+凍=涼、猛+涼=暖、猛+凍・暖+涼=どの温度帯でもない)。物に要る温度帯と同じになればよい
  const ENVV = { 'H暖かい': [1, 0], 'H猛暑': [2, 0], 'C涼しい': [0, 1], 'C凍結': [0, 2] };
  function envOf(ts) { let h = 0, c = 0, nh = 0, nc = 0; for (const t of ts) { const v = ENVV[t]; if (!v) return NaN; if (v[0]) { h += v[0]; nh++; } else { c += v[1]; nc++; } }
    if (nh && nc) return Math.max(-2, Math.min(2, h - c)); return nh ? Math.min(h, 2) : nc ? -Math.min(c, 2) : 0; }   // 12/14 ユーザー: ヒーターとクーラーが混ざるときも全部の合算(例: 猛暑+暖かい+涼しい=猛暑)。猛暑〜凍結に収める
  function envOk(ts, need) { const a = envOf(ts); return a !== 0 && a === envOf(need); }
  const RANGE = 18;
  function mkRng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  // devs: [{t:'H猛暑', w:2}], groups: [{s, n, need:['H猛暑','C涼しい'], key}]
  function tryOnce(devs, groups, rnd) {
    const k = devs.length, pos = [];
    // 森(8×8)・畑(4×4)が範囲のまわりにすき間なく並ぶよう、設備の位置を8マスの目にそろえる(ヒーターは ax+7、クーラーは ax+6)
    const ax = Math.floor(rnd() * 8), ay = Math.floor(rnd() * 8), align = rnd() < 0.85;
    const snap = (v, a, w) => { if (!align || rnd() < 0.35) return v; const want = ((a + (w === 2 ? 7 : 6)) % 8 + 8) % 8; return v + ((want - v) % 8 + 8) % 8 - (rnd() < 0.5 ? 8 : 0); };
    // 設備の位置: 1台目を原点に、次の台を今までのどれかの上下左右に
    const need2 = []; for (const g of groups) if (g.need.length > 1) need2.push(g.need);
    for (let i = 0; i < k; i++) {
      if (!i) { pos.push([snap(0, ax, devs[0].w), snap(0, ay, devs[0].w)]); continue; }
      let base = Math.floor(rnd() * i);
      // 重ねる組み合わせの相手がいれば、そのそばに置く
      const pair = need2.find(nd => nd.includes(devs[i].t));
      if (pair && rnd() < 0.8) { const other = pair.find(t => t !== devs[i].t); const js = []; for (let j = 0; j < i; j++) if (devs[j].t === other) js.push(j); if (js.length) base = js[Math.floor(rnd() * js.length)]; }
      for (let tries = 0; tries < 40; tries++) {
        const dir = Math.floor(rnd() * 4), d = 3 + Math.floor(rnd() * 32), off = Math.floor(rnd() * 17) - 8;
        const [bx, by] = pos[base];
        const p0 = dir === 0 ? [bx + d, by + off] : dir === 1 ? [bx - d, by + off] : dir === 2 ? [bx + off, by + d] : [bx + off, by - d];
        const p = [snap(p0[0], ax, devs[i].w), snap(p0[1], ay, devs[i].w)];
        const w = devs[i].w; if (pos.every((q, j) => { const v = devs[j].w; return p[0] + w <= q[0] || q[0] + v <= p[0] || p[1] + w <= q[1] || q[1] + v <= p[1]; })) { pos.push(p); break; }
      }
      if (pos.length !== i + 1) return null;
    }
    // 位置は本体の左上
    const D = devs.map((d, i) => { const h = (RANGE - d.w) / 2, x = pos[i][0], y = pos[i][1]; return { t: d.t, w: d.w, x, y, r: [x - h, y - h, x + d.w - 1 + h, y + d.w - 1 + h] }; });
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const d of D) { minX = Math.min(minX, d.r[0]); minY = Math.min(minY, d.r[1]); maxX = Math.max(maxX, d.r[2]); maxY = Math.max(maxY, d.r[3]); }
    const PAD = 12, OX = minX - PAD, OY = minY - PAD, GW = maxX - minX + 1 + 2 * PAD, GH = maxY - minY + 1 + 2 * PAD;
    const occ = new Uint8Array(GW * GH);
    const fill = (x, y, w, h) => { for (let j = 0; j < h; j++) occ.fill(1, (y - OY + j) * GW + (x - OX), (y - OY + j) * GW + (x - OX) + w); };
    const free = (x, y, w, h) => { for (let j = 0; j < h; j++) { const b = (y - OY + j) * GW + (x - OX); for (let i = 0; i < w; i++) if (occ[b + i]) return false; } return true; };
    for (const d of D) fill(d.x, d.y, d.w, d.w);
    const items = [];
    for (const g of groups) {
      const s = g.s, nd = g.need.slice().sort().join('|');
      const cand = [];
      const st = (align && s !== 10) ? s : 1;
      const x0 = OX + ((((align && s !== 10) ? ax % s : 0) - OX) % st + st) % st, y0 = OY + ((((align && s !== 10) ? ay % s : 0) - OY) % st + st) % st;
      const targ = D.filter(d => g.need.includes(d.t));
      for (let y = y0; y + s <= OY + GH; y += st) for (let x = x0; x + s <= OX + GW; x += st) {
        const tt = []; let near = 0;
        for (const d of D) if (!(x + s - 1 < d.r[0] || d.r[2] < x || y + s - 1 < d.r[1] || d.r[3] < y)) tt.push(d.t);
        if (!envOk(tt, g.need)) continue;
        const cx = x + s / 2, cy = y + s / 2; let best = Infinity;
        for (const d of targ) { const dd = Math.abs(cx - d.x - d.w / 2) + Math.abs(cy - d.y - d.w / 2); if (dd < best) best = dd; }
        if (g.need.length > 1) { near = 0; for (const t of g.need) { let b = Infinity; for (const d of targ) if (d.t === t) b = Math.min(b, Math.abs(cx - d.x - d.w / 2) + Math.abs(cy - d.y - d.w / 2)); near += b; } best = near; }
        cand.push([best + rnd() * 0.5, x, y]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      let got = 0;
      for (const [, x, y] of cand) { if (got >= g.n) break; if (free(x, y, s, s)) { fill(x, y, s, s); items.push({ key: g.key, s, x, y }); got++; } }
      if (got < g.n) return null;
    }
    // 広さ: 本体と植える・置くものの外枠
    minX = Infinity; minY = Infinity; maxX = -Infinity; maxY = -Infinity;
    const ext = (x, y, w) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + w - 1); maxY = Math.max(maxY, y + w - 1); };
    for (const d of D) ext(d.x, d.y, d.w); for (const it of items) ext(it.x, it.y, it.s);
    const W = maxX - minX + 1, H = maxY - minY + 1;
    return { devs: D, items, box: [minX, minY, W, H], score: Math.max(W, H) ** 2 + W * H * 0.2 };
  }
  function solve(devs, groups, opt) {
    opt = opt || {}; const ms = opt.ms || 3000, rnd = mkRng(opt.seed || 12345), t0 = Date.now();
    // 重ねるもの→大きいもの→小さいものの順に詰める
    const gs = groups.slice().sort((a, b) => (b.need.length - a.need.length) || (b.s - a.s));
    let best = null, n = 0, ok = 0;
    while (Date.now() - t0 < ms || (!best && Date.now() - t0 < (opt.maxMs || ms * 3))) {
      n++; const r = tryOnce(devs, gs, rnd); if (!r) continue; ok++;
      if (!best || r.score < best.score) best = r;
      if (opt.enough && ok >= opt.enough) break;
    }
    if (best) { best.tries = n; best.ok = ok; best.ms = Date.now() - t0; }
    return best;
  }
  // 11/29 設備の位置を決めたあと、植える・置く場所を整数計画(HiGHS)で。座標は2マス単位
  function genDevs(devs, groups, rnd, align) {
    const k = devs.length, pos = [], need2 = []; for (const g of groups) if (g.need.length > 1) need2.push(g.need);
    for (let i = 0; i < k; i++) {
      if (!i) { pos.push([0, 0]); continue; }
      let base = Math.floor(rnd() * i);
      const pair = need2.find(nd => nd.includes(devs[i].t));
      if (pair && rnd() < 0.8) { const other = pair.find(t => t !== devs[i].t); const js = []; for (let j = 0; j < i; j++) if (devs[j].t === other) js.push(j); if (js.length) base = js[Math.floor(rnd() * js.length)]; }
      let ok = false;
      for (let tries = 0; tries < 60 && !ok; tries++) {
        const dir = Math.floor(rnd() * 4), q = align ? (rnd() < 0.7 ? 8 : 4) : 2, d = q * Math.ceil((4 + Math.floor(rnd() * 30)) / q), off = q * Math.round((Math.floor(rnd() * 21) - 10) / q);
        const [bx, by] = pos[base];
        const p = dir === 0 ? [bx + d, by + off] : dir === 1 ? [bx - d, by + off] : dir === 2 ? [bx + off, by + d] : [bx + off, by - d];
        const w = devs[i].w + 1; if (pos.every((q, j) => { const v = devs[j].w + 1; return p[0] + w <= q[0] || q[0] + v <= p[0] || p[1] + w <= q[1] || q[1] + v <= p[1]; })) { pos.push(p); ok = true; }
      }
      if (!ok) return null;
    }
    // ヒーター(本体2×2)は奇数のマスに置くと、範囲のまわりの森・畑が2マス単位の目にそろう(クーラーは偶数)
    // 11/29 ユーザー: 整然と並ぶように → align のときは、森を8マス・畑を4マスの目に置き、設備もその目に合う位置(ヒーター8k+7、クーラー8k+6)に
    return devs.map((d, i) => { const h = (RANGE - d.w) / 2, o = align ? (d.w === 2 ? 7 : 6) : (d.w === 2 ? 1 : 0), x = pos[i][0] + o, y = pos[i][1] + o; return { t: d.t, w: d.w, x, y, r: [x - h, y - h, x + d.w - 1 + h, y + d.w - 1 + h] }; });
  }
  function buildMIP(D, groups, st, align) {
    st = st || 2;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const d of D) { minX = Math.min(minX, d.r[0]); minY = Math.min(minY, d.r[1]); maxX = Math.max(maxX, d.r[2]); maxY = Math.max(maxY, d.r[3]); }
    let cx = 0, cy = 0; for (const d of D) { cx += d.x + d.w / 2; cy += d.y + d.w / 2; } cx /= D.length; cy /= D.length;
    const vars = [], cell = new Map();
    const body = (x, y, s) => D.some(d => !(x + s - 1 < d.x || d.x + d.w - 1 < x || y + s - 1 < d.y || d.y + d.w - 1 < y));
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi], s = g.s, nd = g.need.slice().sort().join('|');
      const x0 = Math.floor((minX - s + 1) / 2) * 2, y0 = Math.floor((minY - s + 1) / 2) * 2;   // 2マス単位(st=1 なら1マス単位)
      for (let y = y0; y <= maxY; y += st) for (let x = x0; x <= maxX; x += st) {
        const tt = []; for (const d of D) if (!(x + s - 1 < d.r[0] || d.r[2] < x || y + s - 1 < d.r[1] || d.r[3] < y)) tt.push(d.t);
        if (align && s !== 10 && ((x % s + s) % s || (y % s + s) % s)) continue;
        if (!envOk(tt, g.need) || body(x, y, s)) continue;
        // 見た目: 近い設備の範囲のまわりに、すき間なく並ぶ位置(森は8マス・畑は4マスの目)を少し優先
        let nd0 = null, dn = Infinity; for (const d of D) if (g.need.includes(d.t)) { const q = Math.abs(x + s / 2 - d.x - d.w / 2) + Math.abs(y + s / 2 - d.y - d.w / 2); if (q < dn) { dn = q; nd0 = d; } }
        const mis = s === 10 || !nd0 ? 0 : (((x - nd0.r[0] + s - 1) % s + s) % s ? 3 : 0) + (((y - nd0.r[1] + s - 1) % s + s) % s ? 3 : 0);
        const v = vars.length; vars.push([gi, x, y, Math.abs(x + s / 2 - cx) + Math.abs(y + s / 2 - cy) + mis]);
        for (let j = 0; j < s; j += st) for (let i = 0; i < s; i += st) { const key = (x + i) + ',' + (y + j); let a = cell.get(key); if (!a) cell.set(key, a = []); a.push(v); }
      }
    }
    const L = ['Minimize', ' obj: ' + (vars.map((v, i) => `+ ${Math.round(v[3] * 10) / 10} x${i}`).join(' ') || '0'), 'Subject To'];
    let r = 0;
    for (let gi = 0; gi < groups.length; gi++) { const vs = []; vars.forEach((v, i) => { if (v[0] === gi) vs.push('x' + i); }); if (!vs.length) return null; L.push(` n${gi}: ` + vs.join(' + ') + ` = ${groups[gi].n}`); }
    for (const a of cell.values()) if (a.length > 1) L.push(` c${r++}: ` + a.map(i => 'x' + i).join(' + ') + ' <= 1');
    L.push('Bounds'); vars.forEach((v, i) => L.push(` 0 <= x${i} <= 1`));
    L.push('General'); for (let i = 0; i < vars.length; i += 20) L.push(' ' + vars.slice(i, i + 20).map((v, j) => 'x' + (i + j)).join(' '));
    L.push('End');
    return { lp: L.join('\n'), vars };
  }
  // 11/29 ユーザー: 同じ物は隣り合わせに。同じ大きさ・同じ設備の範囲の物どうしは場所を入れ替えても同じなので、
  //   設備のまわりを角度の順に並べて、物ごとにひとかたまりで割り当て直す
  function tidy(D, groups, items) {
    const cls = {};
    for (const it of items) { const g = groups.find(x => x.key === it.key); const k = it.s + '|' + g.need.slice().sort().join('|'); (cls[k] = cls[k] || []).push(it); }
    for (const [k, its] of Object.entries(cls)) {
      const keys = [...new Set(its.map(i => i.key))]; if (keys.length < 2) continue;
      // 11/29 ユーザー: 少ない物が多い物に囲まれないように。少ない物から順に、外側(同じ種類のマスと接していない辺が長い所)を起点に、
      //   隣り合うマスへ広げて割り当てる。一番多い物が残りの全部
      const adj = (a, b) => { const ox = Math.min(a.x + a.s, b.x + b.s) - Math.max(a.x, b.x), oy = Math.min(a.y + a.s, b.y + b.s) - Math.max(a.y, b.y);
        return (ox > 0 && (a.y + a.s === b.y || b.y + b.s === a.y)) ? ox : (oy > 0 && (a.x + a.s === b.x || b.x + b.s === a.x)) ? oy : 0; };
      const nb = its.map(a => its.map(b => a === b ? 0 : adj(a, b)));
      const exp = i => 4 * its[i].s - nb[i].reduce((x, y) => x + y, 0);   // 外に出ている辺の長さ
      const cnt = keys.map(kk => [kk, its.filter(i => i.key === kk).length]).sort((a, b) => a[1] - b[1]);
      const free = new Set(its.map((_, i) => i));
      for (let ci = 0; ci < cnt.length - 1; ci++) {
        const [kk, n] = cnt[ci]; let seed = -1;
        for (const i of free) if (seed < 0 || exp(i) > exp(seed)) seed = i;
        const got = [seed]; free.delete(seed);
        while (got.length < n && free.size) {
          let bi = -1, bs = -Infinity;
          for (const i of free) { const t = got.reduce((x, g) => x + nb[g][i], 0); if (!t) continue; const sc = t * 10 + exp(i); if (sc > bs) { bs = sc; bi = i; } }
          if (bi < 0) for (const i of free) { const d = Math.hypot(its[i].x - its[seed].x, its[i].y - its[seed].y); const sc = -d; if (sc > bs) { bs = sc; bi = i; } }
          got.push(bi); free.delete(bi);
        }
        for (const i of got) its[i].key = kk;
      }
      for (const i of free) its[i].key = cnt[cnt.length - 1][0];
    }
    return items;
  }
  function solveMIP(H, devs, groups, opt) {
    opt = opt || {}; const ms = opt.ms || 10000, rnd = mkRng(opt.seed || 12345), t0 = Date.now();
    let best = null, n = 0, ok = 0;
    while (Date.now() - t0 < ms || (!best && Date.now() - t0 < (opt.maxMs || ms))) {
      // 時間の前半7割は、目にそろえた並べ方だけを探す(見つからなければ、そろえない並べ方も)
      const al = opt.align !== false && (Date.now() - t0 < ms * 0.7 || (best && best.al));
      n++; const D = genDevs(devs, groups, rnd, al); if (!D) continue;
      const m = buildMIP(D, groups, opt.step, al); if (!m) continue;
      const left = Math.max(0.5, ((best ? ms : (opt.maxMs || ms)) - (Date.now() - t0)) / 1000);
      let res; try { res = H.solve(m.lp, { time_limit: Math.min(opt.each || 3, left), mip_rel_gap: 0.05 }); } catch (e) { continue; }
      if (opt.log) opt.log(res && res.Status, m.vars.length);
      if (!res || !res.Columns || !(res.Status === 'Optimal' || (res.Status === 'Time limit reached' && res.ObjectiveValue < 1e20))) continue;
      const items = []; m.vars.forEach((v, i) => { const c = res.Columns['x' + i]; if (c && c.Primal > 0.5) items.push({ key: groups[v[0]].key, s: groups[v[0]].s, x: v[1], y: v[2] }); });
      if (groups.some(g => items.filter(it => it.key === g.key).length !== g.n)) continue;
      ok++;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const ext = (x, y, w) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + w - 1); maxY = Math.max(maxY, y + w - 1); };
      for (const d of D) ext(d.x, d.y, d.w); for (const it of items) ext(it.x, it.y, it.s);
      const W = maxX - minX + 1, Hh = maxY - minY + 1, score = Math.max(W, Hh) ** 2 + W * Hh * 0.2 + (al ? 0 : 1e6);   // そろえた並べ方を優先
      if (!best || score < best.score) best = { devs: D, items: tidy(D, groups, items), box: [minX, minY, W, Hh], score, al };
      if (opt.enough && ok >= opt.enough) break;
    }
    if (best) { best.tries = n; best.ok = ok; best.ms = Date.now() - t0; }
    return best;
  }
  // 11/29 ユーザー: 範囲の重なりのルールを配置の計算に入れる。計算の答え(変数の値)から、置くもの・設備を取り出す
  const MDNEED = { '暖': ['H暖かい'], '猛': ['H猛暑'], '涼': ['C涼しい'], '凍': ['C凍結'], '暖凍': ['H暖かい', 'C凍結'], '猛涼': ['H猛暑', 'C涼しい'] };
  const DEVV = { 'H暖': ['H暖かい', 2], 'H猛': ['H猛暑', 2], 'C涼': ['C涼しい', 4], 'C凍': ['C凍結', 4] };
  function specFromX(names, x) {
    const devs = [], gm = {}, dv = [];
    names.forEach((nm, i) => { const v = Math.round(x[i] || 0); if (v <= 0) return;
      if (DEVV[nm]) { for (let k = 0; k < v; k++) devs.push({ t: DEVV[nm][0], w: DEVV[nm][1] }); dv.push([nm, v]); return; }
      const md = nm.split(':').pop(); if (!MDNEED[md]) return;
      const s = nm.includes('砂城') || nm.includes('ハンモック') ? 10 : nm.startsWith('畑:') || nm.startsWith('虹:畑:') ? 4 : nm.startsWith('森:') || nm.startsWith('虹:森:') ? 8 : 0; if (!s) return;
      const key = s + ':' + md; (gm[key] = gm[key] || { s, md, n: 0, vars: [] }); gm[key].n += v; gm[key].vars.push(nm); });
    const gs = Object.values(gm); if (!gs.some(g => g.md.length > 1) || !devs.length) return null;   // 重ねる配置のときだけ
    const groups = gs.map((g, i) => ({ s: g.s, n: g.n, need: MDNEED[g.md], key: i }));
    // これと同じかもっと多く置く(設備は同じか少ない)組み合わせを除く式
    const cut = { ys: gs.map(g => [g.md + ':' + g.s, g.n]), devs: dv };
    return { devs, groups, cut };
  }
  function devAt(d, x, y) { const h = (RANGE - d.w) / 2, o = d.w === 2 ? 1 : 0; x += o; y += o; return { t: d.t, w: d.w, x, y, r: [x - h, y - h, x + d.w - 1 + h, y + d.w - 1 + h] }; }
  function solveFixed(H, D, groups, tl) {
    const m = buildMIP(D, groups, 2, false); if (!m) return null;
    let res; try { res = H.solve(m.lp, { time_limit: tl, mip_rel_gap: 0.5 }); } catch (e) { return null; }
    if (!res || !res.Columns || !(res.Status === 'Optimal' || (res.Status === 'Time limit reached' && res.ObjectiveValue < 1e20))) return null;
    const items = []; m.vars.forEach((v, i) => { const c = res.Columns['x' + i]; if (c && c.Primal > 0.5) items.push({ key: groups[v[0]].key, s: groups[v[0]].s, x: v[1], y: v[2] }); });
    return groups.every(g => items.filter(it => it.key === g.key).length === g.n) ? items : null;
  }
  // 入るかどうか: まず普通に探す → 見つからなければ、重なる2台(ヒーター1台・クーラー1台)の位置関係を全部試す。ほかの設備は離して置く
  function check(H, devs, groups, opt) {
    opt = opt || {};
    const r0 = solveMIP(H, devs, groups, { ms: opt.ms || 4000, maxMs: opt.ms || 4000, enough: 1, align: false, seed: 4242 });
    if (r0) return { ok: true, how: 'search' };
    const combos = [...new Set(groups.filter(g => g.need.length > 1).map(g => g.need.slice().sort().join('|')))];
    if (combos.length !== 1) return { ok: false, how: 'search' };   // (今の配置では起きない)
    const [ta, tb] = combos[0].split('|'), mds = new Set([ta, tb]);
    // 重なる2つのモードの設備と、それだけを使う置くものを1つの問題に。ほかは別々に(離して置けるので)
    const gIn = groups.filter(g => g.need.every(t => mds.has(t))), gOut = groups.filter(g => !g.need.every(t => mds.has(t)));
    const dIn = devs.filter(d => mds.has(d.t)), dOut = devs.filter(d => !mds.has(d.t));
    if (gOut.length) { const r1 = solveMIP(H, dOut, gOut, { ms: 3000, maxMs: 8000, enough: 1, align: false, seed: 77 }); if (!r1) return { ok: false, how: 'other' }; }
    const ia = dIn.findIndex(d => d.t === ta), ib = dIn.findIndex(d => d.t === tb), rest = dIn.filter((d, i) => i !== ia && i !== ib);
    const t0 = Date.now();
    for (let dx = 0; dx <= 34; dx += 2) for (let dy = 0; dy <= dx; dy += 2) {
      if (opt.maxMs && Date.now() - t0 > opt.maxMs) return { ok: false, how: 'timeout' };
      const A = devAt(dIn[ia], 0, 0), B = devAt(dIn[ib], dx, dy);
      if (!(A.x + A.w <= B.x || B.x + B.w <= A.x || A.y + A.w <= B.y || B.y + B.w <= A.y)) continue;
      const D = [A, B].concat(rest.map((d, k) => devAt(d, 80 * (k + 1), 0)));
      const items = solveFixed(H, D, gIn, opt.each || 3);
      if (items) return { ok: true, how: 'pair', at: [dx, dy] };
    }
    return { ok: false, how: 'pair' };
  }
  // 12/23 図が見つからないときの組み立て方: 重なる2台とそれを使う物を1つのまとまりに(2台の位置関係を全部試す)、ほかの設備は別のまとまりにして、互いの範囲がかからない所まで寄せて並べる
  function compose(H, devs, groups, opt) {
    opt = opt || {}; const t0 = Date.now(), lim = opt.maxMs || 40000;
    const combos = [...new Set(groups.filter(g => g.need.length > 1).map(g => g.need.slice().sort().join('|')))]; if (combos.length !== 1) return null;
    const [ta, tb] = combos[0].split('|'), mds = new Set([ta, tb]);
    const gIn = groups.filter(g => g.need.every(t => mds.has(t))), gOut = groups.filter(g => !g.need.every(t => mds.has(t)));
    const dIn = devs.filter(d => mds.has(d.t)), dOut = devs.filter(d => !mds.has(d.t));
    if (gOut.some(g => g.need.some(t => mds.has(t))) ) return null;
    const ia = dIn.findIndex(d => d.t === ta), ib = dIn.findIndex(d => d.t === tb); if (ia < 0 || ib < 0) return null; const rest = dIn.filter((d, i) => i !== ia && i !== ib);   // 3台目からは離して解いて、あとで寄せる
    const span = (D, its) => { let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity; const x = (p, q, w) => { a = Math.min(a, p); b = Math.min(b, q); c = Math.max(c, p + w); e = Math.max(e, q + w); }; for (const q of D) x(q.x, q.y, q.w); for (const q of its) x(q.x, q.y, q.s); return [a, b, c - a, e - b]; };
    const score = b => Math.max(b[2], b[3]) ** 2 + b[2] * b[3] * 0.2;
    let A = null, found = 0;
    for (let dx = 0; dx <= 34 && found < 6; dx += 2) for (let dy = 0; dy <= dx && found < 6; dy += 2) {
      if (Date.now() - t0 > lim) break;
      const P = devAt(dIn[ia], 0, 0), Q = devAt(dIn[ib], dx, dy);
      if (!(P.x + P.w <= Q.x || Q.x + Q.w <= P.x || P.y + P.w <= Q.y || Q.y + Q.w <= P.y)) continue;
      const D = [P, Q], items = solveFixed(H, D.concat(rest.map((d, k) => devAt(d, 80 * (k + 1), 0))), gIn, opt.each || 3); if (!items) continue;
      found++; const sc = score(span(D, items.filter(i => i.x < 60))); if (!A || sc < A.sc) A = { D, items, sc };
    }
    if (!A) return null;
    let D = A.D, items = A.items; const cl = [];
    if (rest.length) { rest.forEach((d, k) => { const X = 80 * (k + 1), its = items.filter(i => Math.abs(i.x - X) < 40); if (its.length) cl.push({ devs: [devAt(d, X, 0)], items: its }); }); items = items.filter(i => i.x < 40); }
    else items = tidy(A.D, gIn, A.items);
    if (dOut.length) {
      const B0 = gOut.length ? solveMIP(H, dOut, gOut, { ms: 3000, maxMs: 8000, enough: 6, seed: 77 }) : { devs: dOut.map((d, k) => devAt(d, k * (RANGE + 2), 0)), items: [] }; if (!B0) return null; cl.push(B0);
    }
    for (const B of cl) {
      const hit = (it, d) => !(it.x + it.s - 1 < d.r[0] || d.r[2] < it.x || it.y + it.s - 1 < d.r[1] || d.r[3] < it.y);
      const box = (o, w) => [o.x, o.y, w], lap = (p, q) => !(p[0] + p[2] <= q[0] || q[0] + q[2] <= p[0] || p[1] + p[2] <= q[1] || q[1] + q[2] <= p[1]);
      const sA = span(D, items), sB = span(B.devs, B.items); let best = null;
      const mv = (ox, oy) => ({ D: B.devs.map(d => Object.assign({}, d, { x: d.x + ox, y: d.y + oy, r: [d.r[0] + ox, d.r[1] + oy, d.r[2] + ox, d.r[3] + oy] })), I: B.items.map(i => Object.assign({}, i, { x: i.x + ox, y: i.y + oy })) });
      for (let oy = sA[1] - sB[1] - sB[3] - 20; oy <= sA[1] - sB[1] + sA[3] + 20; oy += 2) for (let ox = sA[0] - sB[0] - sB[2] - 20; ox <= sA[0] - sB[0] + sA[2] + 20; ox += 2) {
        const x0 = Math.min(sA[0], sB[0] + ox), y0 = Math.min(sA[1], sB[1] + oy), b = [x0, y0, Math.max(sA[0] + sA[2], sB[0] + ox + sB[2]) - x0, Math.max(sA[1] + sA[3], sB[1] + oy + sB[3]) - y0], sc = score(b);
        if (best && sc >= best.sc) continue; const m = mv(ox, oy);
        if (m.I.some(i => D.some(d => hit(i, d))) || items.some(i => m.D.some(d => hit(i, d)))) continue;
        const pa = D.map(d => box(d, d.w)).concat(items.map(i => box(i, i.s))), pb = m.D.map(d => box(d, d.w)).concat(m.I.map(i => box(i, i.s)));
        if (pa.some(p => pb.some(q => lap(p, q)))) continue; best = { sc, m };
      }
      if (!best) return null; D = D.concat(best.m.D); items = items.concat(best.m.I);
    }
    if (!groups.every(g => { const its = items.filter(i => i.key === g.key); return its.length === g.n && its.every(i => envOk(D.filter(d => !(i.x + i.s - 1 < d.r[0] || d.r[2] < i.x || i.y + i.s - 1 < d.r[1] || d.r[3] < i.y)).map(d => d.t), g.need)); })) return null;
    return { devs: D, items, box: span(D, items), n: 1, ms: Date.now() - t0 };
  }
  // 11/29 入らなかった組み合わせを、入らないままで減らせるだけ減らす(除く範囲を広げて、解き直しの回数を減らす)
  function shrink(H, sp, opt) {
    const n = sp.groups.map(g => g.n), t0 = Date.now(), lim = (opt && opt.maxMs) || 60000;
    const bad = arr => { const gs = sp.groups.map((g, i) => Object.assign({}, g, { n: arr[i] })).filter(g => g.n > 0);
      if (!gs.some(g => g.need.length > 1)) return false; return !check(H, sp.devs, gs, { ms: 800, each: 2 }).ok; };
    let devs = sp.cut.devs;
    if (opt && opt.how === 'pair') {   // 12/23 重なる2台が原因とわかっているとき: ほかの設備と、それを使う物は関係ないので最初から外す(前は外さず、関係ない設備を1台足した同じ置き方をまた試していた)
      const md = new Set([].concat(...sp.groups.filter(g => g.need.length > 1).map(g => g.need)));
      sp.groups.forEach((g, i) => { if (!g.need.every(t => md.has(t))) n[i] = 0; }); devs = devs.filter(d => !DEVV[d[0]] || md.has(DEVV[d[0]][0])); }
    // 先に「1種類まるごと外しても入らないか」を調べ(効き目が大きい)、残った時間で数を減らす
    for (let i = 0; i < n.length && Date.now() - t0 < lim; i++) if (n[i] > 0) { const a = n.slice(); a[i] = 0; if (bad(a)) n[i] = 0; }
    for (let i = 0; i < n.length; i++) if (n[i] > 1) {
      let lo = 1, hi = n[i];   // hi は入らない、lo-1 までは入る
      while (lo < hi && Date.now() - t0 < lim) { const mid = Math.floor((lo + hi) / 2); const a = n.slice(); a[i] = mid; if (bad(a)) hi = mid; else lo = mid + 1; }
      n[i] = hi;
    }
    return { ys: sp.cut.ys.map((y, i) => [y[0], n[i]]).filter(y => y[1] > 0), devs };
  }
  // 12/23 calc.js の envTab の表で除ける組み合わせか
  function tabHit(sp) {
    const cnt = t => sp.devs.filter(d => d.t === t).length, sum = (f) => sp.groups.filter(f).reduce((a, g) => a + g.n, 0), T = [13, 7, 3, 1, 0];
    for (const [a, b] of [['H暖かい', 'C凍結'], ['H猛暑', 'C涼しい']]) { const both = g => g.need.length > 1 && g.need.includes(a) && g.need.includes(b);
      const s = sum(g => both(g) && g.s !== 8); if (!s || !cnt(a) || !cnt(b)) continue;
      for (const [x, o] of [[a, b], [b, a]]) { if (cnt(x) !== 1) continue; const n = sum(g => g.s === 8 && g.need.length === 1 && g.need[0] === x); if (n < 8) continue;
        if (n > 12 || (n === 12 && s > 0) || (cnt(o) === 1 && s > T[n - 8])) return true; } }
    return false;
  }
  const api = { tabHit, solve, solveMIP, compose, check, shrink, specFromX, RANGE };
  // 11/29 入らない組み合わせを先に除く式(envlay/cuts.js → validate_cuts.js: 2マス単位で全部の位置関係、上位5つとその±1を1マス単位で確かめて上げた値)。calc.js が使う
  root.ENV_PAIR_CUTS = [{"c": {"B:8": 0.2, "B:10": 0.4, "AB:10": 0.4}, "t": 3.2}, {"c": {"A:10": 0.4, "AB:8": 0.2, "AB:10": 0.4}, "t": 3.2}, {"c": {"AB:8": 0.5, "AB:10": 0.5}, "t": 5}, {"c": {"B:10": 0.625, "AB:8": 0.375}, "t": 5.125}, {"c": {"B:8": 0.286, "AB:8": 0.286, "AB:10": 0.429}, "t": 3.718}, {"c": {"A:8": 0.256, "A:10": 0.462, "AB:8": 0.282}, "t": 3.898}, {"c": {"B:4": 0.097, "AB:8": 0.435, "AB:10": 0.468}, "t": 4.616}, {"c": {"AB:4": 0.2, "AB:8": 0.4, "AB:10": 0.4}, "t": 5.6}, {"c": {"B:10": 0.348, "AB:4": 0.189, "AB:8": 0.462}, "t": 6.63}, {"c": {"B:8": 0.185, "B:10": 0.37, "AB:4": 0.148, "AB:8": 0.296}, "t": 5.106}, {"c": {"AB:4": 1}, "t": 24}, {"c": {"AB:4": 0.5, "AB:10": 0.5}, "t": 12}, {"c": {"B:8": 0.297, "B:10": 0.486, "AB:4": 0.216}, "t": 7.182}, {"c": {"B:8": 0.792, "AB:4": 0.208}, "t": 9.912}, {"c": {"B:4": 0.143, "AB:4": 0.143, "AB:8": 0.286, "AB:10": 0.429}, "t": 5.291}, {"c": {"B:4": 0.222, "B:10": 0.222, "AB:4": 0.222, "AB:8": 0.333}, "t": 7.326}, {"c": {"B:4": 0.235, "AB:4": 0.324, "AB:10": 0.441}, "t": 9.684}, {"c": {"B:4": 0.5, "AB:4": 0.5}, "t": 16}, {"c": {"B:10": 0.4, "AB:8": 0.2, "AB:10": 0.4}, "t": 3.2}, {"c": {"B:8": 0.385, "AB:10": 0.615}, "t": 5.08}, {"c": {"A:8": 0.242, "A:10": 0.485, "AB:8": 0.273}, "t": 3.941}, {"c": {"A:8": 0.385, "AB:10": 0.615}, "t": 5.08}, {"c": {"B:10": 0.455, "AB:8": 0.273, "AB:10": 0.273}, "t": 3.731}, {"c": {"B:8": 0.333, "B:10": 0.333, "AB:8": 0.333}, "t": 3.996}, {"c": {"AB:4": 0.156, "AB:8": 0.375, "AB:10": 0.469}, "t": 5.374}, {"c": {"B:4": 0.094, "B:8": 0.189, "B:10": 0.208, "AB:10": 0.509}, "t": 4.317}, {"c": {"AB:4": 0.167, "AB:8": 0.333, "AB:10": 0.5}, "t": 5.505}, {"c": {"B:10": 0.118, "AB:4": 0.176, "AB:8": 0.353, "AB:10": 0.353}, "t": 5.054}, {"c": {"AB:4": 0.5, "AB:8": 0.5}, "t": 12}, {"c": {"A:10": 0.333, "AB:4": 0.133, "AB:8": 0.267, "AB:10": 0.267}, "t": 4.596}, {"c": {"B:10": 0.667, "AB:4": 0.333}, "t": 10.328}, {"c": {"B:8": 0.333, "B:10": 0.278, "AB:4": 0.222, "AB:8": 0.167}, "t": 6.993}, {"c": {"A:4": 0.333, "AB:8": 0.667}, "t": 11.326}, {"c": {"A:4": 0.25, "AB:4": 0.25, "AB:8": 0.5}, "t": 8.5}, {"c": {"A:4": 0.5, "AB:4": 0.5}, "t": 16}];
  if (typeof module !== 'undefined') module.exports = api; else root.ENVLAY = api;
})(typeof self !== 'undefined' ? self : this);
