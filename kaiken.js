/*
 * 会員証に「回数券（のこり回数）」を出す  kaiken.js  v1.0（2026-12-09）
 * kaiin.html の <script src="undou.js"></script> のすぐ下に、次の1行を足して使う：
 *   <script src="kaiken.js"></script>
 * 予約台帳（Code.gs v2.60 以降）に、LINEのログインの印（IDトークン）をつけて問い合わせる。回数券を買っていない方には何も出さない。
 * 見本（kaiin.html?demo=1）のときは、見本の回数券を出す。
 */
(function () {
  var C = window.CLINIC_CONFIG || {};
  var GAS = C.gasUrl || 'https://script.google.com/macros/s/AKfycbxzSuZtADnU2dx7UCerXzRdf3JAaXN06e51kO7iij-Ovj-8BKG8KPdpGnC5CqepxBTo/exec';
  var DEMO = new URLSearchParams(location.search).get('demo') === '1';
  var data = null, asked = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function html(t) {
    var dots = '';
    for (var i = 0; i < t.bought && i < 24; i++) dots += '<span class="' + (i < t.used ? 'on' : '') + '"></span>';
    var last = t.last ? esc(t.last.n) + '回券（' + esc(t.last.date) + ' ご購入）' : '';
    return '<section class="card" id="kaiken"><p class="h">回数券</p>' +
      (t.left > 0 ? '<p class="big">' + t.left + '<small>回のこり</small></p>' : '<p class="big" style="font-size:20px">使い切りました</p>') +
      '<p class="sub">' + (last ? last + '・' : '') + '使った回数 ' + t.used + '回／' + t.bought + '回</p>' +
      (t.bought ? '<div class="dots" aria-hidden="true">' + dots + '</div>' : '') +
      (t.left <= 1 ? '<p class="sub">' + (t.left ? 'のこり1回です。' : '') + '次の回数券は、受付でお申し付けください。</p>' : '') +
      '</section>';
  }

  /* 会員証が描かれたら、「次のご予約」（月額プランがあればそのあと）のすぐ下に入れる。描き直されたら入れ直す */
  function place() {
    var app = document.getElementById('app');
    if (!app || !data || !data.ticket || document.getElementById('kaiken')) return;
    var cards = app.querySelectorAll('section.card');
    var after = null;
    for (var i = 0; i < cards.length; i++) {
      var h = cards[i].querySelector('.h');
      var tx = h ? h.textContent : '';
      if (/次のご予約|来院日|月額プラン|プリペイド残高/.test(tx)) after = cards[i];
    }
    if (!after) return;
    after.insertAdjacentHTML('afterend', html(data.ticket));
  }

  function ask() {
    if (asked) return;
    var idt = '';
    try { idt = window.liff && window.liff.getIDToken ? (window.liff.getIDToken() || '') : ''; } catch (e) { idt = ''; }
    if (!idt) return;   // LINEのログインがまだ（会員証が描かれたあとにもう一度見る）
    asked = true;
    var cb = 'kaiken_cb_' + Date.now();
    var s = document.createElement('script');
    window[cb] = function (d) { try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); if (d && d.ok) { data = d; place(); } };
    s.onerror = function () { s.remove(); };
    s.src = GAS + '?action=tickets&idt=' + encodeURIComponent(idt) + '&callback=' + cb;
    document.body.appendChild(s);
  }

  function check() {
    var app = document.getElementById('app');
    if (!app || !app.querySelector('.mcard')) return;
    if (DEMO && !data) data = { ok: true, ticket: { left: 2, bought: 4, used: 2, last: { n: 4, date: '12月1日(火)' } } };
    if (data) place(); else ask();
  }
  function watch() {
    var app = document.getElementById('app');
    if (!app) return;
    new MutationObserver(check).observe(app, { childList: true, subtree: true });
    check();
    // 会員証がこのファイルより先に描かれたときや、LINEのログインがあとから終わったときのために、しばらく見直す
    var n = 0, t = setInterval(function () { check(); if (++n > 30 || (asked && data)) clearInterval(t); }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
