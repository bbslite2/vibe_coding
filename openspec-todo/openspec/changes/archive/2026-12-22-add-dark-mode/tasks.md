# Tasks

## 1. 深色色彩與樣式

- [x] 1.1 在 `styles.css` 新增 `:root[data-theme="dark"]`，覆寫全部色彩變數並設 `color-scheme: dark`；驗證：手動在 DevTools 對 `<html>` 加 `data-theme="dark"`，整頁變深色且無任何元件仍是淺色
- [x] 1.2 以對比度計算確認深色下 `--text`/`--card`、`--muted`/`--card`、`--danger`/`--bg`、`--primary-text`/`--primary` 皆 ≥ 4.5:1，必要時調整色票；驗證：把算出的對比值記在 `docs/checklists/dark-mode-checklist.md`
- [x] 1.3 檢查 `styles.css` 沒有寫死色碼（除變數定義外）；驗證：搜尋 `#` 色碼只出現在 `:root` 區塊

## 2. 切換按鈕與頁面結構

- [x] 2.1 在 `index.html` 把標題與新按鈕放進同一標題列，按鈕靠右，使用原生 `<button>` 並設初始 `aria-label`（「切換主題，目前為淺色」）；在 `styles.css` 加對應版面；驗證：390px 與桌面寬度下按鈕都在標題列右側、不換行遮擋，且 Playwright snapshot 顯示其角色為 button、名稱含「切換主題」
- [x] 2.2 在 `index.html` 的 `<head>` 加同步內嵌 script，依「已保存選擇 → 系統設定」寫入 `data-theme`，讀取失敗時當作未選擇；驗證：先在 localStorage 寫入 `dark` 後重整，首次繪製即為深色（無閃白）

## 3. 切換、記憶與跟隨系統

- [x] 3.1 在 `app.js` 實作切換：點擊在淺／深間切換、更新 `data-theme`、更新按鈕文字與 `aria-label`（「切換主題，目前為淺色／深色」）、寫入 `openspec-todo-theme`（寫入失敗以 try/catch 忽略）；驗證：點擊後頁面切換、重整後維持，且 snapshot 顯示按鈕名稱與新主題一致
- [x] 3.2 在 `app.js` 監聽 `prefers-color-scheme` 的 `change`，僅在未手動選擇時更新；驗證：用 Playwright 的 `emulate_media` 切換系統深淺色，未選擇時頁面跟隨，已選擇時不變
- [x] 3.3 確認 `app.js` 與 `<head>` 內嵌 script 使用同一個儲存鍵與判斷順序，並在兩處加繁體中文註解互相指引；驗證：搜尋 `openspec-todo-theme` 兩處一致
- [x] 3.4 確認頁面載入時按鈕的 `aria-label` 與實際主題一致（涵蓋「已儲存為深色」與「未選擇且系統為深色」兩種來源），並確認鍵盤 Tab 可聚焦、Enter 與空白鍵可啟動；驗證：用 Playwright snapshot 讀無障礙樹，兩種載入情境名稱皆為「切換主題，目前為深色」，鍵盤啟動後名稱變為「…目前為淺色」

## 4. 驗證與紀錄

- [x] 4.1 寫 `docs/checklists/dark-mode-checklist.md`，涵蓋 spec 全部情境（切換、記憶、跟隨系統、手動優先、儲存不可用、深色可讀、螢幕閱讀器辨識的 5 個情境、390px 版面、主控台無 error）；驗證：每個 spec 情境至少對應一條測項
- [x] 4.2 用 Playwright 逐項實測並勾選清單，深色下實際截圖檢查未完成／已完成／空清單／錯誤訊息／編輯中輸入框；驗證：清單全數勾選，失敗項已修正並重測
- [x] 4.3 在專案內補充說明（新增 localStorage 鍵 `openspec-todo-theme`）；驗證：說明文字存在且與程式一致

## Workflow follow-up

- 實作完成並驗證後，再依專案流程 archive 此 change。
