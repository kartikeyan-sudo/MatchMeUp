/**
 * MatchMe - Up | Swipes & DailyLikes (5/Day IST) Operations
 */

function findDailyLikeRow_(userId, dateIst) {
  var rows = readAllRows_(CONFIG.SHEETS.DAILY_LIKES);
  for (var i = 0; i < rows.length; i++) {
    var rowUserId = String(rows[i].data.user_id || '');
    var rowDate = normalizeDateKey_(rows[i].data.date_ist);
    if (rowUserId === String(userId) && rowDate === String(dateIst)) {
      return rows[i];
    }
  }
  return null;
}

function getDailyLikesStatus_(userId) {
  requireNonEmpty_(userId, 'user_id');
  var todayIst = getTodayIst_();
  var found = findDailyLikeRow_(userId, todayIst);
  var likesUsed = found ? toInt_(found.data.like_count, 0) : 0;
  var limit = CONFIG.DAILY_LIKE_LIMIT;
  var remaining = Math.max(0, limit - likesUsed);
  return {
    user_id: userId,
    date_ist: todayIst,
    likes_used: likesUsed,
    likes_remaining: remaining,
    daily_limit: limit,
    limit_reached: likesUsed >= limit
  };
}

function findSwipe_(senderId, receiverId) {
  var rows = readAllRows_(CONFIG.SHEETS.SWIPES);
  for (var i = 0; i < rows.length; i++) {
    var sw = rows[i].data;
    if (String(sw.sender_id) === String(senderId) && String(sw.receiver_id) === String(receiverId)) {
      return sw;
    }
  }
  return null;
}

function recordSwipe_(payload) {
  return withLock_(function () {
    var senderId = requireNonEmpty_(payload.sender_id, 'sender_id');
    var receiverId = requireNonEmpty_(payload.receiver_id, 'receiver_id');
    var action = requireNonEmpty_(payload.action, 'action').toUpperCase();

    if (senderId === receiverId) {
      throw new Error('INVALID_SWIPE: Cannot swipe on yourself.');
    }
    if (action !== 'LIKE' && action !== 'PASS') {
      throw new Error('INVALID_SWIPE: Action must be LIKE or PASS.');
    }

    if (isBlockedBetween_(senderId, receiverId)) {
      throw new Error('BLOCKED_USER: Cannot interact with a blocked user.');
    }

    // Check duplicate swipe first — duplicate Likes must NOT consume quota
    var existingSwipe = findSwipe_(senderId, receiverId);
    if (existingSwipe) {
      var currentDaily = getDailyLikesStatus_(senderId);
      var existingMatch = findMatchBetween_(senderId, receiverId);
      return {
        duplicate: true,
        swipe: existingSwipe,
        matched: Boolean(existingMatch),
        match: existingMatch,
        daily_likes: currentDaily
      };
    }

    var todayIst = getTodayIst_();
    var dailyRow = findDailyLikeRow_(senderId, todayIst);
    var likesUsed = dailyRow ? toInt_(dailyRow.data.like_count, 0) : 0;

    if (action === 'LIKE' && likesUsed >= CONFIG.DAILY_LIKE_LIMIT) {
      throw new Error('DAILY_LIKE_LIMIT_REACHED: You have used all 5 Likes for today.');
    }

    var swipeRecord = {
      swipe_id: generateId_('swp'),
      sender_id: senderId,
      receiver_id: receiverId,
      action: action,
      created_at: nowIso_()
    };

    appendRecord_(CONFIG.SHEETS.SWIPES, swipeRecord);

    if (action === 'LIKE') {
      var newCount = likesUsed + 1;
      var dailyRecord = {
        user_id: senderId,
        date_ist: todayIst,
        like_count: newCount
      };
      if (dailyRow) {
        updateRow_(CONFIG.SHEETS.DAILY_LIKES, dailyRow.rowIndex, dailyRecord);
      } else {
        appendRecord_(CONFIG.SHEETS.DAILY_LIKES, dailyRecord);
      }
    }

    var matched = false;
    var createdMatch = null;

    if (action === 'LIKE') {
      var reciprocal = findSwipe_(receiverId, senderId);
      if (reciprocal && String(reciprocal.action).toUpperCase() === 'LIKE') {
        createdMatch = createMatchIfNotExists_(senderId, receiverId);
        matched = true;
      }
    }

    var updatedDaily = getDailyLikesStatus_(senderId);

    return {
      duplicate: false,
      swipe: swipeRecord,
      matched: matched,
      match: createdMatch,
      daily_likes: updatedDaily
    };
  });
}
