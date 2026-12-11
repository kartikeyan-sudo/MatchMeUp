/**
 * MatchMe - Up | Google Apps Script Web App Entrypoint & Router
 */

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = String(params.action || 'health');

    if (action === 'health') {
      return jsonResponse_(true, {
        service: 'MatchMe - Up Apps Script API',
        status: 'ok',
        date_ist: getTodayIst_()
      });
    }

    verifySecret_(params.secret);

    switch (action) {
      case 'getDailyLikes':
        return jsonResponse_(true, getDailyLikesStatus_(params.user_id));
      case 'getUser':
        return jsonResponse_(true, getFullProfileById_(params.user_id));
      default:
        return jsonResponse_(false, null, 'Unsupported GET action: ' + action);
    }
  } catch (err) {
    return jsonResponse_(false, null, err.message || String(err));
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_(false, null, 'Empty POST body.');
    }

    var body = JSON.parse(e.postData.contents);
    verifySecret_(body.secret);

    var action = requireNonEmpty_(body.action, 'action');
    var payload = body.payload || {};

    switch (action) {
      // Setup
      case 'setupDatabase':
        return jsonResponse_(true, setupDatabase());

      // Users & Profiles
      case 'upsertUser':
        return jsonResponse_(true, upsertUser_(payload));
      case 'updateUserLocation':
        return jsonResponse_(true, updateUserLocation_(payload));
      case 'getUser':
        return jsonResponse_(true, getFullProfileById_(payload.user_id));
      case 'upsertProfile':
        return jsonResponse_(true, upsertProfile_(payload));
      case 'deleteUserAccount':
        return jsonResponse_(true, deleteUserAccount_(payload.user_id));
      case 'getDiscoverProfiles':
        return jsonResponse_(true, getDiscoverProfiles_(payload));

      // Swipes & Daily Likes
      case 'getDailyLikes':
        return jsonResponse_(true, getDailyLikesStatus_(payload.user_id));
      case 'recordSwipe':
        return jsonResponse_(true, recordSwipe_(payload));

      // Matches
      case 'getUserMatches':
        return jsonResponse_(true, getUserMatches_(payload.user_id));
      case 'getMatchById':
        return jsonResponse_(true, getMatchById_(payload.match_id, payload.requester_id));

      // Messages
      case 'getMessages':
        return jsonResponse_(true, getMessagesForMatch_(payload.match_id, payload.requester_id));
      case 'sendMessage':
        return jsonResponse_(true, sendMessage_(payload));
      case 'cleanupExpiredMessages':
        return jsonResponse_(true, cleanupExpiredMessages());

      // Blocks
      case 'blockUser':
        return jsonResponse_(true, blockUser_(payload));
      case 'unblockUser':
        return jsonResponse_(true, unblockUser_(payload));
      case 'getMyBlocks':
        return jsonResponse_(true, getMyBlocks_(payload.user_id));

      // Reports & Moderation
      case 'createReport':
        return jsonResponse_(true, createReport_(payload));
      case 'listReports':
        return jsonResponse_(true, listReports_(payload));
      case 'updateReportStatus':
        return jsonResponse_(true, updateReportStatus_(payload));

      default:
        return jsonResponse_(false, null, 'Unknown action: ' + action);
    }
  } catch (err) {
    return jsonResponse_(false, null, err.message || String(err));
  }
}

/**
 * Helper to install a daily time-driven trigger in Apps Script directly
 * as an extra safeguard alongside the Express backend daily cleanup job.
 */
function installDailyCleanupTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'cleanupExpiredMessages') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('cleanupExpiredMessages')
    .timeBased()
    .everyDays(1)
    .atHour(1)
    .create();
}
