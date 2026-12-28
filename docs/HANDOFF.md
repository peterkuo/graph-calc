# graph-calc 交接紀錄

> **狀態：已有正式站與 origin/main，v003 本機修繕進度見文末**

## 目標與使用情境

- 產品名稱：**互動函數繪圖機 Graph Calc**（9 人陪審團公投榜 #052｜語言教育與數理考試）
- 對標：Desmos / GeoGebra Graphing
- 80/20 純淨核心：純前端 2D 顯式 `y = f(x)`、參數式 `(x(t), y(t))`、極座標 `r = f(θ)` 函數繪圖＋滑桿動畫＋交點／根／極值與定積分求值。
- 裝置優先：全裝置響應式（桌面 `1280×800` 雙欄繪圖桌、手機 `390×844` 上畫布下抽屜防誤觸分割＋放大畫布切換），零後端、免登入、零廣告、3 秒即開。

## 施工前查核與適用條件

- 查核日期：2026-12-26
- 已閱讀共用規範：`webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`design.md`、`languages.md`、`legal.md`、`docs/TASTE.md`。
- 地區分類：**(C) 可泛化工具**（不加 `data-region`），完整支援 18 語系 UI 與 18 語系目錄名稱。
- 發表階段：首版 **`v001 · Beta`**（`version.js` 維持 `const RELEASE = 'v001';`，頁首純文字顯示 `v001 · Beta by TaiOne`）。
- R053 分享歸類：互動／帶參數成果型工具 → 主頁頂列放置「分享」按鈕，輸出可讀公式摘要（含積分結果）與 `#g=` Base64url 狀態連結（R102）。
- R100 頂列減肥：語系與外觀主題選單收於「？」頂端，保護手機 `390×844` 首屏。
- R098／R099：`#toast` 採 Top Layer `popover="manual"`，刪除單列與全部清空提供 3.8～4.2 秒可點擊 Undo 復原。
- 不適用項目：無 Siri 捷徑需求（R035／R038 不適用）、無音訊防休眠需求（R020 通過）。
- 公開清單一行介紹建議草稿（供上線前或 GH 發布員確認）：
  - 繁中：「純離線 2D 顯式、參數與極座標函數繪圖機，支援動態滑桿、交點偵測與定積分填色求值。」
  - 英文：「Offline 2D explicit, parametric, and polar graphing calculator with animated sliders, intersections, and definite integrals.」

## 檔案分工、資料保存、版本與快取機制

- `index.html`：主頁面與 OG 標籤，無外部 CDN。
- `style.css`：無印風製圖紙設計 tokens（支援淺色／深色／跟隨系統），無 `@import` 或 `url()`，`prefers-reduced-motion` 相容，手機安全區留白（`--top-gap: clamp(40px, 5svh, 56px)`）。
- `math-engine.js`：零 `eval` / `new Function` 遞迴下降數學解析器、隱式乘法、自適應辛普森定積分、二分法求根／極值／交點、Richardson 導數、URL Hash Base64url 安全編解碼。
- `app.js`：Canvas 2D 高解析度繪圖、平移／雙指縮放／滾輪縮放、漸近線斷開處理、可拖曳積分端點 `a/b`、參數滑桿動畫、5 組範例、PNG 匯出、JSON 備份還原、18 語系切換、全域錯誤逃生出口。
- `locales.js`：完整 18 語系（含 `ar` RTL 與 `de` 長字）。
- `site.js`：獨立／瀏覽器快取隔離、`from=webApps` R037 判斷、播放／未存檔更新保護、GoatCounter 統計（限定 `/graph-calc/`）。
- `download.js` / `versions.js` / `sw.js`：Ctrl+S/⌘S 單檔下載、按需歷史版本、雙模式隔離 SW。
- `localStorage` 鍵：`graph-calc.state.v1`（含 `schemaVersion: 1`）、`graph-calc.language`、`graph-calc.theme`；所有讀寫包 `try/catch`，損毀 JSON 自動復原預設。

