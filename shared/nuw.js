/* NoUploadWeb 共用頁尾：每個工具頁尾的「你可能也會用」
 *
 * 用法：在工具頁最下方放
 *   <div id="nuw-footer"><a href="https://nouploadweb.com/">更多免費小工具：NoUploadWeb 首頁</a></div>
 *   <script src="/shared/nuw.js" defer></script>
 *
 * 這支程式會：
 * 1. 讀 /tools.json（首頁 repo 裡的工具清單）
 * 2. 在 #nuw-footer 畫出相關文章、3 個推薦工具，和全站共用連結（和 scripts/build.mjs 的 LINKS 一致）
 * 3. 在瀏覽器記一筆「最近用過」（nuw:recent，只有工具 id 和時間，不含任何內容）
 *
 * 規則：出錯或沒網路時什麼都不做，留下原本那行回首頁的連結，不能讓工具本身壞掉。
 * 不讀、不寫其他工具的資料。改了這個檔，所有工具一起生效，改完先在一兩個工具上看過。
 */
(function () {
  'use strict';
  var box = document.getElementById('nuw-footer');
  var id = (location.pathname.split('/')[1] || '').trim();

  function recordRecent(list) {
    try {
      var known = list.some(function (t) { return t.id === id && t.show; });
      if (!known) return;
      var KEY = 'nuw:recent';
      var arr = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!Array.isArray(arr)) arr = [];
      arr = arr.filter(function (r) { return r && r.id !== id; });
      arr.unshift({ id: id, t: Date.now() });
      localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 8)));
    } catch (e) { /* 瀏覽器不讓存就算了 */ }
  }

  // 依序：手挑的 related → 相同情境 → 同分類；不重複、不推薦自己
  function pick(list, me) {
    var shown = list.filter(function (t) { return t.show && t.id !== id; });
    var byId = {};
    shown.forEach(function (t) { byId[t.id] = t; });
    var out = [];
    function add(t) { if (t && out.indexOf(t) < 0 && out.length < 3) out.push(t); }
    if (me) {
      (me.related || []).forEach(function (r) { add(byId[r]); });
      shown.forEach(function (t) {
        if ((t.scenes || []).some(function (s) { return (me.scenes || []).indexOf(s) >= 0; })) add(t);
      });
      shown.forEach(function (t) { if (t.category === me.category) add(t); });
    }
    shown.forEach(add);
    return out;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function render(data) {
    var list = data.tools || [];
    var me = null;
    list.forEach(function (t) { if (t.id === id) me = t; });
    var recs = pick(list, me);

    var css = el('style');
    css.textContent =
      '.nuwf{max-width:720px;margin:40px auto 24px;padding:20px 16px 8px;border-top:1px solid rgba(127,127,127,.3);font-size:15px;line-height:1.6;text-align:left}' +
      '.nuwf h2{font-size:17px;margin:0 0 12px;font-weight:700}' +
      '.nuwf-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:0 0 16px;padding:0;list-style:none}' +
      '.nuwf-card{display:block;height:100%;box-sizing:border-box;padding:12px 14px;border:1px solid rgba(127,127,127,.35);border-radius:12px;color:inherit;text-decoration:none}' +
      '.nuwf-card:hover,.nuwf-card:focus-visible{border-color:currentColor}' +
      '.nuwf-card b{display:block;font-size:15px;margin-bottom:2px}' +
      '.nuwf-card span{display:block;font-size:13px;opacity:.75}' +
      '.nuwf-links{font-size:14px;margin:0 0 12px;opacity:.85}' +
      '.nuwf-arts{margin:0 0 16px;padding-left:1.2em}.nuwf-arts a{color:inherit}' +
      '.nuwf-links a{color:inherit}';

    var wrap = el('nav', 'nuwf');
    wrap.setAttribute('aria-label', 'NoUploadWeb 其他工具');
    if (recs.length) {
      wrap.appendChild(el('h2', '', '你可能也會用'));
      var ul = el('ul', 'nuwf-list');
      recs.forEach(function (t) {
        var li = el('li');
        var a = el('a', 'nuwf-card');
        a.href = '/' + t.id + '/';
        a.appendChild(el('b', '', t.name));
        a.appendChild(el('span', '', t.desc));
        li.appendChild(a);
        ul.appendChild(li);
      });
      wrap.appendChild(ul);
    }
    var arts = (data.articles || []).filter(function (a) { return (a.tools || []).indexOf(id) >= 0; });
    if (arts.length) {
      wrap.appendChild(el('h2', '', '相關文章'));
      var al = el('ul', 'nuwf-arts');
      arts.forEach(function (x) {
        var li = el('li'), a = el('a', '', x.title);
        a.href = '/articles/' + x.id + '/';
        li.appendChild(a);
        al.appendChild(li);
      });
      wrap.appendChild(al);
    }
    var p = el('p', 'nuwf-links');
    [['/', 'NoUploadWeb 首頁'], ['/articles/', '文章'], ['/guide/', '使用說明'], ['/about/', '關於本站'],
      ['/privacy/', '隱私權政策'], ['/contact/', '聯絡']].forEach(function (l, i) {
      if (i) p.appendChild(document.createTextNode('｜'));
      var a = el('a', '', l[1]);
      a.href = l[0];
      p.appendChild(a);
    });
    wrap.appendChild(p);

    box.textContent = '';
    box.appendChild(css);
    box.appendChild(wrap);
    recordRecent(list);
  }

  if (!box || !window.fetch) return;
  fetch('/tools.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () { /* 沒網路或讀不到清單：保留原本的回首頁連結 */ });
})();
