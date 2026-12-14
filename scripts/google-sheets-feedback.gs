/**
 * Google 試算表（線上 Excel）免登入自動收件腳本
 * 使用方式：
 * 1. 在您的 Google Drive 新增一個「Google 試算表」
 * 2. 點上方選單「擴充功能」→「Apps Script」
 * 3. 清空預設程式碼，貼上這整段程式並儲存
 * 4. 點右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    - 執行身分：「我」
 *    - 誰可以存取：「所有人」（關鍵：這樣玩家不用登入 Google 帳號也能送出）
 * 5. 部署後複製「網頁應用程式網址」，貼到 src/feedback-config.js 的 SHEET_WEBHOOK_URL
 */
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['時間', '類型', '稱呼', '意見內容', '版本', '裝置']);
  }
  var data = {};
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    data = e.parameter || {};
  }
  sheet.appendRow([
    new Date(),
    data.type || '',
    data.name || '匿名訪客',
    data.message || '',
    data.version || '',
    data.device || ''
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