## 單檔離線版產生與驗收、授權和素材來源

- 離線單檔：`offline.html` 由 `node tools/prepare-preview.mjs`（呼叫 `tools/offline.mjs`）產生，內嵌 `math-engine.js`、`app.js`、`locales.js`、`style.css`、`version.js` 與 MIT `LICENSE`，保留 `feedback` 連結白名單，無統計／fetch／SW。
- 圖示：`tools/icons.mjs` 以純 Node zlib 抗鋸齒繪製（松綠製圖底色＋格線＋座標軸＋紙白正弦波＋陶土紅拋物線＋交點），產出 `icons/app-180.png`、`192.png`、`512.png`。
- 授權：MIT License（`© 2026 TaiOne`），零第三方套件與素材。詳見 [RIGHTS.md](RIGHTS.md)。

## 正式站瀏覽統計與目錄規格（待 GH 發布員辦理）

- 預期 GitHub 儲存庫：`peterkuo/graph-calc`（公開，`main` 根目錄啟用 Pages）
- 預期正式網址：`https://peterkuo.github.io/graph-calc/`
- GoatCounter 統計路徑：`/graph-calc/`（`https://taione.goatcounter.com/count`，排除本機、離線檔、參數與片段）
- `tools/directory-names.json`：已填妥 18 語系簡短名稱並通過驗證。
- **GH 發布員待辦**：單線排隊執行 `gh repo create peterkuo/graph-calc --public`（遵守 75s 節流）、推送 `main`、啟用 Pages、線上驗收後執行 `directory-queue` 投遞登錄公開 `webApps`。
- 共用 Local 測試清單：本對話已執行 `catalog.mjs --add graph-calc` 與 `--refresh` 登記。

## 本機預覽、測試與驗收指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果、待實測項目

- **JS 語法檢查**：`node --check`（`math-engine.js`、`app.js`、`locales.js`、`site.js`、`download.js`、`versions.js`、`sw.js`）全過。
- **靜態與規範驗證**：`node --test tools/verify.mjs` **19/19 PASS**（含 18 語系完整度、離線單檔一致性與 MIT、`feedback`/`moreApps` 白名單、`history.mjs` 隔離驗證、SW 雙模式快取隔離、GoatCounter `/graph-calc/` 隔離、`directory-names.json` 18 語系、孤兒控件檢查）。
- **穩定性快篩**：`node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs graph-calc` **0 error(s), 0 warn(s)**。
- **數學引擎單元檢驗**：顯式／隱式乘法／Unicode 符號、`-x^2` 優先權、DEG/RAD、參數式、極座標、滑桿、求根、交點、自適應辛普森定積分（`∫₀³ x² dx = 9`、`∫₀^π sin(x) dx = 2`）、絕對值、漸近線 `tan(π/2) = NaN`、URL Hash 編解碼 **11/11 PASS**。
- **無頭瀏覽器煙霧測試（Playwright / Chrome + Edge）**：
  - 桌面 `1280×800` 與手機 `390×844` 無水平溢位、無重複 `id`、無寫死根路徑、全可見控件 Hit-Test 無遮擋、手機按鈕觸控尺寸合規、0 `console.error` / `pageerror`。
  - 畫布繪圖驗證（`canvas_colors=25`、`offline_colors=25`）、定積分填色與數值（`∫₀^3.2 (sin(x)+1.2 − (0.15x²+0.3)) dx = 3.23989` 精確至小數第 5 位）、極座標玫瑰線動畫播放/暫停、數學按鍵輸入、清空與 Top Layer Undo 復原、損毀 `localStorage` 容錯復原。
  - `file://` 實開 `offline.html` 完整繪圖與積分計算通過。
  - 極端語系 `zh-TW`、`de`（長字）、`ar`（RTL `dir="rtl"`）於桌面與手機皆無爆版溢位。
  - 額外流程通過：`#g=` URL Hash 同頁 `hashchange` 與新分頁還原（測試時發現並補上 `hashchange` 監聽）、未定義參數 `m` 離焦自動產生滑桿、漸近線與利薩如範例切換、RAD/DEG 切換、語法錯誤友善提示。
  - 暫存驗證腳本 `_smoke_verify.py` 已刪除，工作區乾淨。
