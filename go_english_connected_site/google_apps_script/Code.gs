/**
 * GO ENGLISH! assessment collector
 * Run setupGoEnglish() once as the teacher/administrator before deployment.
 * The function creates a private Google Drive folder and a Google Spreadsheet.
 */
function setupGoEnglish() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty('GO_ENGLISH_SPREADSHEET_ID');
  let folderId = props.getProperty('GO_ENGLISH_FOLDER_ID');

  if (!spreadsheetId || !folderId) {
    const folder = DriveApp.createFolder('GO ENGLISH 學習成果與口說錄音');
    const recordings = folder.createFolder('口說錄音檔');
    const ss = SpreadsheetApp.create('GO ENGLISH 學習成果紀錄');
    DriveApp.getFileById(ss.getId()).moveTo(folder);
    const sheet = ss.getSheets()[0];
    sheet.setName('學習成果');
    sheet.appendRow([
      '送出時間', '學生姓名', '評量日期', '聽力得分', '閱讀得分', '字彙得分',
      '客觀題總分', '滿分', '作答明細(JSON)', '英文寫作內容',
      '口說是否錄音', '口說錄音檔連結', '錄音 MIME 類型',
      '同意狀態', '同意時間', '同意聲明版本'
    ]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 16).setFontWeight('bold');
    props.setProperties({
      GO_ENGLISH_SPREADSHEET_ID: ss.getId(),
      GO_ENGLISH_FOLDER_ID: folder.getId(),
      GO_ENGLISH_RECORDINGS_FOLDER_ID: recordings.getId()
    }, true);
    spreadsheetId = ss.getId();
    folderId = folder.getId();
  }

  const ssUrl = SpreadsheetApp.openById(spreadsheetId).getUrl();
  const folderUrl = DriveApp.getFolderById(folderId).getUrl();
  Logger.log('試算表：' + ssUrl);
  Logger.log('Drive 資料夾：' + folderUrl);
  return { spreadsheetUrl: ssUrl, driveFolderUrl: folderUrl };
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('沒有收到資料內容');
    }

    const data = JSON.parse(e.postData.contents);
    if (data.project !== 'GO ENGLISH!' || data.schemaVersion !== '1.0') {
      throw new Error('資料格式不正確');
    }
    if (!data.consent || data.consent.accepted !== true || !data.consent.acceptedAt) {
      throw new Error('缺少有效的同意紀錄');
    }
    const studentName = String(data.studentName || '').trim().slice(0, 30);
    if (!studentName) throw new Error('學生姓名不可空白');

    const props = PropertiesService.getScriptProperties();
    const spreadsheetId = props.getProperty('GO_ENGLISH_SPREADSHEET_ID');
    const recordingsFolderId = props.getProperty('GO_ENGLISH_RECORDINGS_FOLDER_ID');
    if (!spreadsheetId || !recordingsFolderId) {
      throw new Error('尚未初始化資料庫，請先執行 setupGoEnglish()');
    }

    let audioUrl = '';
    let audioMime = '';
    if (data.audio && data.audio.dataUrl) {
      const match = String(data.audio.dataUrl).match(/^data:([^;]+);base64,([\s\S]+)$/);
      if (!match) throw new Error('錄音檔格式不正確');
      audioMime = match[1];
      const bytes = Utilities.base64Decode(match[2]);
      if (bytes.length > 8 * 1024 * 1024) throw new Error('錄音檔超過 8 MB 上限');
      const safeName = studentName.replace(/[\\/:*?"<>|]/g, '_');
      const extension = audioMime.indexOf('ogg') >= 0 ? 'ogg' :
                        audioMime.indexOf('mp4') >= 0 ? 'm4a' : 'webm';
      const fileName = safeName + '_speaking_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss') + '.' + extension;
      const blob = Utilities.newBlob(bytes, audioMime, fileName);
      const file = DriveApp.getFolderById(recordingsFolderId).createFile(blob);
      // File inherits the Drive folder's access policy; do not make student recordings public.
      audioUrl = file.getUrl();
    }

    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName('學習成果') || ss.getSheets()[0];
    const sections = Array.isArray(data.sections) ? data.sections : [];
    const scoreFor = name => {
      const item = sections.find(x => x.section === name);
      return item ? Number(item.score || 0) : 0;
    };
    const details = sections.map(x => ({
      section: String(x.section || ''), score: Number(x.score || 0),
      maxScore: Number(x.maxScore || 0), answers: x.answers || []
    }));

    sheet.appendRow([
      new Date(), studentName, String(data.assessmentDate || ''),
      scoreFor('Listening'), scoreFor('Reading'), scoreFor('Vocabulary'),
      Number(data.totalScore || 0), Number(data.maxScore || 6),
      JSON.stringify(details), String(data.writing || ''),
      data.speaking && data.speaking.recorded ? '是' : '否', audioUrl, audioMime,
      '同意', String(data.consent.acceptedAt || ''), String(data.consent.consentVersion || '')
    ]);

    return jsonOutput({ ok: true, message: '資料已寫入', audioSaved: !!audioUrl });
  } catch (err) {
    return jsonOutput({ ok: false, message: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function doGet() {
  return jsonOutput({ service: 'GO ENGLISH! assessment collector', status: 'ready' });
}

function jsonOutput(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
