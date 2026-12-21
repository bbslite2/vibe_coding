# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Vibe coding 課程的專案資料夾，目前內容是一個純前端的待辦清單 App（根目錄的 `index.html`、`styles.css`、`app.js`）。版本紀錄見 `CHANGELOG.md`。

## 溝通
- 一律使用繁體中文回覆；程式碼、指令與檔名維持原文。程式碼註解也用繁體中文。

## 環境
- Windows 11，主要使用 PowerShell 5.1（不支援 `&&`，請用 `; if ($?) { ... }`）。
- 已安裝 Git、Node.js / npm、Python 3.11、uv。未安裝 GitHub CLI（`gh`）。
- `git push` 在 `.claude/settings.json` 設為需確認；遠端為 `origin`（GitHub，分支 `main`）。

## 指令
- 沒有建置、lint 或單元測試流程，也沒有 `package.json`（刻意不建立）。
- 執行：在專案根目錄跑 `python -m http.server 8765`，開 `http://localhost:8765/index.html`。結束時只關閉自己啟動的程序。
- 驗證靠瀏覽器：專案的 `.mcp.json` 已設定 Playwright MCP。開發網頁功能時走 `checklist-playwright-dev` skill：先在 `docs/checklists/<功能>-checklist.md` 寫可勾選的測試清單，開發後用 Playwright 逐項實測並勾選。

## 技術限制（來自 `.github/copilot-instructions.md`）
- 只用 HTML、CSS、原生 JavaScript；不引入框架或套件、不用外部 CDN，必須能離線運作。
- 檔案結構固定為根目錄 `index.html`、`styles.css`、`app.js`，不要新增其他程式檔。
- 變數與函式用英文 camelCase；用 `const` / `let`，不用 `var`；建立 DOM 用 `createElement` / `textContent`，不用 `innerHTML` 組字串。
- CSS 顏色一律用 `:root` 的 CSS 變數，不寫死色碼。
- 改動前先條列要改的檔案與內容、等使用者確認；一次只處理一件事，不順手重構；改完說明如何在瀏覽器驗證。

## 架構
- **資料與渲染（`app.js`）**：狀態只有模組層級的 `todos`（`{id, text, completed}` 陣列）與 `currentFilter`。所有異動（新增、勾選、刪除、切換篩選）都走「改狀態 → `saveTodos()` → `renderTodos()`」，`renderTodos()` 每次清空 `#todo-list` 後整份重建，所以事件處理函式持有的舊 DOM 元素在重繪後即失效。
- **篩選**：`FILTERS` 物件同時定義各篩選的判斷函式與「清單為空」提示文字。篩選只存在記憶體，重整後回到「全部」。底部「未完成：N 項」永遠以整份 `todos` 計算，不受篩選影響。
- **主題（跨 `index.html` 與 `app.js`）**：`<head>` 內的內嵌 script 在樣式載入前先決定主題並寫入 `<html data-theme>`，避免重整時閃白；`app.js` 的 `applyTheme()` 再同步按鈕圖示與文字。優先序為 localStorage 的手動選擇，其次是系統 `prefers-color-scheme`（未手動選擇時會即時跟隨系統變化）。兩處的 localStorage 鍵與判斷邏輯要保持一致。
- **樣式（`styles.css`）**：深色模式只在 `:root[data-theme="dark"]` 覆寫與 `:root` 同名的變數，其餘規則共用；新增顏色時兩處都要補變數。
- **localStorage 鍵**：待辦資料 `vibe-coding-todos`、主題 `vibe-coding-theme`。讀取失敗或格式不符時以空資料繼續運作並在 `#message` 顯示錯誤。

## 工作方式
- 先做出能執行的最小版本，再逐步增加功能。
- 完成前實際執行或測試，並如實說明結果。
- 較大的功能可依序使用已安裝的 skills：`grill-me`、`to-spec`、`to-tickets`、`safe-tdd`、`interrogate-review`。

## 安全
- 金鑰與密碼只放在 `.env`，不要寫進程式碼或提交到 Git。