- **待實機驗證**：iOS Safari / 主畫面頂端安全區清晰度、雙指縮放手感、虛擬鍵盤與 `f(x)` 數學按鍵協作、Android Chrome 安裝與多份獨立性、線上 GoatCounter 入帳與 Pages 部署。

## 已知限制與下一步

- 首版紀錄為本機 `v001 · Beta`，尚未建倉與部署 GitHub Pages（**嚴守單線解耦，待 GH 發布員排隊發布**）。
- 數值求根／交點以二分法取樣，相切重根（偶數次不變號）偶爾需剛好落在取樣網格上才會偵測到；未來轉正打磨時可補極值距離判別與隱函數 `f(x,y)=0` marching squares。
- 轉正式版前須依規範通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T14:33:04.271Z
- **GitHub 儲存庫**：https://github.com/peterkuo/graph-calc（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/graph-calc/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs graph-calc --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 2 修繕紀錄（v002，2026-12-27）
- 補齊 R105 全域 `[hidden] { display: none !important; }`。
- 修正手機端（`< 860px`）版面配置：`.topbar` 單行與安全留白收斂（`95px → 63px`）、`.graph-stage` 調整為 `38%` 並把 `.canvas-controls` 浮動工具列從 2×4（高 191px 蓋右側曲線）改為貼底水平單列（高 44px，釋放曲線視野）。
- 擴充手機 `.expr-list` 可用高度（`197px → 305px`）並補 `scroll-padding-bottom: 16px`，徹底消除固定底列遮擋滑桿播放鈕（`play-btn: ok=true`, `slider-range: ok=true`）。
- 驗收：`tools/prepare-preview.mjs`（v002＋`offline.html`）、`tools/verify.mjs`（19/19 PASS）、`stability-lint.mjs graph-calc`（0 error / 0 warn）、`stability-smoke.mjs graph-calc`（8/8 gates PASS）。

## 2026-12-28 · v003 · 修繕交接

- [核心任務與測試範圍](../tools/test-profile.json)（R219、R220，Windows 測試依 R221）
- 函數繪圖機舊積分器在不連續端點以鄰值替代，達遞迴上限仍輸出數值。改成按區段獨立檢查收斂，無法確認時停填色及複製。空上下界保留為空，不代入零。以 1/x、1/x² 跨零、負向 x²、顯式 0 與雙向空白回歸。分頁整份覆寫改為穩定識別碼與逐欄基準比對，在鎖內重讀及偵測同源版本分岔，同欄衝突人工選擇。重放正反序、並行、兩頁新增與復原。橫向公式與圖形左右分欄，手機格線及吸附切換加強圖示對比。 專案煙霧測試直接使用 URL.href 載入單檔，實測 26 顆按鈕、受損儲存、德文與阿文及離線版。
- 保留 v002 歷史及原有語系，修復版僅本機提交。待獨立驗收通過後由發布員更新 Pages 與上架。
- verify 與回歸 25 項通過，strict lint 0 error / 0 warn，smoke 8/8。Chrome 1280×800、390×844 觸控模擬與單檔截圖，2.1 內評 94 分，零 P0／P1。
- R105、R110、R099、R053、R203 通過。首屏直接改式，切定積分改上下界，換向及複製各一鍵。雙端各十輪併發。24 組視窗含 844、932 橫向 44px 欄位與明暗主題，按鍵對比至少 12.93 比 1。P2 320 與 568 寬畫布工具列兩排局部遮線，可展開畫布。實機軟鍵盤另待確認。
