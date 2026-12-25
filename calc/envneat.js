// 12/3 ユーザー「もっと丁寧な人間らしい綺麗な配置に」→ 決まった形で組み立てる
//   設備は横一列(または2段の格子)に等間隔で並べ、重ねる2台は隣どうしに。
//   置くものは、設備の中心からの格子(物の大きさごと、中心そろえ or 半分ずらし)の上だけに置き、内側の輪から埋める(整数計画で、重なり・範囲のルールを守る)。
(function (root) {
  // 12/11 ユーザー: 12/10 のアップデートから、猛暑に暖かい・猛暑を重ねても猛暑のまま(クーラーの凍結も同じ)。暖かい同士は猛暑、涼しい同士は凍結。
  //   ヒーターとクーラーが両方かかるのは1台ずつのときだけ(暖+凍=涼、猛+涼=暖、猛+凍・暖+涼=どの温度帯でもない)。物に要る温度帯と同じになればよい
  const ENVV = { 'H暖かい': [1, 0], 'H猛暑': [2, 0], 'C涼しい': [0, 1], 'C凍結': [0, 2] };
  function envOf(ts) { let h = 0, c = 0, nh = 0, nc = 0; for (const t of ts) { const v = ENVV[t]; if (!v) return NaN; if (v[0]) { h += v[0]; nh++; } else { c += v[1]; nc++; } }
    if (nh && nc) return Math.max(-2, Math.min(2, h - c)); return nh ? Math.min(h, 2) : nc ? -Math.min(c, 2) : 0; }   // 12/14 ユーザー: ヒーターとクーラーが混ざるときも全部の合算(例: 猛暑+暖かい+涼しい=猛暑)。猛暑〜凍結に収める
  function envOk(ts, need) { const a = envOf(ts); return a !== 0 && a === envOf(need); }
  const RANGE = 18;
  function dev(d, cx, cy) { const x = cx - d.w / 2, y = cy - d.w / 2, h = (RANGE - d.w) / 2; return { t: d.t, w: d.w, x, y, cx, cy, r: [x - h, y - h, x + d.w - 1 + h, y + d.w - 1 + h] }; }
  const touch = (x, y, s, d) => !(x + s - 1 < d.r[0] || d.r[2] < x || y + s - 1 < d.r[1] || d.r[3] < y);
  const onBody = (x, y, s, D) => D.some(d => !(x + s - 1 < d.x || d.x + d.w - 1 < x || y + s - 1 < d.y || d.y + d.w - 1 < y));
  // 並べ方: 重ねる2台 A*・B* を隣に。同じ種類の残りはその外側、ほかの種類は端に
  function orders(devs, groups) {
    const pair = groups.find(g => g.need.length > 1).need, [ta, tb] = pair;
    const idx = devs.map((d, i) => i);
    const ia = idx.find(i => devs[i].t === ta), ib = idx.find(i => devs[i].t === tb);
    const ra = idx.filter(i => i !== ia && devs[i].t === ta), rb = idx.filter(i => i !== ib && devs[i].t === tb);
    const ot = idx.filter(i => i !== ia && i !== ib && devs[i].t !== ta && devs[i].t !== tb);
    // ほかの種類は、そのモードが近いほう(ヒーターはヒーター側)に
    const oa = ot.filter(i => devs[i].t[0] === ta[0]), ob = ot.filter(i => devs[i].t[0] !== ta[0]);
    return { ia, ib, left: [...oa, ...ra], right: [...rb, ...ob] };
  }
  // 設備の置き方の候補(中心の座標)。dp: 重ねる2台の中心の間、dn: それ以外の隣どうしの中心の間
  function arrange(devs, groups, kind, dp, dn, dy) {
    const o = orders(devs, groups), k = devs.length, C = new Array(k);
    if (kind === 'row') {
      C[o.ia] = [0, 0]; C[o.ib] = [dp, dy || 0];
      o.left.slice().reverse().forEach((i, j) => { C[i] = [-(j + 1) * dn, 0]; });
      o.right.forEach((i, j) => { C[i] = [dp + (j + 1) * dn, dy || 0]; });
    } else if (kind === 'col') {   // 12/4 ユーザー: 同じ側の設備は縦に積む(左の列は重ねる1台目の側、右の列は2台目の側)
      C[o.ia] = [0, 0]; C[o.ib] = [dp, dy || 0];
      o.left.forEach((i, j) => { C[i] = [0, (j + 1) * dn]; });
      o.right.forEach((i, j) => { C[i] = [dp, (dy || 0) + (j + 1) * dn]; });
    } else {   // 2段: 上の段に重ねる2台、下の段に残り(列をそろえる)
      const rest = [...o.left, ...o.right]; if (!rest.length) return null;
      C[o.ia] = [0, 0]; C[o.ib] = [dp, dy || 0];
      // 下の段は、上の段の列にそろえる(左の台の種類なら左端、右の台の種類なら右端から)
      const rightSide = o.left.length === 0;
      const xs = rest.map((_, j) => rightSide ? dp - (rest.length - 1 - j) * Math.max(dn, dp) : j * Math.max(dn, dp));
      rest.forEach((i, j) => { C[i] = [xs[j], dn]; });
    }
    return devs.map((d, i) => dev(d, C[i][0], C[i][1]));
  }
  function buildMIP(D, groups, free) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const d of D) { minX = Math.min(minX, d.r[0]); minY = Math.min(minY, d.r[1]); maxX = Math.max(maxX, d.r[2]); maxY = Math.max(maxY, d.r[3]); }
    const vars = [], zs = new Map(), cell = new Map();
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi], s = g.s, nd = g.need.slice().sort().join('|');
      const seen = new Set();
      for (const ph of free ? [0, 1] : [0, s / 2]) {
        const st = free ? 2 : s;
        // 格子の基準: 1台だけにかける物はその設備の中心、重ねる物は2台の中心の真ん中
        const anchors = g.need.length > 1
          ? (() => { const a = []; for (const p of D) for (const q of D) if (p.t === g.need[0] && q.t === g.need[1]) a.push([(p.cx + q.cx) / 2, (p.cy + q.cy) / 2, D.indexOf(p) + '_' + D.indexOf(q)]); return a; })()
          : D.filter(d => d.t === g.need[0]).map(d => [d.cx, d.cy, '' + D.indexOf(d)]);
        for (const [ax, ay, an] of anchors) {
          for (let oy = -40 + ph; oy <= 40; oy += st) for (let ox = -40 + ph; ox <= 40; ox += st) {
            const x = ax + ox - s / 2, y = ay + oy - s / 2;
            if (x !== Math.floor(x) || y !== Math.floor(y)) continue;
            if (x + s - 1 < minX - s || x > maxX + s || y + s - 1 < minY - s || y > maxY + s) continue;
            const tt = D.filter(d => touch(x, y, s, d)).map(d => d.t);
            if (!envOk(tt, g.need) || onBody(x, y, s, D)) continue;
            // 1台だけにかける物は、その台の格子だけ(ほかの同じ種類の台の格子とは別)
            if (g.need.length === 1) { const own = D.findIndex(d => d.t === g.need[0] && touch(x, y, s, d)); if ('' + own !== an) continue; }
            const key = x + ',' + y; if (seen.has(key + '|' + ph + '|' + an)) continue; seen.add(key + '|' + ph + '|' + an);
            const ring = Math.max(Math.abs(ox), Math.abs(oy)) / s, man = (Math.abs(ox) + Math.abs(oy)) / s;
            // 外側の向き(設備全体の真ん中から離れる向き)から角度が近い所から埋める(途中までの輪がひとつながりに)
            const out = (() => { let gx = 0, gy = 0; for (const d of D) { gx += d.cx; gy += d.cy; } gx /= D.length; gy /= D.length; const vx = ax - gx, vy = ay - gy, L = Math.hypot(vx, vy); if (L < 1 || g.need.length > 1 || (!ox && !oy)) return 0; const c = (ox * vx + oy * vy) / L / Math.hypot(ox, oy); return 2.5 * Math.acos(Math.max(-1, Math.min(1, c))) / Math.PI; })();
            const pa = ((ox % s) + s) % s, pb = ((oy % s) + s) % s, onLat = pa === pb && (pa === 0 || pa === s / 2);
            const mis = free && !onLat ? 25 : 0;
            const zk = s + '|' + an + '|' + (free ? (onLat ? pa : 'f') : ph); if (!zs.has(zk)) zs.set(zk, 'z' + zs.size);   // 同じ大きさの物は、同じ台のまわりでは物が違っても同じ格子に
            const v = vars.length; vars.push([gi, x, y, Math.round((ring * 10 + man * 0.8 + mis + out + (Math.abs(oy) > Math.abs(ox) ? 0.05 : 0)) * 100) / 100, zs.get(zk)]);
            for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const k2 = (x + i) + ',' + (y + j); let a = cell.get(k2); if (!a) cell.set(k2, a = []); a.push(v); }
          }
        }
      }
    }
    const L = ['Minimize', ' obj: ' + (vars.map((v, i) => `+ ${v[3]} x${i}`).join(' ') || '0'), 'Subject To'];
    for (let gi = 0; gi < groups.length; gi++) { const vs = []; vars.forEach((v, i) => { if (v[0] === gi) vs.push('x' + i); }); if (!vs.length) return null; L.push(` n${gi}: ` + vs.join(' + ') + ` = ${groups[gi].n}`); }
    const done = new Set(); let r = 0;
    for (const a of cell.values()) if (a.length > 1) { const k2 = a.join(','); if (done.has(k2)) continue; done.add(k2); L.push(` c${r++}: ` + a.map(i => 'x' + i).join(' + ') + ' <= 1'); }
    // 同じ物・同じ台のまわりは、格子を1つに(中心そろえ or 半分ずらし)
    const byGA = {}; for (const [zk, z] of zs) { if (zk.endsWith('|f')) continue; const ga = zk.slice(0, zk.lastIndexOf('|')); (byGA[ga] = byGA[ga] || []).push(z); }
    for (const zl of Object.values(byGA)) if (zl.length > 1) L.push(` p${r++}: ` + zl.join(' + ') + ' <= 1');
    vars.forEach((v, i) => L.push(` l${i}: x${i} - ${v[4]} <= 0`));
    L.push('Bounds'); vars.forEach((v, i) => L.push(` 0 <= x${i} <= 1`)); for (const z of zs.values()) L.push(` 0 <= ${z} <= 1`);
    L.push('General'); const all = vars.map((v, i) => 'x' + i).concat([...zs.values()]); for (let i = 0; i < all.length; i += 20) L.push(' ' + all.slice(i, i + 20).join(' '));
    L.push('End');
    return { lp: L.join('\n'), vars };
  }
  function solveD(H, D, groups, tl, free) {
    const m = buildMIP(D, groups, free); if (!m) return null;
    let res; try { res = H.solve(m.lp, { time_limit: tl, mip_rel_gap: 0.0005 }); } catch (e) { return null; }
    if (!res || !res.Columns || !(res.Status === 'Optimal' || (res.Status === 'Time limit reached' && res.ObjectiveValue < 1e20))) return null;
    const items = []; m.vars.forEach((v, i) => { const c = res.Columns['x' + i]; if (c && c.Primal > 0.5) items.push({ key: groups[v[0]].key, s: groups[v[0]].s, x: v[1], y: v[2] }); });
    if (!groups.every(g => items.filter(it => it.key === g.key).length === g.n)) return null;
    return { items, obj: res.ObjectiveValue };
  }
  function box(D, items) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const ext = (x, y, w) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x + w - 1); maxY = Math.max(maxY, y + w - 1); };
    for (const d of D) ext(d.x, d.y, d.w); for (const it of items) ext(it.x, it.y, it.s);
    return [minX, minY, maxX - minX + 1, maxY - minY + 1];
  }
  // 同じ大きさ・同じ範囲の物どうしは入れ替えても同じなので、種類ごとにひとかたまりに(角度の順)
  function tidy(D, groups, items) {
    const cls = {};
    for (const it of items) { const g = groups.find(x => x.key === it.key); const k = it.s + '|' + g.need.slice().sort().join('|'); (cls[k] = cls[k] || []).push(it); }
    for (const its of Object.values(cls)) {
      const keys = [...new Set(its.map(i => i.key))]; if (keys.length < 2) continue;
      const cnt = keys.map(k => [k, its.filter(i => i.key === k).length]);
      let cx = 0, cy = 0; for (const i of its) { cx += i.x + i.s / 2; cy += i.y + i.s / 2; } cx /= its.length; cy /= its.length;
      const ord = its.slice().sort((a, b) => Math.atan2(a.y + a.s / 2 - cy, a.x + a.s / 2 - cx) - Math.atan2(b.y + b.s / 2 - cy, b.x + b.s / 2 - cx));
      let p = 0; for (const [k, n] of cnt) for (let j = 0; j < n; j++) ord[p++].key = k;
    }
    return items;
  }
  function solveNeat(H, devs, groups, opt) {
    opt = opt || {}; const t0 = Date.now(), lim = opt.maxMs || 20000, out = [];
    const kinds = devs.length >= 3 ? ['col', 'grid', 'row'] : ['row'];
    const pairOK = {}, pn = groups.find(g => g.need.length > 1).need, cntT = t => devs.filter(d => d.t === t).length;
    const gp = groups.filter(g => g.need.length > 1 || (pn.includes(g.need[0]) && cntT(g.need[0]) === 1));
    // まず格子の上だけで、重ねる2台は同じ高さ → 入らなければ、2マス単位で自由に・2台を斜めにも
    for (const free of [false, true]) {
      for (const kind of kinds) {
        let got = null; const kEnd = Date.now() + (free ? 9000 : 4000);   // 並べ方ごとの時間(縦に積む形で時間を使い切らないように)
        const DP = [20, 22, 24, 18, 16, 26, 14, 28, 12, 30, 10, 32, 8, 34, 6, 4, 2];
        const PS = DP.map(d => [d, 0]);
        if (free) { const q = []; for (let dp = 0; dp <= 34; dp += 2) for (let dy = 2; dy <= 16; dy += 2) q.push([dp, dy]); q.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])); PS.push(...q); }
        for (const [dp, dy] of PS) {
          if (Date.now() > kEnd || Date.now() - t0 > lim) break;
          // 先に、重ねる物だけが2台のまわりに入るか(入らなければ、ほかの台との間を変えても入らない)
          const pk = dp + ',' + dy + ',' + free;
          if (!(pk in pairOK)) { const o = orders(devs, groups), D2 = [dev(devs[o.ia], 0, 0), dev(devs[o.ib], dp, dy)];
            pairOK[pk] = !(D2[0].x + D2[0].w <= D2[1].x || D2[1].x + D2[1].w <= D2[0].x || D2[0].y + D2[0].w <= D2[1].y || D2[1].y + D2[1].w <= D2[0].y) ? false : !!solveD(H, D2, gp, 1.5, free); }
          if (!pairOK[pk]) continue;
          {
            for (const dn of devs.length > 2 ? [28, 32, 36, 40, 44] : [0]) {
              if (Date.now() - t0 > lim || Date.now() > kEnd) break;
              const D = arrange(devs, groups, kind, dp, dn, dy); if (!D) break;
              if (D.some((a, i) => D.some((b, j) => j > i && !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.w <= b.y || b.y + b.w <= a.y)))) continue;
              const tq = Date.now(); const r = solveD(H, D, groups, opt.each || 3, free); if (opt.log) opt.log([kind, free, dp, dy, dn, !!r, Date.now() - tq]); if (!r) continue;
              const bx = box(D, r.items); got = { devs: D, items: tidy(D, groups, r.items), box: bx, kind, dp, dn, dy, free, obj: r.obj, score: Math.max(bx[2], bx[3]) ** 2 + bx[2] * bx[3] * 0.2 + r.obj * 2 };
              break;
            }
            if (got) break;
          }
          if (got) break;
        }
        if (got) out.push(got);
      }
      if (out.length) break;
    }
    const KR = { col: 0, grid: 1, row: 2 }; out.sort((a, b) => KR[a.kind] - KR[b.kind] || a.score - b.score);   // 縦に積む形を先に
    if (!out.length) return null;
    const sg = r => JSON.stringify([r.devs.map(d => [d.t, d.x - r.box[0], d.y - r.box[1]]), r.items.map(i => [i.key, i.x - r.box[0], i.y - r.box[1]].join()).sort()]);   // 12/25 形は違っても同じ位置になるものを除く
    const sn = new Set(), uq = out.filter(r => { const k = sg(r); if (sn.has(k)) return false; sn.add(k); return true; });
    const r = uq[(opt.alt || 0) % uq.length]; r.ms = Date.now() - t0; r.n = uq.length; return r;
  }
  const api = { solveNeat, arrange, buildMIP };
  if (typeof module !== 'undefined') module.exports = api; else root.ENVNEAT = api;
})(typeof self !== 'undefined' ? self : this);
