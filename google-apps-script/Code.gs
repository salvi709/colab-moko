/**
 * Moko Studio — Google Apps Script Web App for Project Inquiries
 *
 * Spreadsheet Name: Moko Studio — Inquiry Database
 * Worksheet Name:   Inquiries
 *
 * Required Script Properties (Apps Script -> Project Settings -> Script Properties):
 *   1. SPREADSHEET_ID       = The Google Sheet ID from your spreadsheet URL
 *   2. MOKO_WEBHOOK_SECRET  = Shared secret matching GOOGLE_APPS_SCRIPT_SECRET on the Moko backend
 *
 * Columns (1–10):
 *   1. Submission ID
 *   2. Submission Date and Time
 *   3. Full Name
 *   4. Email Address
 *   5. Phone Number
 *   6. Selected Services
 *   7. Project Description
 *   8. Budget
 *   9. Additional Details
 *  10. Submission Status
 */

var SERVICE_NAME = 'Moko Studio Inquiry Database';
var SHEET_NAME = 'Inquiries';
var SUBMISSION_ID_REGEX = /^[a-zA-Z0-9_-]{8,80}$/;
var EMAIL_REGEX = /^[^\s@<>"'\r\n]+@[^\s@<>"'\r\n]+\.[^\s@<>"'\r\n]{2,}$/;

var HEADERS = [
  'Submission ID',
  'Submission Date and Time',
  'Full Name',
  'Email Address',
  'Phone Number',
  'Selected Services',
  'Project Description',
  'Budget',
  'Additional Details',
  'Submission Status',
];

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getScriptConfig() {
  var props = PropertiesService.getScriptProperties();
  var spreadsheetId = sanitizeCellString(props.getProperty('SPREADSHEET_ID'), 128);
  var webhookSecret = sanitizeCellString(props.getProperty('MOKO_WEBHOOK_SECRET'), 256);
  return {
    spreadsheetId: spreadsheetId,
    webhookSecret: webhookSecret,
  };
}

function sanitizeCellString(value, maxLen) {
  if (value === null || value === undefined) return '';
  var str = String(value).replace(/\u0000/g, '').trim();
  if (maxLen && str.length > maxLen) {
    str = str.slice(0, maxLen);
  }
  return str;
}

