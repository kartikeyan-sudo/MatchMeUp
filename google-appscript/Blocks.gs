/**
 * MatchMe - Up | Blocks Worksheet Operations
 */

function getBlockedSetForUser_(userId) {
  var rows = readAllRows_(CONFIG.SHEETS.BLOCKS);
  var blockedSet = {};
  for (var i = 0; i < rows.length; i++) {
    var bl = rows[i].data;
    if (String(bl.blocker_id) === String(userId)) {
      blockedSet[String(bl.blocked_user_id)] = true;
    } else if (String(bl.blocked_user_id) === String(userId)) {
      blockedSet[String(bl.blocker_id)] = true;
    }
  }
  return blockedSet;
}

function isBlockedBetween_(userA, userB) {
  var rows = readAllRows_(CONFIG.SHEETS.BLOCKS);
  for (var i = 0; i < rows.length; i++) {
    var bl = rows[i].data;
    var dir1 = String(bl.blocker_id) === String(userA) && String(bl.blocked_user_id) === String(userB);
    var dir2 = String(bl.blocker_id) === String(userB) && String(bl.blocked_user_id) === String(userA);
    if (dir1 || dir2) return true;
  }
  return false;
}

function blockUser_(payload) {
  return withLock_(function () {
    var blockerId = requireNonEmpty_(payload.blocker_id, 'blocker_id');
    var blockedUserId = requireNonEmpty_(payload.blocked_user_id, 'blocked_user_id');

    if (blockerId === blockedUserId) {
      throw new Error('INVALID_BLOCK: Cannot block yourself.');
    }

    var rows = readAllRows_(CONFIG.SHEETS.BLOCKS);
    for (var i = 0; i < rows.length; i++) {
      var bl = rows[i].data;
      if (String(bl.blocker_id) === String(blockerId) && String(bl.blocked_user_id) === String(blockedUserId)) {
        return {
          blocker_id: blockerId,
          blocked_user_id: blockedUserId,
          created_at: normalizeIso_(bl.created_at),
          already_blocked: true
        };
      }
    }

    var record = {
      blocker_id: blockerId,
      blocked_user_id: blockedUserId,
      created_at: nowIso_()
    };
    appendRecord_(CONFIG.SHEETS.BLOCKS, record);
    return record;
  });
}

function unblockUser_(payload) {
  return withLock_(function () {
    var blockerId = requireNonEmpty_(payload.blocker_id, 'blocker_id');
    var blockedUserId = requireNonEmpty_(payload.blocked_user_id, 'blocked_user_id');

    var rows = readAllRows_(CONFIG.SHEETS.BLOCKS);
    var kept = [];
    var removed = false;
    for (var i = 0; i < rows.length; i++) {
      var bl = rows[i].data;
      if (String(bl.blocker_id) === String(blockerId) && String(bl.blocked_user_id) === String(blockedUserId)) {
        removed = true;
      } else {
        kept.push(bl);
      }
    }
    if (removed) {
      rewriteSheetRecords_(CONFIG.SHEETS.BLOCKS, kept);
    }
    return { unblocked: removed, blocked_user_id: blockedUserId };
  });
}

function getMyBlocks_(userId) {
  requireNonEmpty_(userId, 'user_id');
  var rows = readAllRows_(CONFIG.SHEETS.BLOCKS);
  var users = readAllRows_(CONFIG.SHEETS.USERS);
  var userMap = {};
  for (var u = 0; u < users.length; u++) {
    var formatted = formatUserRow_(users[u].data);
    userMap[formatted.user_id] = formatted;
  }

  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var bl = rows[i].data;
    if (String(bl.blocker_id) === String(userId)) {
      var target = userMap[String(bl.blocked_user_id)];
      list.push({
        blocked_user_id: String(bl.blocked_user_id),
        full_name: target ? target.full_name : 'Removed User',
        university: target ? target.university : '',
        created_at: normalizeIso_(bl.created_at)
      });
    }
  }
  return list;
}
