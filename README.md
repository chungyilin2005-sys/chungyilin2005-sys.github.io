# chungyilin2005-sys.github.io
NoUploadWeb: Free, privacy-first browser web tools. 100% client-side processing with zero uploads.

這是 NoUploadWeb（https://nouploadweb.com）的首頁 repo。每個工具是自己的 repo，會自動出現在 `nouploadweb.com/<repo 名稱>/`。

## 這個 repo 裡有什麼

| 檔案 | 用途 |
| --- | --- |
| `tools.json` | 全站工具清單，首頁和每個工具頁尾的推薦都讀這一份 |
| `index.html` | 首頁，由 `scripts/build.mjs` 從 `tools.json` 產生，不要直接改 |
| `sitemap.xml` | 給 Google 的網址清單，也是 `scripts/build.mjs` 產生的 |
| `shared/nuw.js` | 每個工具頁尾載入的共用程式，畫出「你可能也會用」 |
| `shared/site.css` | 首頁、關於本站、隱私權政策共用的樣式 |
| `about/`、`privacy/` | 關於本站、隱私權政策 |
| `CNAME` | 自訂網域 nouploadweb.com，不要刪 |

## 上架新工具

1. 新工具自己的 repo 開 GitHub Pages（main 分支、根目錄），頁尾加上：

   ```html
   <div id="nuw-footer"><p style="text-align:center;font-size:14px;margin:32px 0 16px"><a href="https://nouploadweb.com/">更多免費小工具：NoUploadWeb 首頁</a></p></div>
   <script src="/shared/nuw.js" defer></script>
   ```

2. 在 `tools.json` 的 `tools` 加一筆（`id` 就是 repo 名稱）。改了某個工具時，把那一筆的 `updated` 改成當天日期（sitemap 的 lastmod 用它，Google 只在日期一直正確時才採用）。
   工具有其他分頁也要給 Google 收錄時，加上選填的 `pages`（檔名清單），會一起列進 sitemap。
3. 執行 `node scripts/build.mjs`，把 `tools.json`、`index.html`、`sitemap.xml` 一起 commit。

暫時下架：把那一筆的 `show` 改成 `false`，再跑一次 `node scripts/build.mjs`。

## 注意

- 不要開名叫 `shared`、`about`、`privacy` 的 repo，會蓋掉這裡的同名資料夾。
- 首頁不要註冊 Service Worker：放在根目錄的 Service Worker 會管到所有工具頁。
- 各工具的 localStorage 鍵名要用「工具 id:」開頭，全站共用的只有 `nuw:recent`（最近用過，只有工具 id 和時間）。
