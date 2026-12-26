# graph-calc 專案規則

此為獨立的 GitHub Pages 靜態 Web App（Top 100 #052｜互動函數繪圖機 Graph Calc）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新，再按順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。
- **版號與發表狀態**：首版採 `v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首純文字顯示 `v001 · Beta by TaiOne`，不可點擊、可選取複製）。待日後轉正移除 `Beta` 標記前，須通過 5 角色黑盒假人驗貨（Persona QA）。
- **地區分類**：屬 [languages.md](../webapp-kit/languages.md) 之 **(C) 可泛化工具**，不標記 `data-region`，支援全 18 語系 UI 與 18 語系公開目錄名稱。
- **預覽與驗證指令**：
  - `node tools/icons.mjs`（重新產生自訂 PNG 圖示，若日後改為手繪素材切勿覆蓋）
  - `node tools/prepare-preview.mjs`（準備版號並重建 `offline.html`）
  - `node --test tools/verify.mjs`（18 語系、離線單檔、SW、統計隔離、歷史、孤兒控件檢查）
  - `node tools/preview.mjs`（本機預覽）
- **發布規則**：遵守「新 App 首發 GH 單線解耦」規範；個別開發對話完成本機驗收與 `git commit`、登記 Local 清單並釋放鎖即可，統一由常駐窗口「GH 發布員」單線排隊建倉、推送、啟用 Pages 與投遞 `directory-queue`。後續日常改版推送於獲准後執行 `node tools/publish-app.mjs graph-calc --publish`。

## 本專案特有需求與設計邊界

- **純前端 80/20 核心**：支援顯式 `y = f(x)`、參數式 `(x(t), y(t))`、極座標 `r = f(θ)`、自動偵測參數滑桿與播放動畫、即時根／極值／交點偵測與座標複製、定積分填色（支援兩曲線圍成面積、淨面積、絕對面積、單曲線弧長與 x 軸拖曳 `a/b` 端點）、5 組開箱即用範例、PNG 匯出、一鍵 JSON 備份還原與 URL Hash 狀態分享。
- **安全性與離線紅線**：自行實作遞迴下降數學解析器 `math-engine.js`，嚴禁使用 `eval` / `new Function`；嚴禁任何外部執行期 CDN；`offline.html` 必保留意見回饋入口前綴並通過 `verify.mjs` 白名單檢查。
- **R053 分享二分**：屬帶參數／互動成果型工具，主頁頂列配置「分享」按鈕，輸出可讀公式摘要（含積分結果若啟用）與 `#g=` Base64url 狀態連結。
- **R100 頂列減肥與 R098/R099**：語系與外觀主題選單收於「？」說明視窗頂端，保護 `390×844` 手機首屏空間；全域 Toast 採 Top Layer `popover="manual"`；刪除單列與清空全部皆提供 3.8～4.2 秒可點擊 Undo 復原。
- **行動防誤觸**：畫布設 `touch-action: none` 處理單指平移、雙指縮放與端點拖曳；公式列表與畫布採垂直分區（手機）並附「放大畫布」全螢幕切換鍵，避免捲動列表誤觸平移圖形。
