// 從 tools.json 產生首頁 index.html、文章列表 articles/index.html 和 sitemap.xml，
// 並更新各靜態頁的共用頁尾、聯絡頁的表單按鈕
//
// 用法（在這個 repo 的最外層資料夾執行）：
//   node scripts/build.mjs
//
// 為什麼要產生而不是讓首頁用 JavaScript 讀清單：
// Google 最穩定認得的是一打開就寫在 HTML 裡的連結，所以首頁的工具卡片要是靜態的。
// 改了 tools.json 之後一定要跑一次這支程式，再把 index.html、sitemap.xml 一起 commit。

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const data = JSON.parse(readFileSync('tools.json', 'utf8'));
const { site, categories, scenes } = data;
const tools = data.tools.filter((t) => t.show);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const card = (t) => `      <li><a class="card" href="/${esc(t.id)}/" data-id="${esc(t.id)}" data-scenes="${esc((t.scenes || []).join(' '))}">
        <b>${esc(t.name)}</b>
        <span class="d">${esc(t.desc)}</span>
        <span class="tags">${(t.tags || []).map((g) => `<span class="tag">${esc(g)}</span>`).join('')}</span>
      </a></li>`;

const catSections = categories
  .map((c) => {
    const list = tools.filter((t) => t.category === c.id);
    if (!list.length) return '';
    return `  <section class="cat" data-cat="${esc(c.id)}">
    <h2>${esc(c.name)}</h2>
    <ul class="grid">
${list.map(card).join('\n')}
    </ul>
  </section>`;
  })
  .filter(Boolean)
  .join('\n\n');

// 全站共用頁尾（工具頁的版本在 shared/nuw.js，連結要一致）
const LINKS = [['/', '首頁'], ['/articles/', '文章'], ['/guide/', '使用說明'], ['/about/', '關於本站'], ['/privacy/', '隱私權政策'], ['/contact/', '聯絡']];
const footer = `  <footer class="site">
    <nav>
${LINKS.map(([u, t]) => `      <a href="${u}">${t}</a>`).join('\n')}
    </nav>
  </footer>`;

const articles = data.articles || [];
const articleList = `    <ul class="grid">
${articles.map((a) => `      <li><a class="card" href="/articles/${esc(a.id)}/">
        <b>${esc(a.title)}</b>
        <span class="d">${esc(a.desc)}</span>
      </a></li>`).join('\n')}
    </ul>`;

// 只顯示至少有一個工具的情境
const usedScenes = scenes.filter((s) => tools.some((t) => (t.scenes || []).includes(s.id)));
const sceneButtons = usedScenes
  .map((s) => `<button type="button" data-scene="${esc(s.id)}" aria-pressed="false">${esc(s.name)}</button>`)
  .join('\n      ');

// 給「你最近用過」用的對照表（只有 id、名稱、說明）
const mini = Object.fromEntries(tools.map((t) => [t.id, { name: t.name, desc: t.desc }]));

const html = `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1526421072279786" crossorigin="anonymous"></script>
<title>${esc(site.name)}｜免費、免註冊、資料不上傳的網頁小工具</title>
<meta name="description" content="${esc(site.name)} 收集免費的網頁小工具：購物清單、運動計時、語言練習、冥想與經典讀誦。免註冊、免下載，所有資料只存在你自己的瀏覽器，不會上傳。">
<link rel="canonical" href="${esc(site.url)}/">
<meta property="og:title" content="${esc(site.name)}">
<meta property="og:description" content="${esc(site.tagline)}">
<meta property="og:url" content="${esc(site.url)}/">
<meta property="og:type" content="website">
<meta property="og:image" content="${esc(site.url)}/icons/icon-512.png">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/icons/favicon-48.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="stylesheet" href="/shared/site.css">
<script type="application/ld+json">
${JSON.stringify({"@context":"https://schema.org","@type":"WebSite",name:site.name,alternateName:["nouploadweb.com"],url:site.url+"/",inLanguage:"zh-Hant-TW",description:site.tagline})}
</script>
</head>
<body>
<!-- 這個檔案由 scripts/build.mjs 從 tools.json 產生，請不要直接修改，改 tools.json 後重跑 node scripts/build.mjs -->
<div class="wrap">
  <header class="top">
    <h1 class="brand"><a href="/">${esc(site.name)}</a></h1>
    <p class="tagline">${esc(site.tagline)}</p>
  </header>

  <section id="recent" hidden>
    <h2>你最近用過</h2>
    <ul class="grid" id="recentList"></ul>
  </section>

  <section id="sceneBox">
    <h2>今天想做什麼？</h2>
    <p class="sub">點一下，只看適合的工具；再點一次回到全部。</p>
    <div class="scenes">
      ${sceneButtons}
    </div>
  </section>

${catSections}

  <section id="articles">
    <h2>文章</h2>
${articleList}
  </section>

${footer}
</div>
<script>
(function () {
  var TOOLS = ${JSON.stringify(mini)};
  // 你最近用過：工具頁尾的 /shared/nuw.js 會記下 nuw:recent（只有工具 id 和時間）
  try {
    var rec = JSON.parse(localStorage.getItem('nuw:recent') || '[]').filter(function (r) { return r && TOOLS[r.id]; }).slice(0, 4);
    if (rec.length) {
      var ul = document.getElementById('recentList');
      rec.forEach(function (r) {
        var t = TOOLS[r.id], li = document.createElement('li'), a = document.createElement('a');
        a.className = 'card'; a.href = '/' + r.id + '/';
        var b = document.createElement('b'); b.textContent = t.name;
        var d = document.createElement('span'); d.className = 'd'; d.textContent = t.desc;
        a.appendChild(b); a.appendChild(d); li.appendChild(a); ul.appendChild(li);
      });
      document.getElementById('recent').hidden = false;
    }
  } catch (e) {}
  // 今天想做什麼：依情境篩選卡片
  var btns = document.querySelectorAll('.scenes button');
  function apply(scene) {
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.scene === scene)); });
    document.querySelectorAll('.cat').forEach(function (sec) {
      var any = false;
      sec.querySelectorAll('.card').forEach(function (c) {
        var ok = !scene || c.dataset.scenes.split(' ').indexOf(scene) >= 0;
        c.parentNode.hidden = !ok; if (ok) any = true;
      });
      sec.hidden = !any;
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () { apply(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.scene); });
  });
})();
</script>
</body>
</html>
`;

