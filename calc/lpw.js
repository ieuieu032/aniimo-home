// アニモ編成の式を裏で解く(s5.js の lpAsk から)。?v= は s5.js と同じものが付く
importScripts('highs.js' + self.location.search);
let H = null;
onmessage = async e => {
  const { id, lp, limit } = e.data;
  try { if (!H) H = await Module({ locateFile: p => p + self.location.search }); }
  catch (err) { H = null; postMessage({ id, fatal: 1 }); return; }
  let r; try { const x = H.solve(lp, { time_limit: limit }); r = { Status: x.Status };
    if (x.Columns) { r.Columns = {}; for (const k in x.Columns) { const v = x.Columns[k].Primal; if (v) r.Columns[k] = { Primal: v }; } } }
  catch (err) { H = null; r = { err: String(err && err.message || err) }; }
  postMessage({ id, r });
};
