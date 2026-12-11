/**
 * MatchMe - Up | Reports & Moderation Worksheet Operations
 */

var ALLOWED_REPORT_REASONS = [
  'Fake profiles',
  'Harassment',
  'Inappropriate content',
  'Impersonation',
  'Spam',
  'Other'
];

var ALLOWED_REPORT_STATUSES = [
  'OPEN',
  'REVIEWED',
  'ACTION_TAKEN',
  'DISMISSED'
];

function formatReportRow_(data) {
  if (!data) return null;
  return {
    report_id: String(data.report_id || ''),
    reporter_id: String(data.reporter_id || ''),
    reported_user_id: String(data.reported_user_id || ''),
    reason: String(data.reason || ''),
    description: String(data.description || ''),
    created_at: normalizeIso_(data.created_at),
    status: String(data.status || 'OPEN')
  };
}

function createReport_(payload) {
  return withLock_(function () {
    var reporterId = requireNonEmpty_(payload.reporter_id, 'reporter_id');
    var reportedUserId = requireNonEmpty_(payload.reported_user_id, 'reported_user_id');
    var reason = requireNonEmpty_(payload.reason, 'reason');
    var description = String(payload.description || '').trim();

    if (reporterId === reportedUserId) {
      throw new Error('INVALID_REPORT: Cannot report yourself.');
    }

    var validReason = false;
    for (var i = 0; i < ALLOWED_REPORT_REASONS.length; i++) {
      if (ALLOWED_REPORT_REASONS[i].toLowerCase() === reason.toLowerCase()) {
        reason = ALLOWED_REPORT_REASONS[i];
        validReason = true;
        break;
      }
    }
    if (!validReason) {
      throw new Error('INVALID_REPORT: Invalid report reason.');
    }

    var record = {
      report_id: generateId_('rep'),
      reporter_id: reporterId,
      reported_user_id: reportedUserId,
      reason: reason,
      description: description.slice(0, 1000),
      created_at: nowIso_(),
      status: 'OPEN'
    };

    appendRecord_(CONFIG.SHEETS.REPORTS, record);
    return formatReportRow_(record);
  });
}

function listReports_(payload) {
  var statusFilter = payload && payload.status ? String(payload.status).toUpperCase() : '';
  var rows = readAllRows_(CONFIG.SHEETS.REPORTS);
  var userRows = readAllRows_(CONFIG.SHEETS.USERS);

  var userMap = {};
  for (var u = 0; u < userRows.length; u++) {
    var formattedU = formatUserRow_(userRows[u].data);
    userMap[formattedU.user_id] = formattedU;
  }

  var reports = [];
  for (var i = 0; i < rows.length; i++) {
    var rep = formatReportRow_(rows[i].data);
    if (statusFilter && rep.status.toUpperCase() !== statusFilter) continue;
    var reporter = userMap[rep.reporter_id];
    var reported = userMap[rep.reported_user_id];
    rep.reporter_name = reporter ? reporter.full_name : 'Unknown';
    rep.reported_user_name = reported ? reported.full_name : 'Removed User';
    rep.reported_user_university = reported ? reported.university : '';
    reports.push(rep);
  }

  reports.sort(function (a, b) {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return reports;
}

function updateReportStatus_(payload) {
  return withLock_(function () {
    var reportId = requireNonEmpty_(payload.report_id, 'report_id');
    var status = requireNonEmpty_(payload.status, 'status').toUpperCase();

    if (ALLOWED_REPORT_STATUSES.indexOf(status) === -1) {
      throw new Error('INVALID_STATUS: Status must be OPEN, REVIEWED, ACTION_TAKEN, or DISMISSED.');
    }

    var rows = readAllRows_(CONFIG.SHEETS.REPORTS);
    for (var i = 0; i < rows.length; i++) {
      var rep = formatReportRow_(rows[i].data);
      if (rep.report_id === reportId) {
        rep.status = status;
        updateRow_(CONFIG.SHEETS.REPORTS, rows[i].rowIndex, rep);
        return rep;
      }
    }

    throw new Error('REPORT_NOT_FOUND: Report does not exist.');
  });
}
