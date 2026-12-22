# Design

## Context

目前 `styles.css` 已把顏色集中在 `:root` 變數（`--bg`、`--card`、`--text`、`--muted`、`--border`、`--primary`、`--primary-text`、`--danger`），元件規則都引用變數，因此深色模式只需覆寫變數即可，不必改動元件規則。需求見 proposal.md 與 `specs/theme-switching/spec.md`。

`app.js` 以 `STORAGE_KEY = 'openspec-todo-items'` 存待辦資料；主題偏好需用另一個鍵，避免互相影響。

## Goals / Non-Goals

**Goals:**
- 以最少改動完成切換、記憶、跟隨系統，並避免重整時閃白。
- 深色色彩的文字對比度 ≥ 4.5:1。

**Non-Goals:**
- 不提供「跟隨系統」第三選項按鈕；使用者一旦手動選擇就固定，沒有還原為自動的入口。
- 不做切換動畫、不做多組主題色。
- 不跨分頁同步主題。

## Decisions

1. **以 `<html data-theme="light|dark">` 屬性驅動，深色變數寫在 `:root[data-theme="dark"]`。**
   理由：只覆寫同名變數，其餘規則共用；比複製整份樣式或加 class 到各元件簡單。
   替代方案：只用 `@media (prefers-color-scheme: dark)`——無法支援手動覆蓋，捨棄。

2. **偏好存 localStorage，鍵為 `openspec-todo-theme`，值只有 `light` 或 `dark`。**
   讀到其他值或讀取失敗時視為「未選擇」。寫入失敗時忽略，仍套用當前切換（對應 spec 的「無法保存偏好」情境）。

3. **主題判斷順序：已保存的手動選擇 → `matchMedia('(prefers-color-scheme: dark)')`。**
   未手動選擇時監聽 matchMedia 的 `change` 事件即時更新；手動選擇後事件處理中直接忽略。

4. **在 `<head>` 內放一小段同步內嵌 script，於樣式載入前寫入 `data-theme`。**
   理由：`app.js` 在 body 尾端才執行，若只靠它會先渲染淺色再變深色（閃白）。內嵌 script 與 `app.js` 的判斷邏輯需保持一致（同一鍵、同一順序）；`app.js` 負責按鈕狀態與事件。
   替代方案：把 `app.js` 搬到 head 並 defer——仍會在首繪前不保證執行，捨棄。

5. **按鈕位置：`.app` 容器內標題列，標題在左、按鈕靠右（flex，`justify-content: space-between`）。**
   「右上角」解讀為卡片內標題列右側，而非視窗固定定位，這樣在手機寬度不會遮到內容。按鈕用原生 `<button>`，可見文字為「深色」／「淺色」（顯示點擊後會切換到的主題），不依賴外部圖示。
   無障礙名稱另以 `aria-label` 設為「切換主題，目前為淺色」或「切換主題，目前為深色」，於頁面載入與每次切換時都更新，讓螢幕閱讀器同時得知用途與目前主題。不使用 `aria-pressed`：這不是開關型按鈕，把狀態直接寫進名稱比「已按下」更不容易被誤解。
   取捨：名稱帶狀態時，切換後焦點仍在按鈕上，部分螢幕閱讀器不會自動重讀新名稱；此限制可接受，使用者再次聚焦即可讀到正確狀態。

6. **深色色票（待實作時以對比度驗算後定案）**：`--bg` 約 `#111827`、`--card` 約 `#1f2937`、`--text` 約 `#f3f4f6`、`--muted` 約 `#9ca3af`、`--border` 約 `#374151`、`--primary` 約 `#818cf8`（`--primary-text` 改為深色以維持對比）、`--danger` 約 `#f87171`。
   已完成項目用 `--muted`＋刪除線，需確認 `--muted` 在 `--card` 上 ≥ 4.5:1。

7. **補齊 `color-scheme`**：深色時設 `color-scheme: dark`，讓原生勾選框、捲軸隨之變深。

## Risks / Trade-offs

- [內嵌 script 與 `app.js` 邏輯重複，日後可能不一致] → 兩處都註明對應關係，並在驗證清單加入「重整不閃白」「手動選擇優先」的測試。
- [無法回到「跟隨系統」] → 已列為 Non-Goal；若日後需要，加一個「自動」選項即可，資料格式（缺值＝自動）已相容。
- [`--primary-text` 在兩主題不同，漏改會讓按鈕文字不可讀] → 列入對比度檢查任務，逐一檢查「新增」按鈕與選取中的篩選按鈕。
- [localStorage 被停用] → 以 try/catch 吞掉錯誤，不影響切換。
