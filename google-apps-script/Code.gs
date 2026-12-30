/**
 * RunClub Tracker — Strava OAuth 2.0 & Weekly Sync Backend (Google Apps Script)
 * Múi giờ chuẩn: Asia/Ho_Chi_Minh
 *
 * Cấu hình trong: Project Settings -> Script Properties
 * - STRAVA_CLIENT_ID      : Client ID từ https://www.strava.com/settings/api
 * - STRAVA_CLIENT_SECRET  : Client Secret từ https://www.strava.com/settings/api
 * - WEB_APP_URL           : URL Web App (/exec) sau khi Deploy
 * - SPREADSHEET_ID        : (Tùy chọn) ID Google Sheet nếu script không gắn trực tiếp trong Sheet
 * - STRAVA_SCOPE          : (Tùy chọn) Mặc định "activity:read" (có thể đổi thành "activity:read_all")
 * - LOOKBACK_WEEKS        : (Tùy chọn) Số tuần kéo ngược lại mỗi lần đồng bộ, mặc định 6
 */

var TIMEZONE = 'Asia/Ho_Chi_Minh';
var SHEET_MEMBERS = 'Members';
var SHEET_ACTIVITIES = 'Activities';
var SHEET_LOGS = 'Logs';

var MEMBER_HEADERS = [
  'member_id',
  'name',
  'strava_athlete_id',
  'oauth_connected',
  'access_token',
  'refresh_token',
  'expires_at',
  'connected_at',
  'last_sync_at',
];

var ACTIVITY_HEADERS = [
  'activity_id',
  'member_id',
  'week',
  'sport_type',
  'distance',
  'manual',
  'date',
  'note',
  'start_date_utc',
];

var LOG_HEADERS = ['timestamp', 'level', 'action', 'message'];

// ============================================================
// 1. CẤU HÌNH & KHỞI TẠO
// ============================================================

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  var webAppUrl = (props.getProperty('WEB_APP_URL') || '').trim();
  if (!webAppUrl) {
    try {
      webAppUrl = ScriptApp.getService().getUrl() || '';
    } catch (e) {
      webAppUrl = '';
    }
  }
  return {
    clientId: (props.getProperty('STRAVA_CLIENT_ID') || '').trim(),
    clientSecret: (props.getProperty('STRAVA_CLIENT_SECRET') || '').trim(),
    webAppUrl: webAppUrl,
    spreadsheetId: (props.getProperty('SPREADSHEET_ID') || '').trim(),
    scope: (props.getProperty('STRAVA_SCOPE') || 'activity:read').trim(),
    lookbackWeeks: Math.max(1, Number(props.getProperty('LOOKBACK_WEEKS') || 6)),
  };
}

function getSpreadsheet_() {
  var cfg = getConfig_();
  if (cfg.spreadsheetId) {
    return SpreadsheetApp.openById(cfg.spreadsheetId);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error(
      'Chưa tìm thấy Google Sheet. Hãy gắn script vào 1 Google Sheet hoặc đặt SPREADSHEET_ID trong Script Properties.'
    );
  }
  return active;
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#fff5f2');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#fff5f2');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureAllSheets_() {
  var ss = getSpreadsheet_();
  return {
    ss: ss,
    members: ensureSheet_(ss, SHEET_MEMBERS, MEMBER_HEADERS),
    activities: ensureSheet_(ss, SHEET_ACTIVITIES, ACTIVITY_HEADERS),
    logs: ensureSheet_(ss, SHEET_LOGS, LOG_HEADERS),
  };
}

function logEvent_(level, action, message) {
  try {
    var sheets = ensureAllSheets_();
    var ts = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    sheets.logs.appendRow([ts, level, action, String(message).slice(0, 500)]);
    // Giữ tối đa 300 dòng log gần nhất
    var lastRow = sheets.logs.getLastRow();
    if (lastRow > 301) {
      sheets.logs.deleteRows(2, lastRow - 301);
    }
  } catch (e) {
    Logger.log('Log error: ' + e);
  }
}

/**
 * Chạy hàm này 1 lần trong Apps Script Editor để tạo sẵn 3 tab & cài lịch đồng bộ tự động mỗi giờ.
 */
function setupProject() {
  ensureAllSheets_();
  setupHourlyTrigger();
  logEvent_('INFO', 'setupProject', 'Đã khởi tạo các tab và trigger đồng bộ mỗi giờ.');
  Logger.log('Hoàn tất khởi tạo Google Sheet & Trigger đồng bộ mỗi giờ!');
}

function setupHourlyTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'syncAllMembersActivities') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('syncAllMembersActivities')
    .timeBased()
    .everyHours(1)
    .create();
}

// ============================================================
// 2. HTTP ROUTER (doGet)
// ============================================================

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = String(params.action || '').trim().toLowerCase();

  try {
    if (action === 'connect') {
      return handleConnectPage_();
    }
    if (action === 'callback' || params.code || params.error) {
      return handleOAuthCallback_(params);
    }
    if (action === 'sync') {
      var result = syncAllMembersActivities();
      return jsonResponse_(result);
    }
    if (action === 'health') {
      var cfg = getConfig_();
      return jsonResponse_({
        ok: true,
        timezone: TIMEZONE,
        configured: Boolean(cfg.clientId && cfg.clientSecret && cfg.webAppUrl),
        hasWebAppUrl: Boolean(cfg.webAppUrl),
        scope: cfg.scope,
      });
    }
    // Mặc định: trả JSON dữ liệu thành viên & buổi chạy cho app RunClub Tracker
    return jsonResponse_(buildMembersPayload_());
  } catch (err) {
    var msg = err && err.message ? err.message : String(err);
    logEvent_('ERROR', 'doGet:' + (action || 'default'), msg);
    if (action === 'connect' || action === 'callback' || params.code || params.error) {
      return htmlPage_('Lỗi kết nối', '❌ Có lỗi xảy ra', msg, '#dc2626');
    }
    return jsonResponse_({ error: msg, members: [] });
  }
}

// ============================================================
// 3. STRAVA OAUTH 2.0 FLOW
// ============================================================