function safeSpreadsheetText(value, maxLen) {
  var str = sanitizeCellString(value, maxLen);
  // Prevent spreadsheet formula evaluation on untrusted leading characters
  if (str && /^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  var maxLen = Math.max(a.length, b.length);
  var diff = a.length ^ b.length;
  for (var i = 0; i < maxLen; i++) {
    var charA = i < a.length ? a.charCodeAt(i) : 0;
    var charB = i < b.length ? b.charCodeAt(i) : 0;
    diff |= charA ^ charB;
  }
  return diff === 0;
}

function normalizeServicesList(rawPrimary, rawSecondary, rawTertiary) {
  var candidates =
    rawPrimary !== undefined && rawPrimary !== null && rawPrimary !== ''
      ? rawPrimary
      : rawSecondary !== undefined && rawSecondary !== null && rawSecondary !== ''
        ? rawSecondary
        : rawTertiary;

  var list = [];
  if (Array.isArray(candidates)) {
    for (var i = 0; i < candidates.length; i++) {
      var item = sanitizeCellString(candidates[i], 80);
      if (item && list.indexOf(item) === -1) {
        list.push(item);
      }
    }
  } else if (typeof candidates === 'string') {
    var parts = candidates.split(',');
    for (var j = 0; j < parts.length; j++) {
      var part = sanitizeCellString(parts[j], 80);
      if (part && list.indexOf(part) === -1) {
        list.push(part);
      }
    }
  }

  return sanitizeCellString(list.join(', '), 240);
}

function formatSubmissionTimestamp(isoString) {
  var raw = sanitizeCellString(isoString, 64);
  var date = raw ? new Date(raw) : new Date();
  if (isNaN(date.getTime())) {
    date = new Date();
  }
  return Utilities.formatDate(date, 'UTC', 'yyyy-MM-dd HH:mm:ss') + ' UTC';
}

function openTargetSpreadsheet(spreadsheetId) {
  if (!spreadsheetId) {
    return {
      ok: false,
      code: 'MISSING_SPREADSHEET_ID',
      error: 'SPREADSHEET_ID Script Property is not configured.',
    };
  }

  try {
    var ss = SpreadsheetApp.openById(spreadsheetId);
    if (!ss) {
      return {
        ok: false,
        code: 'SPREADSHEET_UNREACHABLE',
        error: 'Unable to open target spreadsheet.',
      };
    }
    return { ok: true, spreadsheet: ss };
  } catch (err) {
    return {
      ok: false,
      code: 'SPREADSHEET_UNREACHABLE',
      error: 'Unable to open target spreadsheet.',
    };
  }
}

function getOrInitializeSheet(ss) {
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  var lastRow = sheet.getLastRow();
  if (lastRow === 0) {
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setValues([HEADERS]);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#111111');
    headerRange.setFontColor('#FAFAF9');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function findExistingSubmissionRow(sheet, submissionId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;

  var idValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < idValues.length; i++) {
    if (String(idValues[i][0]).trim() === submissionId) {
      return i + 2;
    }
  }
  return -1;
}

function doGet() {
  var config = getScriptConfig();
  var checks = {
    spreadsheetIdConfigured: Boolean(config.spreadsheetId),
    spreadsheetAccessible: false,
    worksheetReady: false,
    webhookSecretConfigured: Boolean(config.webhookSecret),
  };

  if (!checks.spreadsheetIdConfigured) {
    return jsonResponse({
      ok: false,
      service: SERVICE_NAME,
      status: 'misconfigured',
      code: 'MISSING_SPREADSHEET_ID',
      worksheet: SHEET_NAME,
      checks: checks,
      error: 'SPREADSHEET_ID Script Property is not configured.',
      timestamp: formatSubmissionTimestamp(''),
    });
  }

  var opened = openTargetSpreadsheet(config.spreadsheetId);
  if (!opened.ok) {
    return jsonResponse({
      ok: false,
      service: SERVICE_NAME,
      status: 'error',
      code: opened.code,
      worksheet: SHEET_NAME,
      checks: checks,
      error: opened.error,
      timestamp: formatSubmissionTimestamp(''),
    });
  }
  checks.spreadsheetAccessible = true;

  var lock = LockService.getScriptLock();
  var lockAcquired = false;
  try {
    lock.waitLock(5000);
    lockAcquired = true;

    var sheet = getOrInitializeSheet(opened.spreadsheet);
    if (!sheet || sheet.getName() !== SHEET_NAME || sheet.getLastRow() < 1) {
      return jsonResponse({
        ok: false,
        service: SERVICE_NAME,
        status: 'error',
        code: 'WORKSHEET_ERROR',
        worksheet: SHEET_NAME,
        checks: checks,
        error: 'Inquiries worksheet could not be verified or initialized.',
        timestamp: formatSubmissionTimestamp(''),
      });
    }
    checks.worksheetReady = true;
  } catch (err) {
    return jsonResponse({
      ok: false,
      service: SERVICE_NAME,
      status: 'error',
      code: 'WORKSHEET_ERROR',
      worksheet: SHEET_NAME,
      checks: checks,
      error: 'Unable to verify or initialize the Inquiries worksheet.',
      timestamp: formatSubmissionTimestamp(''),
    });
  } finally {
    if (lockAcquired) {
      try {
        lock.releaseLock();
      } catch (releaseErr) {
        // Ignore lock release errors
      }
    }
  }

  if (!checks.webhookSecretConfigured) {
    return jsonResponse({
      ok: false,
      service: SERVICE_NAME,
      status: 'misconfigured',
      code: 'MISSING_WEBHOOK_SECRET',
      worksheet: SHEET_NAME,
      checks: checks,
      error: 'MOKO_WEBHOOK_SECRET Script Property is not configured.',
      timestamp: formatSubmissionTimestamp(''),
    });
  }

  return jsonResponse({
    ok: true,
    service: SERVICE_NAME,
    status: 'ready',
    worksheet: SHEET_NAME,
    checks: checks,
    timestamp: formatSubmissionTimestamp(''),
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
  } catch (lockErr) {
    return jsonResponse({
      ok: false,
      code: 'LOCK_TIMEOUT',
      error: 'Spreadsheet is busy processing another inquiry. Please retry shortly.',
    });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({
        ok: false,
        code: 'INVALID_REQUEST',
        error: 'Missing JSON request body.',
      });
    }

    var body;
    try {
      body = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse({
        ok: false,
        code: 'INVALID_JSON',
        error: 'Request body must be valid JSON.',
      });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse({
        ok: false,
        code: 'INVALID_REQUEST',
        error: 'Invalid inquiry payload.',
      });
    }

    var config = getScriptConfig();
    if (!config.webhookSecret) {
      return jsonResponse({
        ok: false,
        code: 'SERVER_MISCONFIGURED',
        error: 'Webhook secret is not configured on the server.',
      });
    }

    var providedSecret = sanitizeCellString(body.secret, 256);
    if (!providedSecret || !constantTimeEqual(providedSecret, config.webhookSecret)) {
      return jsonResponse({
        ok: false,
        code: 'UNAUTHORIZED',
        error: 'Unauthorized inquiry submission.',
      });
    }

    if (!config.spreadsheetId) {
      return jsonResponse({
        ok: false,
        code: 'MISSING_SPREADSHEET_ID',
        error: 'SPREADSHEET_ID Script Property is not configured.',
      });
    }

    // Strict submissionId validation: reject missing/invalid IDs (never generate UUIDs here)
    var submissionId = sanitizeCellString(body.submissionId, 80);
    if (!submissionId) {
      return jsonResponse({
        ok: false,
        code: 'MISSING_SUBMISSION_ID',
        error: 'submissionId is required.',
      });
    }
    if (!SUBMISSION_ID_REGEX.test(submissionId)) {
      return jsonResponse({
        ok: false,
        code: 'INVALID_SUBMISSION_ID',
        error: 'submissionId must be 8-80 alphanumeric, underscore, or hyphen characters.',
      });
    }

    var rawInquiryId = sanitizeCellString(body.inquiryId, 80);
    if (rawInquiryId && rawInquiryId !== submissionId) {
      return jsonResponse({
        ok: false,
        code: 'INVALID_SUBMISSION_ID',
        error: 'inquiryId must match submissionId when both are provided.',
      });
    }

    var fullName = sanitizeCellString(body.fullName, 120);
    var email = sanitizeCellString(body.email, 160);
    var phone = sanitizeCellString(body.phone, 32);
    var services = normalizeServicesList(body.services, body.selectedServices, body.inquiryType);
    var projectDescription = sanitizeCellString(
      body.projectDescription !== undefined && body.projectDescription !== null && body.projectDescription !== ''
        ? body.projectDescription
        : body.message,
      2500
    );
    var budget = sanitizeCellString(body.budget, 80);
    var additionalDetails = sanitizeCellString(
      body.additionalDetails !== undefined && body.additionalDetails !== null && body.additionalDetails !== ''
        ? body.additionalDetails
        : body.timeline,
      240
    );
    var submissionStatus =
      sanitizeCellString(
        body.submissionStatus !== undefined && body.submissionStatus !== null && body.submissionStatus !== ''
          ? body.submissionStatus
          : body.inquiryStatus,
        80
      ) || 'New — Verified';
    var submittedAtFormatted = formatSubmissionTimestamp(body.submittedAt);

    if (
      fullName.length < 2 ||
      !EMAIL_REGEX.test(email) ||
      !services ||
      projectDescription.length < 2
    ) {
      return jsonResponse({
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Required inquiry fields are missing or invalid.',
      });
    }

    var opened = openTargetSpreadsheet(config.spreadsheetId);
    if (!opened.ok) {
      return jsonResponse({
        ok: false,
        code: opened.code,
        error: opened.error,
      });
    }

    var sheet = getOrInitializeSheet(opened.spreadsheet);

    // Idempotency: prevent duplicate rows if the same submissionId is retried
    var existingRow = findExistingSubmissionRow(sheet, submissionId);
    if (existingRow !== -1) {
      return jsonResponse({
        ok: true,
        deduplicated: true,
        inquiryId: submissionId,
        submissionId: submissionId,
        rowNumber: existingRow,
        status: 'ALREADY_EXISTS',
      });
    }

    var rowValues = [
      safeSpreadsheetText(submissionId, 80),
      safeSpreadsheetText(submittedAtFormatted, 64),
      safeSpreadsheetText(fullName, 120),
      safeSpreadsheetText(email, 160),
      safeSpreadsheetText(phone, 32),
      safeSpreadsheetText(services, 240),
      safeSpreadsheetText(projectDescription, 2500),
      safeSpreadsheetText(budget, 80),
      safeSpreadsheetText(additionalDetails, 240),
      safeSpreadsheetText(submissionStatus, 80),
    ];

    var targetRow = Math.max(sheet.getLastRow() + 1, 2);
    var targetRange = sheet.getRange(targetRow, 1, 1, rowValues.length);
    targetRange.setNumberFormat('@');
    targetRange.setValues([rowValues]);

    return jsonResponse({
      ok: true,
      deduplicated: false,
      inquiryId: submissionId,
      submissionId: submissionId,
      rowNumber: targetRow,
      status: 'CREATED',
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      code: 'INTERNAL_ERROR',
      error: 'Unable to record inquiry in Google Sheets.',
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (releaseErr) {
      // Ignore lock release errors
    }
  }
}
