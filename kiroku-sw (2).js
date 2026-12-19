/*
 * 経過の記録（kiroku.html）の「送信待ち」を、アプリを閉じたあとも送るための仕組み（サービスワーカー）  kiroku-sw.js v1.4（2026-12-18）  v1.4：予約台帳がほかの処理中のときは、あとで送り直す。v1.3  v1.3：記録した日をつけて送る。v1.2  v1.2：POSTで送る（KirokuPost.gs があるとき）。v1.1  v1.1：長い記録を前より短く分けて送る
 *
 * - kiroku.html が、送信待ちの記録をこの端末の中（IndexedDB）にも置いておく
 * - アプリを閉じたり、画面を消したりしても、ブラウザが電波のあるときにこのファイルを起こして、残りを順番に送る
 *   （Android の Chrome・Edge の「バックグラウンド同期」。iPhone・iPad の Safari にはこの仕組みがないので、次に開いたときに送る）
 * - アプリが前に出ているあいだは、アプリ（kiroku.html）が送る。ここは送らない（同じ記録を2回送らないように）
 * - 送り方は kiroku.html と同じ（予約台帳の Apps Script に action=slStaff で送る。長い記録は op=part → op=commit、サインは op=sigpart）
 */
const DB = 'kiroku', ST = 'kv';
function idb() {
  return new Promise((ok, ng) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST);
    r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error);
  });
}
async function get(k) { const db = await idb(); return new Promise((ok, ng) => { const t = db.transaction(ST).objectStore(ST).get(k); t.onsuccess = () => ok(t.result); t.onerror = () => ng(t.error); }); }
async function put(k, v) { const db = await idb(); return new Promise((ok, ng) => { const t = db.transaction(ST, 'readwrite'); t.objectStore(ST).put(v, k); t.oncomplete = () => ok(); t.onerror = () => ng(t.error); }); }

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function call(cfg, params) {
  if (cfg.post) {   // v1.2：POST（本文）で送る（KirokuPost.gs があるとき）。だめなら GET
    try {
      const r = await fetch(cfg.gas, { method: 'POST', body: JSON.stringify(Object.assign({ kind: 'slStaff', key: cfg.key }, params)), redirect: 'follow', cache: 'no-store' });
      if (r.ok) return await r.json();
    } catch (e) { /* GET でもう一度 */ }
  }
  const q = new URLSearchParams(Object.assign({ action: 'slStaff', key: cfg.key }, params));
  const res = await fetch(cfg.gas + '?' + q.toString(), { method: 'GET', redirect: 'follow', cache: 'no-store' });
  if (!res.ok) throw new Error('net');
  return res.json();
}
const encLen = (s) => encodeURIComponent(s).length;
function withDay(params, sid) {   // v1.3：記録した日と時刻をつける（日がかわっても、その日の記録として入る）
  if (params.day) return params;
  const t = Number(String(sid || '').split('-')[0]); if (!(t > 1600000000000)) return params;
  const d = new Date(t), z = (x) => String(x).padStart(2, '0');
  return Object.assign({}, params, { day: d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()), tm: z(d.getHours()) + ':' + z(d.getMinutes()) });
}
async function callBig(cfg, params, sid) {
  params = withDay(params, sid);   // v1.1：全体1200文字まで。分けた部分は同時に送る
  const q = new URLSearchParams(Object.assign({ action: 'slStaff', key: cfg.key }, params)).toString();
  if (cfg.post || cfg.gas.length + 1 + q.length <= 1200) return call(cfg, params);
  const json = JSON.stringify(params), parts = [];
  let cur = '', len = 0;
  for (const ch of json) { const l = encLen(ch); if (len + l > 700) { parts.push(cur); cur = ''; len = 0; } cur += ch; len += l; }
  if (cur) parts.push(cur);
  const id = String(sid || Date.now()).replace(/[^\w-]/g, '').slice(-50);
  for (let t = 0; t < 2; t++) {
    const rs = await Promise.all(parts.map((d, i) => call(cfg, { op: 'part', sid: id, i: i, n: parts.length, d: d })));
    const bad = rs.find((d) => !d || !d.ok); if (bad) return bad;
    const d = await call(cfg, { op: 'commit', sid: id, n: parts.length });
    if (!(d && !d.ok && d.retry)) return d;
  }
  return { ok: false, msg: '記録の一部が届きませんでした。' };
}

async function sendAll() {
  // アプリが画面に出ているあいだは、アプリが送る
  const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (wins.some((w) => w.visibilityState === 'visible')) {
    const q0 = (await get('queue')) || [];
    if (q0.some((x) => !x.failed)) throw new Error('app-open');   // あとでもう一度起こしてもらう（閉じたあとに送る）
    return;
  }
  const cfg = await get('cfg');
  if (!cfg || !cfg.gas || !cfg.key) return;
  for (;;) {
    const queue = (await get('queue')) || [];
    const it = queue.find((x) => !x.failed);
    if (!it) return;
    let d;
    try {
      if (it.params.op === 'sig') {
        const data = it.params.data, size = 600, n = Math.ceil(data.length / size);
        for (let i = it.sent || 0; i < n; i++) {
          d = await callBig(cfg, { op: 'sigpart', sid: it.id, i: i, n: n, d: data.slice(i * size, (i + 1) * size), mno: it.params.mno, row: it.params.row, staff: it.params.staff, guardian: it.params.guardian, content: i === n - 1 ? it.params.content : '' }, it.id + '-s' + i);
          if (!d || !d.ok) { if (d && d.retry) it.sent = 0; break; }
          it.sent = i + 1;
          const q2 = (await get('queue')) || []; const t2 = q2.find((x) => x.id === it.id); if (t2) { t2.sent = it.sent; await put('queue', q2); }
        }
      } else {
        d = await callBig(cfg, it.params, it.id);
      }
    } catch (e) {
      throw e;   // 電波がないなど：ブラウザがあとでもう一度起こしてくれる
    }
    const q3 = (await get('queue')) || [];
    const t3 = q3.find((x) => x.id === it.id);
    if (d && d.reason === 'key') return;   // 合言葉がちがう：アプリを開いたときに入れ直す
    if (d && !d.ok && d.busy) throw new Error('busy');   // v1.4：予約台帳がほかの処理中。あとでもう一度起こしてもらう
    if (!d || !d.ok) { if (t3) { t3.failed = true; t3.err = (d && d.msg) || '記録できませんでした。'; } await put('queue', q3); continue; }
    await put('queue', q3.filter((x) => x.id !== it.id));
    await put('sentAt', Date.now());
  }
}

self.addEventListener('sync', (e) => { if (e.tag === 'kiroku-send') e.waitUntil(sendAll()); });
// アプリを閉じる・画面を消すとき：アプリから「すぐ送って」と頼まれる（少し待ってアプリが本当に隠れてから送る）
self.addEventListener('message', (e) => {
  if (e.data !== 'kiroku-send') return;
  const job = new Promise((ok) => setTimeout(ok, 1500)).then(sendAll).catch(() => {});
  if (e.waitUntil) e.waitUntil(job);
});