function handleConnectPage_() {
  var cfg = getConfig_();
  if (!cfg.clientId || !cfg.clientSecret) {
    return htmlPage_(
      'Chưa cấu hình Strava API',
      '⚠️ Chưa điền STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET',
      'Admin vui lòng mở Apps Script → Project Settings → Script Properties để điền đủ STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET và WEB_APP_URL.',
      '#d97706'
    );
  }
  if (!cfg.webAppUrl) {
    return htmlPage_(
      'Thiếu WEB_APP_URL',
      '⚠️ Chưa cấu hình WEB_APP_URL',
      'Admin vui lòng Deploy Web App để lấy URL /exec và dán vào Script Properties (khóa WEB_APP_URL).',
      '#d97706'
    );
  }

  var redirectUri = cfg.webAppUrl + (cfg.webAppUrl.indexOf('?') >= 0 ? '&' : '?') + 'action=callback';
  var authUrl =
    'https://www.strava.com/oauth/authorize' +
    '?client_id=' + encodeURIComponent(cfg.clientId) +
    '&response_type=code' +
    '&redirect_uri=' + encodeURIComponent(redirectUri) +
    '&approval_prompt=auto' +
    '&scope=' + encodeURIComponent(cfg.scope);

  var html =
    '<!doctype html><html lang="vi"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Kết nối Strava — RunClub Tracker</title>' +
    '<style>' +
    'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:20px;color:#0f172a}' +
    '.card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;max-width:440px;width:100%;padding:32px;text-align:center;box-shadow:0 12px 30px rgba(15,23,42,.08)}' +
    '.badge{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:16px;background:#fc4c02;color:#fff;font-size:26px;font-weight:800;margin-bottom:16px}' +
    'h1{font-size:22px;margin:0 0 8px}' +
    'p{font-size:14px;line-height:1.6;color:#475569;margin:0 0 24px}' +
    '.btn{display:inline-block;width:100%;box-sizing:border-box;background:#fc4c02;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 20px;border-radius:12px}' +
    '.btn:hover{background:#e04200}' +
    '.note{font-size:12px;color:#64748b;margin-top:16px}' +
    '</style></head><body>' +
    '<div class="card">' +
    '<div class="badge">🏃</div>' +
    '<h1>Kết nối Strava với RunClub</h1>' +
    '<p>Chỉ cần kết nối <strong>1 lần duy nhất</strong> để hệ thống tự động thống kê số km chạy bộ hàng tuần của bạn (quyền chỉ đọc: <code>' + escapeHtml_(cfg.scope) + '</code>).</p>' +
    '<a class="btn" href="' + escapeHtml_(authUrl) + '" target="_top">Kết nối Strava ngay</a>' +
    '<p class="note">Mật khẩu Strava của bạn được xác thực trực tiếp trên trang Strava, nhóm không lưu mật khẩu.</p>' +
    '</div></body></html>';

  return HtmlService.createHtmlOutput(html)
    .setTitle('Kết nối Strava — RunClub Tracker')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function handleOAuthCallback_(params) {
  if (params.error) {
    return htmlPage_(
      'Đã hủy kết nối',
      'Bạn đã hủy kết nối Strava',
      'Khi nào sẵn sàng tham gia theo dõi km hàng tuần, bạn chỉ cần mở lại link Kết nối Strava.',
      '#64748b'
    );
  }

  var code = String(params.code || '').trim();
  if (!code) {
    return htmlPage_(
      'Thiếu mã xác thực',
      '⚠️ Không nhận được mã code từ Strava',
      'Vui lòng mở lại link Kết nối Strava và bấm Authorize.',
      '#d97706'
    );
  }

  var cfg = getConfig_();
  var tokenRes = UrlFetchApp.fetch('https://www.strava.com/oauth/token', {
    method: 'post',
    muteHttpExceptions: true,
    payload: {
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code: code,
      grant_type: 'authorization_code',
    },
  });

  var tokenCode = tokenRes.getResponseCode();
  var tokenData = JSON.parse(tokenRes.getContentText() || '{}');
  if (tokenCode < 200 || tokenCode >= 300 || !tokenData.access_token || !tokenData.athlete) {
    logEvent_('ERROR', 'oauthCallback', 'HTTP ' + tokenCode + ' ' + tokenRes.getContentText());
    throw new Error('Không đổi được token với Strava (HTTP ' + tokenCode + '). Hãy kiểm tra lại Client ID/Secret và Callback Domain (script.google.com).');
  }

  var athlete = tokenData.athlete;
  var athleteId = String(athlete.id);
  var fullName = [athlete.firstname || '', athlete.lastname || ''].join(' ').trim();
  if (!fullName) {
    fullName = athlete.username || ('Runner ' + athleteId);
  }

  var memberRecord = upsertMember_(
    athleteId,
    fullName,
    tokenData.access_token,
    tokenData.refresh_token,
    Number(tokenData.expires_at || 0)
  );

  // Kéo ngay lịch sử chạy bộ của thành viên vừa kết nối
  var syncedCount = 0;
  try {
    syncedCount = syncSingleMember_(memberRecord);
  } catch (syncErr) {
    logEvent_('WARN', 'oauthInitialSync', athleteId + ': ' + syncErr);
  }

  logEvent_('INFO', 'oauthCallback', 'Kết nối thành công: ' + fullName + ' (id=' + athleteId + ', runs=' + syncedCount + ')');

  return htmlPage_(
    'Kết nối thành công!',
    '🎉 Kết nối Strava thành công!',
    'Chào <strong>' + escapeHtml_(fullName) + '</strong>! Hệ thống đã đồng bộ <strong>' + syncedCount + ' hoạt động</strong> gần đây của bạn. Từ giờ bạn không cần làm gì thêm, mỗi tuần app sẽ tự cập nhật km.',
    '#059669'
  );
}

// ============================================================
// 4. ĐỒNG BỘ HOẠT ĐỘNG TỪ STRAVA API
// ============================================================

function syncAllMembersActivities() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) {
    return { ok: false, message: 'Đang có tiến trình đồng bộ khác chạy, vui lòng thử lại sau ít giây.' };
  }

  try {
    var sheets = ensureAllSheets_();
    var rows = sheets.members.getDataRange().getValues();
    if (rows.length <= 1) {
      return { ok: true, membersSynced: 0, activitiesUpserted: 0, message: 'Chưa có thành viên nào kết nối.' };
    }

    var syncedMembers = 0;
    var totalActivities = 0;
    var errors = [];

    for (var i = 1; i < rows.length; i++) {
      var r = rows[i];
      var member = {
        rowIndex: i + 1,
        memberId: String(r[0] || ''),
        name: String(r[1] || ''),
        athleteId: String(r[2] || ''),
        oauthConnected: Boolean(r[3] === true || String(r[3]).toUpperCase() === 'TRUE'),
        accessToken: String(r[4] || ''),
        refreshToken: String(r[5] || ''),
        expiresAt: Number(r[6] || 0),
      };

      if (!member.oauthConnected || !member.refreshToken) {
        continue;
      }

      try {
        var added = syncSingleMember_(member);
        syncedMembers += 1;
        totalActivities += added;
      } catch (err) {
        var emsg = member.name + ': ' + (err && err.message ? err.message : err);
        errors.push(emsg);
        logEvent_('ERROR', 'syncMember', emsg);
      }
    }

    var summary = {
      ok: errors.length === 0,
      membersSynced: syncedMembers,
      activitiesUpserted: totalActivities,
      errors: errors,
      syncedAt: new Date().toISOString(),
    };
    logEvent_('INFO', 'syncAll', 'members=' + syncedMembers + ', activities=' + totalActivities + ', errors=' + errors.length);
    return summary;
  } finally {
    lock.releaseLock();
  }
}

