夠英語！GO ENGLISH!｜三頁串接網站＋學習成果蒐集

資料夾結構：
- index.html：網站首頁。
- story_time/index.html：故事時間頁。
- story_time/what-do-you-do-with-a-problem.html：電子繪本及總結性評量。
- google_apps_script/Code.gs：Google Apps Script 後端程式。
- google_apps_script/部署說明.txt：建立資料庫、部署及設定前端網址的步驟。

網站更新方式：
1. 解壓縮本 ZIP。
2. 將 go_english_connected_site 資料夾內的 index.html 與 story_time 資料夾內容放在 GitHub 專案根目錄（不要多包一層資料夾）。
3. 確認檔案結構後，由 Vercel 自動重新部署。

Google Apps Script 串接（必做設定）：
1. 依 google_apps_script/部署說明.txt，先建立 Google Apps Script 專案。
2. 執行 setupGoEnglish()，建立 Google 試算表及 Google Drive 資料夾。
3. 部署成網頁應用程式，取得 /exec 網址。
4. 將電子繪本 HTML 中 GOOGLE_APPS_SCRIPT_URL 的預留文字替換成部署網址，再更新 GitHub/Vercel。

注意：尚未填入 Apps Script /exec 網址前，網站不會將資料傳送到 Google。個資告知中的【】欄位也必須由學校填妥及確認後，才能正式使用。詳細說明及隱私風險請見 google_apps_script/部署說明.txt。
