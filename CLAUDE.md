# vibe_coding

Vibe coding 課程的專案資料夾。技術棧尚未決定；確定後請在此補上安裝、執行與測試指令。

## 溝通
- 一律使用繁體中文回覆；程式碼、指令與檔名維持原文。

## 環境
- Windows 11，主要使用 PowerShell 5.1（不支援 `&&`，請用 `; if ($?) { ... }`）。
- 已安裝 Git、Node.js / npm、Python 3.11、uv。未安裝 GitHub CLI（`gh`）。

## 工作方式
- 先做出能執行的最小版本，再逐步增加功能。
- 完成前實際執行或測試，並如實說明結果。
- 較大的功能可依序使用已安裝的 skills：`grill-me`、`to-spec`、`to-tickets`、`safe-tdd`、`interrogate-review`。

## 安全
- 金鑰與密碼只放在 `.env`，不要寫進程式碼或提交到 Git。
