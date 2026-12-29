# CHI Design System — SPEC v2.0.0

> 唯一規範。本文件是 chi-system 的準則；數值只在 tokens/*.tokens.json，
> 設計理由只在 Token 的 `$description` 與本文件原則節，不另開文件。
> 舊版（47tsai/chi-system-old，HEAD 436f028）唯讀參考，不再改動。

## 0. 權威來源與優先級

本系統採「來源檔為權威、生成物為輸出」原則。生成物可用來驗證實際輸出，
但不得反向覆蓋來源檔；發現差異時，應修正來源並重新生成。

1. 本文件（系統原則、架構與公開契約）
2. `tokens/*.tokens.json`（Token 數值唯一來源）
3. `components/`、`templates/*.template.html`、`scripts/`（元件、模板與建置行為的唯一實作來源）
4. `sites/*.json`、`breakpoints.json`（站點與斷點設定來源）
5. 生成物（`dist/*`、`templates/base.html`、`preview/sites.json`），只供執行與驗證，不得手改
6. 文件中的示例、截圖與預覽畫面，只供說明，不覆蓋上述來源

不同領域的來源各自負責其範圍；若跨領域規則衝突，以本文件定義的契約為準，
並同步修正受影響的來源檔。新增元件仍遵循 draft → preview → stable；
`draft`／`preview` 永遠不覆蓋 `stable`。

## 1. 目的

建立一個範本，可以工業化地製作其他網站：核心是一樣的，再調整功能，
使網站可以有不同用途；所有網站打開都是一個樣，不會有不整齊、亂的問題。
header、footer、側邊欄、按鈕、所有元素在所有網站都要統一。
範圍不只現有六站，未來所有網站都要套用一樣標準。

判準：新站能不能只加一份設定檔就上線？不能，架構就是錯的。

## 2. 分層

Foundations（原則）→ Tokens（數值）→ Components（元件）→ Patterns／Templates（頁面殼）
→ Products／Sites（各站設定），橫跨全部的是 Tooling & Governance（生成、驗證、CI、版本）。
參考：GitHub Primer 的分層、GOV.UK 的元件規範（見 §11 參考來源）。

## 3. Token

- 三層：primitive → semantic → component。元件只讀 semantic／component，
  絕不讀 primitive、絕不寫 hex。參考：DTCG 2025.10、Material 3、Atlassian。
  `tokens/components.tokens.json` 的每個元件 Token 都必須被元件 CSS 實際使用；`tokens/semantic.tokens.json` 的每個 Semantic Token 都必須被元件 CSS 或元件 Token 別名使用；未使用的 Token 不得保留。
- 支援型別：color、dimension、duration、fontFamily、fontWeight、number、shadow、cubicBezier；number 必須是有限數值，duration 使用 ms 或 s，cubicBezier 使用 `cubic-bezier(x1, y1, x2, y2)`。
- 原始來源：tokens/*.tokens.json（DTCG 格式，`$value`／`$type` 必填，別名 `{…}`）。
  DTCG 是 Community Group Report，不是 W3C 正式標準，文件裡不稱它為「W3C 標準」。
  生成：scripts/build-tokens.mjs → dist/tokens.css（生成物，禁手改）。
- 品牌：每站識別色是 semantic `color.brand`，由 tokens/brands/<站>.tokens.json
  把 semantic 指到 primitive（只寫別名，不寫原始值）。六站定案值：
  chi #4A88FC、fg #FF9A00、merch #584CCC、nav #008CAD、h #FF61F6、status #8CDC47。品牌色只用於站點識別（Header／Sidebar 品牌標記），不取代共用語意 `color.accent`；連結、主要按鈕、焦點環與互動狀態使用依淺深主題調整的 Accent。品牌識別與操作色分離是刻意的 Token 契約。例外：nav、fg 兩站的 accent 全家跟品牌色走（由 tokens/brands/<站>.tokens.json 覆寫淺／深兩套），其餘站維持分離。fg 的文字 accent 用深橘 #8F5600 而非品牌色 #FF9A00，因 #FF9A00 對白僅 2.13:1；焦點環用 #B86E00，因 #FF9A00 對白 2.13:1 過不了非文字 3:1。
- 站點 CSS 不得定義 `--chi-*`：`--chi-*` 變數只由 chi-system 生成物（dist/tokens.css）定義；站點自己的變數一律用 `--<站點>-*` 前綴（例如 `--fg-*`、`--nav-*`）。站點 CSS 出現 `--chi-` 定義即違反 Token 契約，`scripts/check-site-tokens.mjs` 檢查失敗（見 §9）。引用 `var(--chi-*)` 不受此限。
- 語意色共用一組（Adobe Spectrum 900 階）：成功 #05834E／#099D59、
  異常 #9E6600／#BA7C00、錯誤 #D73220／#FC432E，淺深兩套，皆過 AA，
  永遠配文字或圖示，不只靠顏色。
- 斷點：768px（md，平板及以上）、1024px（lg，桌面及以上），只在
  breakpoints.json 定一次；CSS 與 JS 只用 min-width，不得用 max-width 反向寫法。
- 主題：key `chi-theme-mode`，三態 system／light／dark，預設跟隨系統；
  生效寫在 `data-chi-theme`。淺深兩套，乾淨實用。

## 4. 檔案職責

| 檔案 | 職責 | 禁止 |
|---|---|---|
| SPEC.md | 唯一規範 | 寫數值副本、寫修訂歷史 |
| tokens/*.tokens.json | 數值唯一來源 | 放元件名、站名、散文理由 |
| dist/*、templates/base.html、preview/sites.json | 生成物 | 手改 |
| components/<Name>/ | 元件唯一實作（.html／.css／.js，依元件需要） | 站名、原始色值、複製到站裡改 |
| sites/*.json | 站設定：id、名稱、網址、品牌、logo、描述、圖示；版式 `layout` 可選 `header`／`sidebar`，預設 `header` | 設計數值、未知欄位 |
| preview/index.html | 一個參數化預覽（?site=&theme=&layout=） | 每站一頁、示範區放真實內文 |

## 5. 範本規則（齊定案）

- 範本與示範頁不放任何真實內容：標題打「標題」、內文打「內文」、
  品牌寫「站名」／「副標」、導覽寫「連結一／連結二／連結三」。
- 頁尾跨站清單拿掉；fg 是獨立站，不需其他站連結。
- 模板只有一份：templates/base.html（由 base.template.html＋components 組裝）。
  版式由 `data-chi-layout` 一個屬性決定：header（預設）或 sidebar，不另開第二份。
- 新站起步：複製 base.html，填 `{{site.*}}`，填 `{{slots.*}}`，改 `data-chi-layout`，完成。

## 6. 元件合約

- Runtime 載入：Theme 與 Sidebar 必須在 `<head>` 中同步載入，且位於樣式表之前，確保首次繪製前套用主題與側欄收合狀態；Theme 先於 Sidebar。Tabs 與 Dialog 使用 `defer`，不可使用 `async`。
- Header：logo（本身就是首頁連結，不另設首頁按鍵）＋站名＋主題切換＋本站操作；
  導覽不進 header，放 header 下方獨立一列；沒有導覽的站省略整段。
  主題切換在 header 版式放 header，側邊欄版式放側邊欄底部。
- Footer：使用原生 footer landmark，提供站名＋版本識別；不放跨站連結。
- Sidebar：站設定 `layout: "sidebar"` 才使用側邊欄版式；適用門檻——本站導覽 ≥5 個頂層區段，或為動態分類；
  否則用 header＋副導覽列。收合開關在側邊欄頂列右側；收合 key 只有一個存放位置
  （引入 sidebar.js 的 `<script data-chi-sidebar-key>`），值
  `chi-<站點>-sidebar-collapsed`；手機版為抽屜，開關只在 <768px 顯示；抽屜關閉時須退出 Tab 順序並對輔助科技隱藏，開啟時限制 Tab 焦點於抽屜內，關閉後焦點返回觸發按鈕；公開 `bind()` 可重複呼叫，重複綁定不得增加事件監聽器。
  導覽連結寫法：`<a><span class="chi-sidebar__icon">…</span><span class="chi-sidebar__label">…</span></a>`。
- Button：primary／secondary／ghost／danger 四級 closed enum；
  一個操作情境至多一個 primary；不得自由傳 class。
- Icon：內嵌 SVG 圖示集（`components/icon/icon.js`＋`icon.css`），來源 Font Awesome Free 6.4.0
  （Icons: CC BY 4.0；`fa-brands fa-threads` 例外取自 6.4.2，見 icon.js 檔頭）。
  `chiIcon('fa-solid fa-star')` 回傳完整 inline `<svg viewBox="…" fill="currentColor" aria-hidden="true"><path d="…"/></svg>`
  字串，不依賴外部檔案、不依賴 sprite 路徑；viewBox 各圖示不同，原樣保留。
  未知名稱回傳 fallback（`fa-solid fa-triangle-exclamation`），不拋錯。
  裝飾圖示帶 `aria-hidden="true"`；有意義的圖示改用 `title`＋`role="img"`。
  尺寸預設 1em 跟隨文字，`--sm`／`--lg` 修飾沿用 Token 尺寸。
  側邊欄導覽寫法：`<a><span class="chi-sidebar__icon">chiIcon(…)</span><span class="chi-sidebar__label">…</span></a>`，
  圖示格固定 Token 尺寸，內層 svg 撐滿。
- Tabs：容器使用 `data-chi-tabs` 與 `role="tablist"`；每個 tab 使用原生 button、`role="tab"`、唯一 id、`aria-controls`、`aria-selected`、`tabindex`；panel 使用 `role="tabpanel"`、唯一 id、`aria-labelledby`。方向鍵循環切換、Home／End 移至首／末個可用 tab，選取時同步更新 panel hidden；disabled tab 略過。
- 其他元件（表單、Tabs、卡片、清單／表格、徽章、對話框、資料狀態）：
  樣式在 components/base/base.css，沿用舊版已核對的段落（見 §10 來源）。 HTML 語意範例集中於 `components/base/examples.html`，作為欄位關聯、Tabs、Card、List、Table、Badge、Dialog 與四種資料狀態的可驗證參考。
  錯誤欄位必須同時設定 `aria-invalid="true"`、`aria-describedby` 指向錯誤文字，並套用 `chi-field--error`。
  Dialog 使用原生 `<dialog class="chi-dialog">` 與 `showModal()`；必須以 `aria-labelledby` 關聯可見標題。
  開啟按鈕使用 `data-chi-dialog-open="dialog-id"`，關閉按鈕使用 `data-chi-dialog-close`；
  可選 `data-chi-dialog-initial-focus`、`autofocus` 與 `data-chi-dialog-backdrop-close`。
  Runtime 來源為 `components/dialog/dialog.js`，建置後輸出 `dist/dialog.js`；設定初始焦點並於 close 後返回觸發處；焦點限制、Escape 與背景 inert 由原生 modal dialog 提供。
  日期選擇、檔案上傳、滑桿等未列入基礎示例表的元件，使用前須另行定義。

## 6A. 進階版設計語言（v2.0.0，齊 2026-12-18 確認）

完整規格見 `docs/ADVANCED.md`。一句話：miHoYo 的科技感骨幹，裝上工具站的
密度紀律——深色網格底、巨大白字、站色點綴、菱形浮水印，內頁掃讀不讓步。
九個參考只借原則與手法，不複製官方素材、角色、logo、字體。

- 顏色職務：站色＝身分、選中態與點綴（深淺皆然，2026-12-18 齊指出
  status 深色標題青藍與 logo 綠雙主色後修正；淺藍 `#6FD3F2` 只剩無品牌
  時的深色預設），金＝只給關鍵數字，語意色＝狀態；職務不混用。
- 母題：40px 網格底、浮水印菱形 C（每頁最多一組、只在 hero）、小圓角按鈕
  （6px，齊 2026-12-27 定案 E，取代 v2.0.0 的切角形）、膠囊標籤、選中底線、
  圓角階梯 6（按鈕）／10／12／14／16／18、髮絲邊框。
- 漢堡選單齊調定版：三根等長細線、中間點綴色、無框、深色下拉大字加編號；
  miHoYo 白色抽屜版已否決，不得採用。
- 三種密度：展示／工具／數據（`data-chi-density="showcase|tool|data"`），
  只動字級階與間距；chi-auth 用克制版，chi 個人站只換 icon。
- canvas 色值為過 AA 微調：淺 `#F6F8FA`、深階梯整體壓暗（canvas `#141C24`、
  panel `#1A222B`、raised `#1B232C`），使語意色在面板上也 ≥4.5:1（規格原值
  canvas `#1E262E`＋半透明 panel 使語意色對 panel 僅約 4.0:1）。
- 主按鈕深淺皆用站色系（深色站色亮階底＋深字 `#14202A`，逐站對比
  ≥6.1:1）；淺藍底只剩無品牌預設。
  chi-auth 品牌色維持既有 `#175DDC`，不因進階版更動。

## 6B. 去 AI 味規則（齊 2026-12-29 定案，九站已套）

2026-12-29 九站逐站套用去 AI 味並上線後定案。核心不是加裝飾，而是密度
收緊、層級講清楚、拿掉假精緻與空泛排版，顏色只點在圖示與狀態，命名像
真產品不像範本。本節與 §6A／`docs/ADVANCED.md` 衝突時，以本節為準；
hero／eyebrow／display 元件保留相容，但站頁不得再用。

- 禁止英文大寫 eyebrow 標籤（如 PERSONAL NAVIGATOR、STATUS OVERVIEW）與
  解釋性副標；AI 味說明文案整段拿掉、不留精簡版（個人站文章除外，
  個人站照定案凍結未套本節）。
- 頁面大標題 24–28px 量級（手機可再小一階），不要巨型展示字；間距、列高、
  卡片 padding 密度收緊，不用鬆散排版撐場面。
- 卡片與搜尋框圓角 10px、邊框清楚、輕微陰影；按鈕維持 6px 小圓角定案；
  不要大藥丸按鈕、不要漸層按鈕。膠囊只給計數與小標籤。
- 導覽與分類圖示上色（保留圖示形狀，不用灰色一片）；計數膠囊用實際資料
  即時算，不寫死、不編數字；沒有計數概念的項目不硬加計數。
- 卡片不顯示冗餘描述句，改小類別／狀態標籤＋必要 metadata；搜尋仍可搜
  描述內容。拿掉假精緻編號（如 TXN-041 這類範本感編號）。
- 子分類與分頁用分段控制（segmented control），不用一排藥丸；「查看全部」
  用文字連結；分類標題不加彩色圖示底，只用小彩色圖示＋標題＋計數。
- 語意色與站識別色分離，狀態永遠配文字或圖示，不只靠顏色；側欄選取態用
  左側站色直線＋極淡底，不用全寬圓角選取框；漢堡選單無外框、三根等長
  細線、間距夠寬、線不粗、中間一根站色，與標題垂直置中對齊。
- 命名像真產品、不像範本（用實際功能名，不用 Overview 這類空泛名充數）；
  範本與示範頁不放真實內容的既有定案（§5）不變。
- 已套版本（2026-12-29）：nav v3.0.303.1、free-game v1.0.2、
  status v1.1.3、merch v2.0.61、h v0.1.1、SubsTracker v3.1.1、
  SMS v1.0.1、ChiGacha v1.0.8（v1.0.9 修復中）、chi-auth 克制版
  （只動視覺、不碰認證邏輯）；個人站 chi.qzz.io 凍結未套。
- 本節為規格文件修訂，不改 Token 數值與元件 API，不逼各站重釘；已套的站
  不受影響，新站與新頁面直接照本節做。

## 6C. 動效（齊 2026-12-29 看示範定案，nav 先試點）

只借概念、不導入外部動效庫：三種動效用共用 token 與 vanilla 寫法實作，
其他站等 nav 試點驗收後再逐站決定，不一次全套。

- Token：`motion.duration-fast/base/slow`（120／200／320ms）、
  `motion.duration-layout`（420ms，側欄展開／收合與主內容讓位）、
  `motion.duration-number`（640ms，數字逐位滾動）；曲線
  `motion.ease-out`（一般狀態變化）與 `motion.ease-spring`
  （輕微過衝回彈，只給按鈕／開關／分段控制／版面讓位，不做裝飾性彈跳）。
- 數字滾動：`components/motion/motion.js` 的 `ChiNumber.html(value, {label})`
  產生逐位欄位（千分位、tabular numbers、外層 aria-label 讀完整數字、欄位
  aria-hidden）；`ChiNumber.set(el, value)` 位數相同時只改 transform 滾到新值；
  `[data-chi-number]` 載入自動渲染。計數一律實際資料即時算，不寫死。
- 版面讓位：Sidebar 桌面收合／展開 transition width，主內容 flex 平滑讓位；
  共用 primitive `.chi-motion-layout` 給面板改寬類情境，`.chi-motion-fade`
  給一般狀態淡入淡出。
- 回彈：Button 維持 6px 小圓角，按下 scale 0.97、放開以 ease-spring 彈回；
  Switch 拇指與 Tabs／分段控制同曲線。disabled 不得有回彈。
- `prefers-reduced-motion: reduce` 時全部動效關閉，數字直接顯示格式化值，
  狀態切換本身不受影響。

## 7. 元件展示與使用文件

- `preview/components.html` 是可互動元件展示頁，必須覆蓋所有穩定元件與主要狀態，並可切換六品牌與淺／深主題。
- `docs/COMPONENTS.md` 是開發者使用指南，提供語意 HTML、Runtime 載入方式、鍵盤／ARIA 契約與驗收流程；`scripts/validate-component-contracts.mjs` 會檢查文件範例與 canonical HTML 的 ID／ARIA 關聯、表單標籤、Radio 群組、Tabs、Dialog、Table、Button closed enum，以及 Theme／Sidebar／Tabs／Dialog 公開 Runtime API 文件與實作一致；與本規範衝突時以本文件為準。
- 展示頁需在手機、平板、桌機驗證無非預期水平溢出；元件樣式必須來自正式 Token 與元件 CSS，不另建一套展示專用元件樣式。

## 8. 新增流程

狀態 draft → preview → stable，只有核心維護者能升 stable。

- 新元件：提案（問題、誰遇到、現有元件為何解不了、至少 2 站需要或 1 站＋可信第二用途）
  → 設計（只用 Token、列出全部狀態、響應式、鍵盤＋ARIA）→ preview（一站試用）
  → stable（程式＋文件＋驗收全部完成）。無文件＝未完成，無無障礙驗收＝不 stable。
  參考：GOV.UK 貢獻標準、Carbon 產品開發生命週期（皆縮小為一人維護版）。
- 新網站：加一份品牌檔（只寫別名）＋一份 sites/*.json，執行同一個建置目標；元件庫不動。
  建置器產生 dist/sites/<站>/index.html 共用殼起始頁，正式導覽、操作與內容由站點專案提供。
  CI：全部 semantic Token 可解析、對比檢查通過、假俗艷品牌測試通過。
  系統擁有 primitive＋semantic 合約；各站擁有自己的品牌檔與設定檔。
- 新 Token：只提角色、不提數值；角色至少在 2 站或 2 元件出現才加。
  廢棄用 `$deprecated` 標註替代品與移除版本，移除只在下一個 major。
- 新圖示：確認該圖示在 Font Awesome Free 6.4.0 存在（不存在時註明實際來源版本，
  如 `fa-brands fa-threads` 取自 6.4.2）；從 jsDelivr 下載對應
  `svgs/{solid,regular,brands}/*.svg`，原樣保留 viewBox 與單一 path，寫入
  `components/icon/icon.js` 的 ICONS map（key 沿用 Font Awesome class 寫法，
  如 `'fa-solid fa-star'`）；icon.css 不動（除非要新尺寸）；補
  `tests/icon.test.mjs` 的清單與抽查 viewBox；文件與 CHANGELOG 同步更新。
  圖示只增不改：已收錄圖示的 path 與 viewBox 不得擅自更換版本。

## 9. 驗收

CI 驗真的渲染依據，不是檔案在不在（舊系統三支腳本全綠仍是亂的）：

1. Token schema＋別名解析（每品牌全部 semantic 可解析）
2. Runtime 生成物與 components/ 來源逐位元一致（Theme／Sidebar／Tabs／Dialog／Icon）
3. 生成物一致（重跑生成，diff 必須為空；dist 只允許明確列出的生成資產）
4. 禁硬編碼（元件原始 CSS／模板來源出現未經 Token 管理的色值、尺寸、動效時間、透明度或字重即失敗；斷點由 breakpoints.json 管理；註解除外）
5. 網站設定 schema（欄位、型別、logo 檔案存在；預覽清單與 sites 一致）
6. 對比計算（每品牌×淺深色：一般文字 4.5:1、大字與非文字 UI 3:1）
7. 斷點一致（768／1024 在 JSON、CSS、JS 三處一致）
8. 站點輸出煙霧測試（每份站設定都產生完整 index.html；placeholder 全數填入、品牌與 Logo 路徑正確且都位於 dist 根目錄內、共用 CSS／JS 路徑存在）。另以臨時新增的兩個品牌／站設定執行新站整合測試，驗證只新增品牌 Token 與站設定即可產生預設 Header、指定 Sidebar 版式，且完整站點驗證通過；所有本機 CSS／JS／Logo 路徑須通過靜態 HTTP 200 與 MIME smoke test；Chrome 可用時另以 headless 桌機／手機載入六站並檢查 console；Chrome 可用時，另驗證元件展示頁六品牌 × 淺深主題 × 手機／平板／桌機共 36 組，檢查元件樣式、Runtime、表單互動與水平溢出；並以正式預覽殼驗證六品牌 × 淺深主題 × Header／Sidebar 版式共 24 組 Token 實際消費，檢查品牌識別線、共用操作 Accent、Footer 語意文字、主題色切換與 CSSOM 樣式規則；另以六品牌 × 淺深主題 × Header／Sidebar × 320／390／768／1024／1440px 五種視窗共 120 組幾何回歸，檢查殼層寬度、斷點、側欄寬度／定位、主內容置中、Footer 順序、水平溢出、按鈕與表單控制尺寸一致性及觸控目標；另以六品牌 × 淺深主題共 12 組實際驗證 Button、表單、Tabs、Card、List、Table 的 Hover／Active／Focus／Error／Disabled 狀態與語意 Token；並驗證 Checkbox／Radio／Switch 的 Checked／Disabled、Badge 語意色、Spinner／Skeleton、Empty／Error／Success 資料狀態，以及 Dialog Backdrop、焦點進入、關閉與焦點返回；並以真實鍵盤與 Chrome Accessibility Tree 驗證選擇控制角色／具名稱 Radio 群組、Readonly／Disabled／Invalid 公告、Live Region、Tab 順序與原生 Dialog Modal 背景隔離、Tab／Shift+Tab 邊界焦點；並驗證預設／減少動態偏好、Focus-visible CSS 合約與元件互動；另以 Chrome DevTools Protocol 注入真實 Tab、方向鍵、Home／End、Space、Escape 與滑鼠 backdrop 點擊，於六站桌機／手機共 12 組情境確認焦點落點、`:focus-visible`、Tabs disabled 略過／首末項移動與面板同步、Theme 鍵盤操作及標籤同步，以及 Dialog Escape／backdrop 關閉和焦點返回；另於六站手機版實際驗證 Sidebar 抽屜的 Tab／Shift+Tab 焦點循環、外部焦點回收與 Escape 關閉。 Chrome Accessibility Tree 與 DOM 稽核則覆蓋六站桌機／手機、淺色／深色共 24 組，檢查文件語言／標題、主要 Landmark、互動可存取名稱、表單標籤、圖片 alt、ARIA IDREF、重複 ID、aria-hidden 焦點安全，以及可見文字的實際前景／背景對比。另以元件表單瀏覽器測試覆蓋六站、五種視窗寬度（320／390／768／1024／1365px）及淺深主題共 60 組，實際檢查 Email 有效／錯誤狀態、欄位錯誤樣式、Select／Textarea 值、Checkbox／Radio 操作、按鈕送出表單、停用控制穩定性與表單控制項水平溢出；另以 Chrome DevTools Protocol 於六站桌機／手機共 12 組實際驗證 Tab 焦點順序、Select 方向鍵、Checkbox Space、Radio 方向鍵及 Enter 送出表單。此自動檢查是專案回歸門檻，不宣稱取代完整人工 WCAG／輔助科技測試。
9. 無障礙與視覺回歸分階段導入：v1.1 已加入 axe-core WCAG 2.0／2.1／2.2 A／AA 自動稽核，涵蓋六站 × 桌機／手機 × 淺／深主題共 24 組；並加入 Playwright Chromium／Firefox／WebKit 三引擎真實頁面互動測試，涵蓋六站頁面與元件展示頁，各三引擎 × 六站 × 桌機／手機共 72 組，另對展示頁真實操作 Tabs、Radio／Switch、表單送出與 Dialog 原生 Modal／焦點返回；站點三引擎 × 六站 × 桌機／手機 × 淺／深主題共 72 組，加展示頁三引擎 × 六站 × 桌機／手機 × 淺／深主題／Dialog 開啟狀態共 108 組，總計 180 組 axe-core WCAG 2.0／2.1／2.2 A／AA 稽核，全部零違規；CI 會安裝三種瀏覽器及系統依賴，將跨瀏覽器互動、跨引擎 axe-core 與既有 Chrome Accessibility Tree、DOM、鍵盤及實際文字對比檢查共同作為阻擋門檻。人工螢幕閱讀器驗收與逐像素截圖差異比對仍待後續評估，不以易受字型／作業系統影響的截圖雜訊作為阻擋條件。
10. 站點 Token 覆寫檢查（`scripts/check-site-tokens.mjs`）：掃描站點 CSS，出現 `--chi-` 自訂屬性定義即失敗；`--chi-*` 只能被引用（`var(--chi-*)`），不得被站點重新定義。掃描時排除站內釘版複製的 chi-system 目錄（`chi-system/`、`dist/`）與 `node_modules/`。另見 U6：有 accent 覆寫的品牌，其文字 accent 在 canvas／surface／surface-sunken／soft 四種底上皆須 ≥4.5:1，由 `scripts/validate.mjs` 與 token-consumption smoke 檢查。

## 10. 版本

SemVer。v1.0.0 是公開 API 宣告與 SemVer 承諾開始之時：
公開 API＝Token、元件 props／slots、站設定 schema、模板區塊；未列入的皆為內部。
廢棄放 minor、移除放下一個 major；破壞性變更只在 major。
站釘版用確切版本（或 Git Tag），回滾就是切回上一個 Tag 重建。
CHANGELOG.md 常備 Unreleased 區。發版節奏、釘版檢查（`scripts/check-pinned.mjs`）與各站重釘流程見 docs/RELEASE.md；Unreleased 累積到一段落就打 patch／minor tag，判斷標準見該文件。參考：GOV.UK Frontend 版本政策。

## 11. 來源（搬用與參考，皆註明）

舊版搬用（chi-system-old，HEAD 436f028；皆為全量盤點核對過沒問題的部分）：
- Token 全部數值（六站識別色、語意色、字級、間距、圓角、陰影、版面尺寸）
  → tokens/*.tokens.json。為什麼沒問題：數值本身皆過 AA、與舊盤點實算一致。
- logo/ 全部 16 檔 → logo/。為什麼沒問題：站點 ID 命名已定案、檔案完整。
- theme.js → components/theme/theme.js → dist/theme.js。三態邏輯已驗證；dist 由建置器生成。
- sidebar.js → components/sidebar/sidebar.js → dist/sidebar.js。收合／抽屜／焦點邏輯已驗證；
  key 只剩 `<script>` 一個來源（舊報告 A06）、拿掉底部列 variant（舊報告 U01）。
- components.css 第 1–56、161–719 行 → components/base/base.css。
  為什麼沒問題：全部只引 Token；後續 Token 化與無障礙修正以目前來源檔為準。
  按鈕段未搬：v2 button.css 已按 component token 重寫。
- breakpoints.json、sites.json 的站資料 → breakpoints.json、sites/*.json。
  為什麼沒問題：斷點與站資料皆已定案；改動：sites 從一個寫死六站的陣列改為每站一檔。

別人做法參考（只抄架構，不抄數值；詳見研究報告）：
- GitHub Primer：分層架構、元件分層。
- USWDS：Token 管理。GOV.UK：元件規範、貢獻標準、SemVer 版本政策。
- SGDS：Token 命名與多主題。DTCG 2025.10：Token 格式（三層）。
- DWP：變更與貢獻流程。Carbon：draft→preview→stable 生命週期。
- 研究報告：~/workspace/research_notes/chi-system-design-systems-research-20261109-1329/report.md

## 12. 執行順序

1. 本文件齊審閱通過（v1.0.0 已按此版實作，見 CHANGELOG.md）
2. 最小核心實作，本地驗證全過
3. 推 main、Tag v1.0.0、遠端回讀核對
4. 試點遷移一站，成功後逐站推；不一次六站全上