function refreshTokenIfNeeded_(member) {
  var nowSec = Math.floor(Date.now() / 1000);
  if (member.accessToken && member.expiresAt > nowSec + 300) {
    return member.accessToken;
  }

  var cfg = getConfig_();
  var res = UrlFetchApp.fetch('https://www.strava.com/oauth/token', {
    method: 'post',
    muteHttpExceptions: true,
    payload: {
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: member.refreshToken,
    },
  });

  var code = res.getResponseCode();
  var data = JSON.parse(res.getContentText() || '{}');
  if (code < 200 || code >= 300 || !data.access_token) {
    throw new Error('Refresh token thất bại (HTTP ' + code + '). Thành viên cần kết nối lại Strava.');
  }

  member.accessToken = data.access_token;
  member.refreshToken = data.refresh_token || member.refreshToken;
  member.expiresAt = Number(data.expires_at || nowSec + 21600);

  var sheets = ensureAllSheets_();
  sheets.members.getRange(member.rowIndex, 5, 1, 3).setValues([
    [member.accessToken, member.refreshToken, member.expiresAt],
  ]);

  return member.accessToken;
}

function syncSingleMember_(member) {
  var cfg = getConfig_();
  var accessToken = refreshTokenIfNeeded_(member);
  var afterSec = Math.floor(Date.now() / 1000) - cfg.lookbackWeeks * 7 * 86400;

  var allActivities = [];
  var page = 1;
  while (page <= 5) {
    var url =
      'https://www.strava.com/api/v3/athlete/activities' +
      '?after=' + afterSec +
      '&per_page=100' +
      '&page=' + page;

    var res = UrlFetchApp.fetch(url, {
      method: 'get',
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + accessToken },
    });

    var code = res.getResponseCode();
    if (code < 200 || code >= 300) {
      throw new Error('Strava API HTTP ' + code + ': ' + res.getContentText().slice(0, 200));
    }

    var batch = JSON.parse(res.getContentText() || '[]');
    if (!Array.isArray(batch) || batch.length === 0) {
      break;
    }
    allActivities = allActivities.concat(batch);
    if (batch.length < 100) {
      break;
    }
    page += 1;
  }

  var sheets = ensureAllSheets_();
  var actValues = sheets.activities.getDataRange().getValues();
  var existingRowByActId = {};
  for (var i = 1; i < actValues.length; i++) {
    existingRowByActId[String(actValues[i][0])] = i + 1;
  }

  var rowsToAppend = [];
  var count = 0;

  for (var j = 0; j < allActivities.length; j++) {
    var act = allActivities[j];
    var actId = String(act.id);
    var startUtc = act.start_date ? new Date(act.start_date) : new Date();
    var ymdVN = Utilities.formatDate(startUtc, TIMEZONE, 'yyyy-MM-dd');
    var weekId = getIsoWeekFromYmd_(ymdVN);
    var sportType = String(act.sport_type || act.type || 'Run');
    var distanceMeters = Math.round(Number(act.distance || 0));
    var isManual = Boolean(act.manual);
    var note = String(act.name || '').slice(0, 140);

    var rowData = [
      actId,
      member.memberId,
      weekId,
      sportType,
      distanceMeters,
      isManual,
      ymdVN,
      note,
      act.start_date || '',
    ];

    if (existingRowByActId[actId]) {
      sheets.activities.getRange(existingRowByActId[actId], 1, 1, rowData.length).setValues([rowData]);
    } else {
      rowsToAppend.push(rowData);
    }
    count += 1;
  }

  if (rowsToAppend.length > 0) {
    sheets.activities
      .getRange(sheets.activities.getLastRow() + 1, 1, rowsToAppend.length, ACTIVITY_HEADERS.length)
      .setValues(rowsToAppend);
  }

  var nowStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
  sheets.members.getRange(member.rowIndex, 9).setValue(nowStr);

  return count;
}

