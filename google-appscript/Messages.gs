/**
 * MatchMe - Up | Messages Worksheet (6-Message Limit & 7-Day TTL)
 */

function formatMessageRow_(data) {
  if (!data) return null;
  return {
    message_id: String(data.message_id || ''),
    match_id: String(data.match_id || ''),
    sender_id: String(data.sender_id || ''),
    message: String(data.message || ''),
    created_at: normalizeIso_(data.created_at),
    expires_at: normalizeIso_(data.expires_at)
  };
}

function getMessagesForMatch_(matchId, requesterId) {
  var match = getMatchById_(matchId, requesterId);
  var nowMs = new Date().getTime();
  var allMessages = readAllRows_(CONFIG.SHEETS.MESSAGES);
  var items = [];

  for (var i = 0; i < allMessages.length; i++) {
    var msg = formatMessageRow_(allMessages[i].data);
    if (msg.match_id !== String(matchId)) continue;
    var expMs = msg.expires_at ? new Date(msg.expires_at).getTime() : 0;
    if (expMs && expMs <= nowMs) continue;
    items.push(msg);
  }

  items.sort(function (a, b) {
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  return {
    match: match,
    messages: items
  };
}

function sendMessage_(payload) {
  return withLock_(function () {
    var matchId = requireNonEmpty_(payload.match_id, 'match_id');
    var senderId = requireNonEmpty_(payload.sender_id, 'sender_id');
    var text = requireNonEmpty_(payload.message, 'message');

    if (text.length > 1000) {
      throw new Error('MESSAGE_TOO_LONG: Message cannot exceed 1000 characters.');
    }

    var matchRow = findMatchRowById_(matchId);
    if (!matchRow) {
      throw new Error('MATCH_NOT_FOUND: Match does not exist.');
    }

    var match = formatMatchRow_(matchRow.data);
    if (match.user1_id !== String(senderId) && match.user2_id !== String(senderId)) {
      throw new Error('FORBIDDEN: Sender does not belong to this match.');
    }

    var partnerId = match.user1_id === String(senderId) ? match.user2_id : match.user1_id;
    if (isBlockedBetween_(senderId, partnerId)) {
      throw new Error('BLOCKED_USER: Cannot send messages to a blocked user.');
    }

    if (match.message_count >= CONFIG.MAX_MATCH_MESSAGES || match.chat_status === 'LOCKED') {
      throw new Error('CHAT_LIMIT_REACHED: Your 6 introductory messages are over.');
    }

    var now = new Date();
    var expires = new Date(now.getTime() + CONFIG.MESSAGE_TTL_DAYS * 24 * 60 * 60 * 1000);

    var messageRecord = {
      message_id: generateId_('msg'),
      match_id: matchId,
      sender_id: senderId,
      message: text,
      created_at: now.toISOString(),
      expires_at: expires.toISOString()
    };

    appendRecord_(CONFIG.SHEETS.MESSAGES, messageRecord);

    var newCount = match.message_count + 1;
    var newStatus = newCount >= CONFIG.MAX_MATCH_MESSAGES ? 'LOCKED' : 'ACTIVE';

    var updatedMatchRow = {
      match_id: match.match_id,
      user1_id: match.user1_id,
      user2_id: match.user2_id,
      message_count: newCount,
      chat_status: newStatus,
      created_at: match.created_at
    };

    updateRow_(CONFIG.SHEETS.MATCHES, matchRow.rowIndex, updatedMatchRow);

    return {
      message: messageRecord,
      match: formatMatchRow_(updatedMatchRow)
    };
  });
}

/**
 * Permanently deletes messages whose expires_at <= now.
 * Safe to invoke repeatedly from Express cron OR Apps Script time-driven trigger.
 * Never logs message content.
 */
function cleanupExpiredMessages() {
  return withLock_(function () {
    var nowMs = new Date().getTime();
    var allMessages = readAllRows_(CONFIG.SHEETS.MESSAGES);
    var kept = [];
    var deletedCount = 0;

    for (var i = 0; i < allMessages.length; i++) {
      var msg = formatMessageRow_(allMessages[i].data);
      var expMs = msg.expires_at ? new Date(msg.expires_at).getTime() : 0;
      if (expMs && expMs <= nowMs) {
        deletedCount++;
      } else {
        kept.push(allMessages[i].data);
      }
    }

    if (deletedCount > 0) {
      rewriteSheetRecords_(CONFIG.SHEETS.MESSAGES, kept);
    }

    return {
      deleted_count: deletedCount,
      remaining_count: kept.length,
      executed_at: nowIso_()
    };
  });
}
