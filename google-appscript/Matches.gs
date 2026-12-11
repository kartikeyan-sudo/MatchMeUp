/**
 * MatchMe - Up | Matches Worksheet Operations
 */

function formatMatchRow_(data) {
  if (!data) return null;
  var msgCount = toInt_(data.message_count, 0);
  var status = String(data.chat_status || 'ACTIVE').toUpperCase();
  if (msgCount >= CONFIG.MAX_MATCH_MESSAGES) {
    status = 'LOCKED';
  }
  return {
    match_id: String(data.match_id || ''),
    user1_id: String(data.user1_id || ''),
    user2_id: String(data.user2_id || ''),
    message_count: msgCount,
    messages_remaining: Math.max(0, CONFIG.MAX_MATCH_MESSAGES - msgCount),
    chat_status: status,
    created_at: normalizeIso_(data.created_at)
  };
}

function findMatchRowById_(matchId) {
  var rows = readAllRows_(CONFIG.SHEETS.MATCHES);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].data.match_id) === String(matchId)) {
      return rows[i];
    }
  }
  return null;
}

function findMatchBetween_(userA, userB) {
  var rows = readAllRows_(CONFIG.SHEETS.MATCHES);
  for (var i = 0; i < rows.length; i++) {
    var m = rows[i].data;
    var pair1 = String(m.user1_id) === String(userA) && String(m.user2_id) === String(userB);
    var pair2 = String(m.user1_id) === String(userB) && String(m.user2_id) === String(userA);
    if (pair1 || pair2) {
      return formatMatchRow_(m);
    }
  }
  return null;
}

function createMatchIfNotExists_(userA, userB) {
  var existing = findMatchBetween_(userA, userB);
  if (existing) {
    return existing;
  }
  // Canonical ordering prevents subtle duplicates
  var sorted = [String(userA), String(userB)].sort();
  var record = {
    match_id: generateId_('mch'),
    user1_id: sorted[0],
    user2_id: sorted[1],
    message_count: 0,
    chat_status: 'ACTIVE',
    created_at: nowIso_()
  };
  appendRecord_(CONFIG.SHEETS.MATCHES, record);
  return formatMatchRow_(record);
}

function getUserMatches_(userId) {
  requireNonEmpty_(userId, 'user_id');

  var matchRows = readAllRows_(CONFIG.SHEETS.MATCHES);
  var userRows = readAllRows_(CONFIG.SHEETS.USERS);
  var profileRows = readAllRows_(CONFIG.SHEETS.PROFILES);
  var blockSet = getBlockedSetForUser_(userId);

  var userMap = {};
  for (var u = 0; u < userRows.length; u++) {
    var formattedU = formatUserRow_(userRows[u].data);
    userMap[formattedU.user_id] = formattedU;
  }

  var profileMap = {};
  for (var p = 0; p < profileRows.length; p++) {
    var formattedP = formatProfileRow_(profileRows[p].data);
    profileMap[formattedP.user_id] = formattedP;
  }

  var results = [];
  for (var i = 0; i < matchRows.length; i++) {
    var m = formatMatchRow_(matchRows[i].data);
    var partnerId = null;
    if (m.user1_id === String(userId)) {
      partnerId = m.user2_id;
    } else if (m.user2_id === String(userId)) {
      partnerId = m.user1_id;
    }
    if (!partnerId) continue;
    if (blockSet[partnerId]) continue;

    var partnerUser = userMap[partnerId];
    var partnerProfile = profileMap[partnerId];
    if (!partnerUser) continue;

    m.partner = {
      user_id: partnerUser.user_id,
      full_name: partnerUser.full_name,
      age: partnerUser.age,
      gender: partnerUser.gender,
      university: partnerUser.university,
      course: partnerUser.course,
      academic_year: partnerUser.academic_year,
      bio: partnerProfile ? partnerProfile.bio : '',
      interests: partnerProfile ? partnerProfile.interests : [],
      photo_urls: partnerProfile ? partnerProfile.photo_urls : []
    };
    results.push(m);
  }

  results.sort(function (a, b) {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return results;
}

function getMatchById_(matchId, requesterId) {
  requireNonEmpty_(matchId, 'match_id');
  requireNonEmpty_(requesterId, 'requester_id');

  var found = findMatchRowById_(matchId);
  if (!found) {
    throw new Error('MATCH_NOT_FOUND: Match does not exist.');
  }

  var match = formatMatchRow_(found.data);
  if (match.user1_id !== String(requesterId) && match.user2_id !== String(requesterId)) {
    throw new Error('FORBIDDEN: You do not belong to this match.');
  }

  var partnerId = match.user1_id === String(requesterId) ? match.user2_id : match.user1_id;
  if (isBlockedBetween_(requesterId, partnerId)) {
    throw new Error('BLOCKED_USER: This conversation is unavailable.');
  }

  var partner = getFullProfileById_(partnerId);
  match.partner = partner ? {
    user_id: partner.user_id,
    full_name: partner.full_name,
    age: partner.age,
    gender: partner.gender,
    university: partner.university,
    course: partner.course,
    academic_year: partner.academic_year,
    bio: partner.bio,
    interests: partner.interests,
    photo_urls: partner.photo_urls
  } : null;

  return match;
}