writeFileSync('index.html', html);

// 文章列表
const listHtml = `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1526421072279786" crossorigin="anonymous"></script>
<title>文章｜${esc(site.name)}</title>
<meta name="description" content="學測英文、國中地理、攝影入門和繁簡用語的整理文章，每篇都附可以動手練習的工具。">
<link rel="canonical" href="${esc(site.url)}/articles/">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="/icons/favicon-48.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="stylesheet" href="/shared/site.css">
</head>
<body>
<!-- 這個檔案由 scripts/build.mjs 產生，請不要直接修改 -->
<div class="wrap">
  <header class="top">
    <p class="brand"><a href="/">${esc(site.name)}</a></p>
  </header>
  <section>
    <h1>文章</h1>
    <p>整理做工具時用到的資料和方法。讀完可以直接打開對應的工具練習。</p>
${articleList}
  </section>
${footer}
</div>
</body>
</html>
`;
writeFileSync('articles/index.html', listHtml);

// 靜態頁：換掉標記之間的內容
const fill = (file, name, content) => {
  const src = readFileSync(file, 'utf8');
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(src)) throw new Error(`${file} 找不到 ${name} 標記`);
  writeFileSync(file, src.replace(re, (_, a, b) => `${a}\n${content}\n${b}`));
};
const staticPages = ['about', 'privacy', 'contact', 'guide', ...articles.map((a) => `articles/${a.id}`)];
for (const p of staticPages) {
  if (!existsSync(`${p}/index.html`)) throw new Error(`少了 ${p}/index.html`);
  fill(`${p}/index.html`, 'site-footer', footer);
}

// 聯絡頁：表單連結填在 tools.json 的 site.contactForm
fill('contact/index.html', 'contact-form', site.contactForm
  ? `    <p><a class="button" href="${esc(site.contactForm)}" target="_blank" rel="noopener">填寫聯絡表單</a></p>
    <p class="sub">表單由 Google 提供，會在新分頁開啟。</p>`
  : `    <p class="todo">【待填】Google 表單連結：請填在 tools.json 的 contactForm，再執行 node scripts/build.mjs</p>`);
if (!site.contactForm) console.warn('⚠ 聯絡表單連結還沒填（tools.json 的 site.contactForm），上線前請補上');

// lastmod 只用 tools.json 裡手動維護的日期（updated），改了工具或頁面就要更新那一筆的日期
const urls = [
  ...['/', '/about/', '/privacy/', '/contact/', '/guide/', '/articles/'].map((u) => [u, site.updated]),
  ...articles.map((a) => [`/articles/${a.id}/`, a.updated]),
  // pages：工具首頁以外，也要讓 Google 收錄的分頁（選填）
  ...tools.flatMap((t) => ['', ...(t.pages || [])].map((p) => [`/${t.id}/${p}`, t.updated || t.added])),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d]) => `  <url><loc>${site.url}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
writeFileSync('sitemap.xml', sitemap);

console.log(`index.html：${tools.length} 個工具、${usedScenes.length} 個情境；sitemap.xml：${urls.length} 個網址`);
