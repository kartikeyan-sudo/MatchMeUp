/**
 * MatchMe - Up | Configuration & Shared Sheet Utilities
 *
 * Set Script Properties in Apps Script (Project Settings -> Script Properties):
 *   - APP_SECRET      : Strong shared secret matching backend APPS_SCRIPT_SECRET
 *   - SPREADSHEET_ID  : (Optional if bound to spreadsheet) Target Google Spreadsheet ID
 */

var CONFIG = {
  TIMEZONE: 'Asia/Kolkata',
  DAILY_LIKE_LIMIT: 5,
  MAX_MATCH_MESSAGES: 6,
  MESSAGE_TTL_DAYS: 7,
  LOCK_TIMEOUT_MS: 20000,
  SHEETS: {
    USERS: 'Users',
    PROFILES: 'Profiles',
    SWIPES: 'Swipes',
    MATCHES: 'Matches',
    MESSAGES: 'Messages',
    DAILY_LIKES: 'DailyLikes',
    BLOCKS: 'Blocks',
    REPORTS: 'Reports'
  },
  HEADERS: {
    Users: [
      'user_id',
      'full_name',
      'date_of_birth',
      'age',
      'gender',
      'university',
      'course',
      'academic_year',
      'profile_completed',
      'created_at',
      'latitude',
      'longitude',
      'location_label',
      'location_updated_at'
    ],
    Profiles: [
      'user_id',
      'bio',
      'interests',
      'preferences',
      'photo_urls',
      'photo_public_ids',
      'updated_at'
    ],
    Swipes: [
      'swipe_id',
      'sender_id',
      'receiver_id',
      'action',
      'created_at'
    ],
    Matches: [
      'match_id',
      'user1_id',
      'user2_id',
      'message_count',
      'chat_status',
      'created_at'
    ],
    Messages: [
      'message_id',
      'match_id',
      'sender_id',
      'message',
      'created_at',
      'expires_at'
    ],
    DailyLikes: [
      'user_id',
      'date_ist',
      'like_count'
    ],
    Blocks: [
      'blocker_id',
      'blocked_user_id',
      'created_at'
    ],
    Reports: [
      'report_id',
      'reporter_id',
      'reported_user_id',
      'reason',
      'description',
      'created_at',
      'status'
    ]
  }
};

function getScriptProperty_(key, fallback) {
  var props = PropertiesService.getScriptProperties();
  var val = props.getProperty(key);
  return val !== null && val !== '' ? val : (fallback || '');
}

function getSpreadsheet_() {
  var id = getScriptProperty_('SPREADSHEET_ID', '');
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('SPREADSHEET_ID Script Property is not set and no active spreadsheet was found.');
  }
  return active;
}

function getOrCreateSheet_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var expectedHeaders = CONFIG.HEADERS[sheetName];
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (expectedHeaders && expectedHeaders.length > 0) {
      sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
      sheet.setFrozenRows(1);
    }
  } else if (expectedHeaders && expectedHeaders.length > 0) {
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastColumn() < expectedHeaders.length) {
      sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function setupDatabase() {
  var names = Object.keys(CONFIG.HEADERS);
  for (var i = 0; i < names.length; i++) {
    getOrCreateSheet_(names[i]);
  }
  return { initialized: names };
}

function readAllRows_(sheetName) {
  var sheet = getOrCreateSheet_(sheetName);
  var lastRow = sheet.getLastRow();
  var headers = CONFIG.HEADERS[sheetName];
  if (lastRow <= 1) {
    return [];
  }
  var values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  var records = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var obj = {};
    var hasValue = false;
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
      if (row[j] !== '' && row[j] !== null && row[j] !== undefined) {
        hasValue = true;
      }
    }
    if (hasValue) {
      records.push({
        rowIndex: i + 2,
        data: obj
      });
    }
  }
  return records;
}

function objectToRow_(sheetName, obj) {
  var headers = CONFIG.HEADERS[sheetName];
  var row = [];
  for (var i = 0; i < headers.length; i++) {
    var key = headers[i];
    var val = obj[key];
    row.push(val === undefined || val === null ? '' : val);
  }
  return row;
}

function appendRecord_(sheetName, obj) {
  var sheet = getOrCreateSheet_(sheetName);
  var row = objectToRow_(sheetName, obj);
  sheet.appendRow(row);
  return obj;
}

function updateRow_(sheetName, rowIndex, obj) {
  var sheet = getOrCreateSheet_(sheetName);
  var headers = CONFIG.HEADERS[sheetName];
  var row = objectToRow_(sheetName, obj);
  sheet.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
  return obj;
}

function rewriteSheetRecords_(sheetName, recordsDataArray) {
  var sheet = getOrCreateSheet_(sheetName);
  var headers = CONFIG.HEADERS[sheetName];
  var matrix = [headers];
  for (var i = 0; i < recordsDataArray.length; i++) {
    matrix.push(objectToRow_(sheetName, recordsDataArray[i]));
  }
  sheet.clearContents();
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  sheet.setFrozenRows(1);
}

function nowIso_() {
  return new Date().toISOString();
}

function getTodayIst_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
}

function normalizeDateKey_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]') {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  return String(val).trim().slice(0, 10);
}

function normalizeIso_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]') {
    return val.toISOString();
  }
  return String(val).trim();
}

function toBool_(val) {
  if (val === true || val === 1) return true;
  if (typeof val === 'string') {
    var lower = val.trim().toLowerCase();
    return lower === 'true' || lower === '1' || lower === 'yes';
  }
  return false;
}

function toInt_(val, fallback) {
  var n = parseInt(val, 10);
  return isNaN(n) ? (fallback || 0) : n;
}

function parseJsonSafe_(val, fallback) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(String(val));
  } catch (err) {
    return fallback;
  }
}

function generateId_(prefix) {
  return (prefix ? prefix + '_' : '') + Utilities.getUuid();
}

function requireNonEmpty_(val, fieldName) {
  if (val === undefined || val === null || String(val).trim() === '') {
    throw new Error('Missing required field: ' + fieldName);
  }
  return String(val).trim();
}

function verifySecret_(providedSecret) {
  var expected = getScriptProperty_('APP_SECRET', '');
  if (!expected) {
    throw new Error('APP_SECRET is not configured in Apps Script Properties.');
  }
  if (!providedSecret || String(providedSecret) !== String(expected)) {
    throw new Error('UNAUTHORIZED: Invalid shared secret.');
  }
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  var acquired = lock.tryLock(CONFIG.LOCK_TIMEOUT_MS);
  if (!acquired) {
    throw new Error('CONCURRENCY_BUSY: Could not acquire lock. Please retry.');
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse_(success, data, errorMsg) {
  var payload = {
    success: Boolean(success),
    timestamp: nowIso_()
  };
  if (success) {
    payload.data = data === undefined ? null : data;
  } else {
    payload.error = errorMsg || 'Unknown error';
  }
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