function upsertMember_(athleteId, fullName, accessToken, refreshToken, expiresAt) {
  var sheets = ensureAllSheets_();
  var values = sheets.members.getDataRange().getValues();
  var nowStr = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][2]) === String(athleteId)) {
      var existingId = String(values[i][0] || ('strava_' + athleteId));
      sheets.members.getRange(i + 1, 1, 1, MEMBER_HEADERS.length).setValues([
        [existingId, fullName, athleteId, true, accessToken, refreshToken, expiresAt, values[i][7] || nowStr, values[i][8] || ''],
      ]);
      return {
        rowIndex: i + 1,
        memberId: existingId,
        name: fullName,
        athleteId: athleteId,
        oauthConnected: true,
        accessToken: accessToken,
        refreshToken: refreshToken,
        expiresAt: expiresAt,
      };
    }
  }

  var newMemberId = 'strava_' + athleteId;
  var newRow = [newMemberId, fullName, athleteId, true, accessToken, refreshToken, expiresAt, nowStr, ''];
  var nextRowIdx = sheets.members.getLastRow() + 1;
  sheets.members.getRange(nextRowIdx, 1, 1, MEMBER_HEADERS.length).setValues([newRow]);

  return {
    rowIndex: nextRowIdx,
    memberId: newMemberId,
    name: fullName,
    athleteId: athleteId,
    oauthConnected: true,
    accessToken: accessToken,
    refreshToken: refreshToken,
    expiresAt: expiresAt,
  };
}

// ============================================================
// 5. XUẤT JSON CHO ỨNG DỤNG RUNCLUB TRACKER
// ============================================================

function buildMembersPayload_() {
  var sheets = ensureAllSheets_();
  var memberRows = sheets.members.getDataRange().getValues();
  var actRows = sheets.activities.getDataRange().getValues();

  var actsByMember = {};
  for (var i = 1; i < actRows.length; i++) {
    var a = actRows[i];
    var mId = String(a[1] || '');
    if (!mId) continue;
    if (!actsByMember[mId]) {
      actsByMember[mId] = [];
    }
    var dateVal = a[6];
    var dateStr =
      dateVal instanceof Date
        ? Utilities.formatDate(dateVal, TIMEZONE, 'yyyy-MM-dd')
        : String(dateVal || '');

    actsByMember[mId].push({
      id: String(a[0] || ''),
      week: String(a[2] || ''),
      sport_type: String(a[3] || 'Run'),
      distance: Number(a[4] || 0),
      manual: Boolean(a[5] === true || String(a[5]).toUpperCase() === 'TRUE'),
      date: dateStr || undefined,
      note: String(a[7] || '') || undefined,
    });
  }

  var members = [];
  for (var j = 1; j < memberRows.length; j++) {
    var m = memberRows[j];
    var id = String(m[0] || '');
    if (!id) continue;
    members.push({
      id: id,
      name: String(m[1] || 'Runner'),
      oauthConnected: Boolean(m[3] === true || String(m[3]).toUpperCase() === 'TRUE'),
      activities: actsByMember[id] || [],
    });
  }

  return {
    timezone: TIMEZONE,
    updatedAt: new Date().toISOString(),
    members: members,
  };
}

// ============================================================
// 6. HELPERS
// ============================================================

function getIsoWeekFromYmd_(ymd) {
  var parts = String(ymd).split('-').map(Number);
  var d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
  var dayNum = d.getUTCDay() || 7; // 1 (Mon) .. 7 (Sun)
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1, 12, 0, 0));
  var weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  var ww = weekNo < 10 ? '0' + weekNo : String(weekNo);
  return d.getUTCFullYear() + '-W' + ww;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function htmlPage_(title, heading, bodyHtml, accentHex) {
  var html =
    '<!doctype html><html lang="vi"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escapeHtml_(title) + '</title>' +
    '<style>' +
    'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:20px;color:#0f172a}' +
    '.card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;max-width:440px;width:100%;padding:32px;text-align:center;box-shadow:0 12px 30px rgba(15,23,42,.08)}' +
    'h1{font-size:21px;margin:0 0 12px;color:' + (accentHex || '#0f172a') + '}' +
    'p{font-size:14px;line-height:1.65;color:#475569;margin:0}' +
    '</style></head><body>' +
    '<div class="card"><h1>' + escapeHtml_(heading) + '</h1><p>' + bodyHtml + '</p></div>' +
    '</body></html>';

  return HtmlService.createHtmlOutput(html)
    .setTitle(title)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function escapeHtml_(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
