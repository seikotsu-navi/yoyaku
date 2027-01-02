/*
 * 読み込みのバー（千早駅整骨院のスタッフ用アプリ共通）  loadbar.js  v1.1（2027-01-02）
 *
 * v1.1：院長より「画面を下に引っ張ると最初の画面に戻ってしまう。戻るのはボタンを押したときだけにしてほしい」
 *       ①下に引っ張って読み込み直す動き（プル・トゥ・リフレッシュ）を止める。画面のいちばん上で下に引っ張っても、何も起きない
 *         （ふつうのスクロール・中の表や一覧のスクロール・横のスワイプはそのまま）
 *       ②ブラウザの「戻る」（Androidの戻るボタン・iPhoneの端からのスワイプ）では画面を出ない。
 *         「戻るときは画面のボタンを押してください」と出す。2秒以内にもう一度「戻る」をすると、そのときは戻れる（アプリを閉じたいとき）
 *         ※経過の記録（kiroku.html）は、アプリの中の「もどる」に「戻る」を使っているので、②はしない（①だけ）
 *
 * 患者カード・経過の記録・評価ナビ・予約表・問診票・売上・分析で、予約台帳（Apps Script）とやりとりしている間、
 * 画面のいちばん上にバーと「何をしているか・あと約何秒」を出す。
 *
 * - 予約台帳の答えは最後にまとめて1回で届くので、本当の途中経過はわからない。
 *   そのため、この端末で「その読み込みにふだん何秒かかったか」を覚えておき、その時間に合わせて進める（目安）。
 *   答えが届いたら100％にして消す。ふだんより遅いときは90％台でゆっくりになり「時間がかかっています」と出す
 * - 0.3秒以内に終わる読み込みではバーを出さない（ちらつかないように）
 * - 各アプリの中身は変えない。予約台帳への問い合わせ（script タグ・fetch・google.script.run）を見張るだけ
 * - 速くする：予約台帳のサーバーへの接続を、ページを開いたときに先に始めておく（preconnect）
 * - かかった時間は、この端末の中だけに残る（アドレスの最後に #speed をつけて開くと、一覧が見られる）
 */
(function () {
  'use strict';
  if (window.__loadbar) return;
  window.__loadbar = true;
  var GAS_RE = /script\.google(usercontent)?\.com\/macros/;
  var STORE = 'lb_t1', MIN_SHOW = 300, DEF_READ = 3000, DEF_SAVE = 4000;
  var WRITE_RE = /save|edit|add|note|snap|commit|post|sent|cancel|move|undo|merge|delete|prepaid|act$|sig|part|inj/i;
  var LABEL = {
    card: '患者カード', members: '患者さんの一覧', pt: '患者さんを探して', today: '今日の予約', day: '予約表', month: '月の予約表', search: '予約を探して',
    names: 'お名前の候補', pending: '未対応の予約', yvRoku: '施術録', yvRokuAll: '施術録の確認', slStaff: '経過の記録', chart: '評価ナビ', intake: '問診票'
  };

  // ===== かかった時間を覚える（この端末の中だけ） =====
  var T = {};
  try { T = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { T = {}; }
  function learn(key, ms) {
    var o = T[key] || { n: 0, avg: 0, max: 0 };
    o.avg = o.n ? Math.round(o.avg * 0.7 + ms * 0.3) : Math.round(ms);   // 最近の速さを重く
    o.n = Math.min(o.n + 1, 999); o.max = Math.max(o.max, Math.round(ms)); o.last = Math.round(ms); o.at = Date.now();
    T[key] = o;
    try { localStorage.setItem(STORE, JSON.stringify(T)); } catch (e) { /* 入らなくてよい */ }
  }
  function expect(key, write) { var o = T[key]; return o && o.n ? Math.max(600, o.avg) : (write ? DEF_SAVE : DEF_READ); }

  // ===== どの読み込みか =====
  function parseKey(url, body) {
    var op = '', kind = '', act = '';
    try {
      var u = new URL(url, location.href), q = u.searchParams;
      act = q.get('action') || ''; op = q.get('op') || ''; kind = q.get('kind') || '';
      var a = q.get('a');
      if (a) { try { var arr = JSON.parse(a); if (Array.isArray(arr) && typeof arr[0] === 'string' && arr[0].length < 20) kind = arr[0]; } catch (e) { /* なし */ } }
    } catch (e) { /* なし */ }
    if (body && typeof body === 'string' && body.charAt(0) === '{') {
      try { var b = JSON.parse(body); act = act || b.kind || b.action || ''; op = op || b.op || ''; } catch (e) { /* なし */ }
    }
    var write = WRITE_RE.test(op) || (act === 'slStaff' && /save|commit|part|inj|sig/.test(op)) || (!!body && !op && act !== 'slStaff');
    if (op === 'yvApi' || !op) op = op || act;
    var key = [act, op, kind].filter(Boolean).join(':') || 'gas';
    var name = LABEL[kind] || LABEL[op] || LABEL[act] || '';
    return { key: key, write: write, label: write ? (name ? name + 'を保存しています' : '保存しています') : (name ? name + 'を読み込んでいます' : '読み込んでいます') };
  }

  // ===== バー =====
  var box, bar, txt, runs = [], raf = 0, hideT = 0;
  function ensure() {
    if (box || !document.body) return !!box;
    var st = document.createElement('style');
    st.textContent = '#lb-box{position:fixed;left:0;right:0;top:0;z-index:2147483647;pointer-events:none;padding-top:env(safe-area-inset-top,0px);opacity:0;transition:opacity .2s}' +
      '#lb-box.on{opacity:1}#lb-track{height:4px;background:rgba(79,193,173,.18)}#lb-bar{height:4px;width:0;background:linear-gradient(90deg,#2fa58f,#4fc1ad);box-shadow:0 0 6px rgba(79,193,173,.7);transition:width .25s linear}' +
      '#lb-txt{margin:6px auto 0;width:max-content;max-width:92vw;font:600 12px/1.4 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;color:#fff;background:rgba(20,24,28,.86);' +
      'padding:4px 10px;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lb-txt .p{color:#7fe0cf;margin-left:6px}#lb-txt.slow .p{color:#ffcf70}' +
      '#lb-sp{position:fixed;inset:0;z-index:2147483647;background:#fff;color:#111;overflow:auto;padding:16px;font:13px/1.5 sans-serif}#lb-sp table{border-collapse:collapse;width:100%}#lb-sp td,#lb-sp th{border:1px solid #ccc;padding:4px 6px;text-align:left}';
    document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'lb-box';
    box.innerHTML = '<div id="lb-track"><div id="lb-bar"></div></div><div id="lb-txt"></div>';
    document.body.appendChild(box);
    bar = document.getElementById('lb-bar'); txt = document.getElementById('lb-txt');
    return true;
  }
  function tick() {
    raf = 0;
    if (!runs.length) return;
    var now = Date.now();
    var vis = runs.filter(function (r) { return now - r.t0 >= MIN_SHOW; });
    if (!vis.length) { raf = requestAnimationFrame(tick); return; }
    if (!ensure()) { raf = requestAnimationFrame(tick); return; }
    clearTimeout(hideT);
    // いちばん遅く終わりそうなものに合わせる
    var r = vis.reduce(function (a, b) { return (b.t0 + b.exp) > (a.t0 + a.exp) ? b : a; });
    var el = now - r.t0, f = el / r.exp, p;
    if (f <= 1) p = 0.9 * (1 - Math.pow(1 - f, 1.6));            // はじめ速く、目安の時間で90％
    else p = 0.9 + 0.08 * (1 - Math.exp(-(el - r.exp) / (r.exp * 1.5)));   // 目安をすぎたら98％に向けてゆっくり
    r.p = Math.max(r.p || 0, p);
    bar.style.width = (r.p * 100).toFixed(1) + '%';
    var left = Math.ceil((r.exp - el) / 1000);
    var slow = el > r.exp * 1.3 && el > 2500;
    txt.className = slow ? 'slow' : '';
    txt.innerHTML = esc(r.label + (runs.length > 1 ? '（ほか' + (runs.length - 1) + '件）' : '')) +
      '<span class="p">' + Math.round(r.p * 100) + '％' + (slow ? '・時間がかかっています（電波か予約台帳が混んでいます）' : left > 0 ? '・あと約' + left + '秒' : '・もうすぐ') + '</span>';
    box.className = 'on';
    raf = requestAnimationFrame(tick);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function start(info) {
    var r = { t0: Date.now(), key: info.key, label: info.label, exp: expect(info.key, info.write), p: 0, done: false };
    runs.push(r);
    if (!raf) raf = requestAnimationFrame(tick);
    r.to = setTimeout(function () { end(r, false); }, 90000);
    return r;
  }
  function end(r, ok) {
    if (!r || r.done) return;
    r.done = true; clearTimeout(r.to);
    var ms = Date.now() - r.t0;
    if (ok) learn(r.key, ms);
    runs = runs.filter(function (x) { return x !== r; });
    if (!runs.length && box && box.className === 'on') {
      bar.style.width = '100%';
      txt.innerHTML = esc(ok ? (/保存/.test(r.label) ? '保存しました' : '読み込みました') : 'つながりませんでした') + '<span class="p">' + (ok ? '100％' : '') + '</span>';
      hideT = setTimeout(function () { box.className = ''; setTimeout(function () { if (!runs.length) bar.style.width = '0'; }, 250); }, ok ? 350 : 1500);
    }
  }

  // ===== 見張る：script タグ（JSONP） =====
  function watchScript(node) {
    try {
      if (!node || node.tagName !== 'SCRIPT' || !node.src || !GAS_RE.test(node.src) || node.__lb) return;
      node.__lb = 1;
      var r = start(parseKey(node.src));
      node.addEventListener('load', function () { end(r, true); });
      node.addEventListener('error', function () { end(r, false); });
    } catch (e) { /* アプリの動きは止めない */ }
  }
  ['appendChild', 'insertBefore'].forEach(function (fn) {
    var o = Node.prototype[fn];
    Node.prototype[fn] = function (node) { watchScript(node); return o.apply(this, arguments); };
  });
  // ===== 見張る：fetch =====
  if (window.fetch) {
    var f0 = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (!GAS_RE.test(url)) return f0.apply(this, arguments);
      var r = null;
      try { r = start(parseKey(url, init && typeof init.body === 'string' ? init.body : '')); } catch (e) { r = null; }
      var p = f0.apply(this, arguments);
      if (r) p.then(function () { end(r, true); }, function () { end(r, false); });
      return p;
    };
  }
  // ===== 見張る：google.script.run（Apps Script が出している画面：分析） =====
  function wrapRun() {
    try {
      if (!/googleusercontent\.com$|script\.google\.com$/.test(location.hostname)) return;   // Apps Script が出している画面だけ（GitHub の予約表は script タグで見張る）
      var g = window.google && window.google.script;
      if (!g || g.__lb) return;
      var d = Object.getOwnPropertyDescriptor(g, 'run');
      var get = d && d.get ? d.get.bind(g) : function () { return d.value; };
      var make = function (base, ok, ng) {
        return new Proxy(base, {
          get: function (t, prop) {
            if (prop === 'withSuccessHandler') return function (f) { return make(t.withSuccessHandler(function () { return f && f.apply(this, arguments); }), f, ng); };
            if (prop === 'withFailureHandler') return function (f) { return make(t.withFailureHandler(function () { return f && f.apply(this, arguments); }), ok, f); };
            if (prop === 'withUserObject') return function (o) { return make(t.withUserObject(o), ok, ng); };
            var v = t[prop];
            if (typeof v !== 'function') return v;
            return function () {
              var args = Array.prototype.slice.call(arguments);
              var k = String(prop), kind = typeof args[1] === 'string' && args[1].length < 20 ? args[1] : '';
              var r = start({ key: 'run:' + k + (kind ? ':' + kind : ''), write: WRITE_RE.test(k), label: WRITE_RE.test(k) ? '保存しています' : '読み込んでいます' });
              var rr = t.withSuccessHandler(function () { end(r, true); return ok && ok.apply(this, arguments); })
                .withFailureHandler(function () { end(r, false); return ng && ng.apply(this, arguments); });
              return rr[k].apply(rr, args);
            };
          }
        });
      };
      Object.defineProperty(g, 'run', { configurable: true, get: function () { return make(get(), null, null); } });
      g.__lb = true;
    } catch (e) { /* 見張らなくてよい */ }
  }
  wrapRun();
  document.addEventListener('DOMContentLoaded', wrapRun);

  // ===== 速くする：予約台帳のサーバーへの接続を先に始める =====
  ['https://script.google.com', 'https://script.googleusercontent.com'].forEach(function (h) {
    try {
      var l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; l.crossOrigin = 'anonymous';
      (document.head || document.documentElement).appendChild(l);
      var l2 = document.createElement('link'); l2.rel = 'dns-prefetch'; l2.href = h;
      (document.head || document.documentElement).appendChild(l2);
    } catch (e) { /* なくてよい */ }
  });

  // ===== #speed：この端末でのかかった時間の一覧 =====
  function speed() {
    if (!/#speed\b/.test(location.hash) || !document.body) return;
    var rows = Object.keys(T).map(function (k) { return [k, T[k]]; }).sort(function (a, b) { return b[1].avg - a[1].avg; });
    var d = document.createElement('div'); d.id = 'lb-sp';
    d.innerHTML = '<b>読み込みにかかった時間（この端末）</b>　<button id="lb-x">閉じる</button> <button id="lb-c">記録を消す</button><p>遅い順。平均は最近の回を重くした値（秒）。</p><table><tr><th>読み込み</th><th>平均</th><th>最後</th><th>いちばん遅い</th><th>回数</th></tr>' +
      rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + (r[1].avg / 1000).toFixed(1) + '</td><td>' + ((r[1].last || 0) / 1000).toFixed(1) + '</td><td>' + (r[1].max / 1000).toFixed(1) + '</td><td>' + r[1].n + '</td></tr>'; }).join('') + '</table>';
    document.body.appendChild(d);
    document.getElementById('lb-x').onclick = function () { d.remove(); history.replaceState(null, '', location.pathname + location.search); };
    document.getElementById('lb-c').onclick = function () { T = {}; try { localStorage.removeItem(STORE); } catch (e) { /* なし */ } d.remove(); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', speed); else speed();
  window.addEventListener('hashchange', speed);

  // ===== v1.1：下に引っ張っても読み込み直さない（戻るのはボタンだけ） =====
  try {
    var css = document.createElement('style');
    css.textContent = 'html,body{overscroll-behavior-y:none}#lb-back{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483646;' +
      'background:rgba(20,24,28,.9);color:#fff;font:600 14px/1.5 -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;padding:10px 16px;border-radius:12px;max-width:88vw;text-align:center;pointer-events:none;opacity:0;transition:opacity .2s}#lb-back.on{opacity:1}';
    (document.head || document.documentElement).appendChild(css);
  } catch (e) { /* なし */ }
  // 指の下で、上にスクロールできる場所（中の一覧・表など）があるか
  function canScrollUp(el) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.scrollTop > 0) {
        var oy = getComputedStyle(el).overflowY;
        if (oy === 'auto' || oy === 'scroll' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
      }
    }
    return false;
  }
  var ty = null, tx = 0, tEl = null;
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { ty = null; return; }
    ty = e.touches[0].clientY; tx = e.touches[0].clientX; tEl = e.target;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (ty === null || e.touches.length !== 1 || !e.cancelable) return;
    var dy = e.touches[0].clientY - ty, dx = e.touches[0].clientX - tx;
    if (dy <= 0 || Math.abs(dx) > dy) return;                       // 上へのスクロール・横のスワイプはそのまま
    var top = (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
    if (!top || canScrollUp(tEl)) return;                             // まだ上にスクロールできるときはそのまま
    e.preventDefault();                                              // いちばん上で下に引っ張った：読み込み直さない
  }, { passive: false });
  document.addEventListener('touchend', function () { ty = null; }, { passive: true });

  // 「戻る」で画面を出ない（経過の記録はアプリの中で「戻る」を使うので、しない）
  var toastT = 0, lastBack = 0;
  function backToast() {
    var t = document.getElementById('lb-back');
    if (!t && document.body) { t = document.createElement('div'); t.id = 'lb-back'; document.body.appendChild(t); }
    if (!t) return;
    t.textContent = '戻るときは、画面の「もどる」ボタンを押してください（もう一度「戻る」をすると閉じます）';
    t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 2200);
  }
  if (!/kiroku/.test(location.pathname) && !window.LB_NO_BACK_GUARD) {
    try {
      history.pushState({ lbGuard: 1 }, '');
      window.addEventListener('popstate', function (e) {
        if (e.state && e.state.lbGuard) return;                       // アプリの中の移動（#の切りかえなど）
        var now = Date.now();
        if (now - lastBack < 2000) { history.back(); return; }        // 2秒以内にもう一度：戻る（閉じる）
        lastBack = now;
        history.pushState({ lbGuard: 1 }, '');
        backToast();
      });
    } catch (e) { /* なし */ }
  }
})();
