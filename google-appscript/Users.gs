/**
 * MatchMe - Up | Users Worksheet Operations
 */

function calculateAgeFromDob_(dobStr) {
  var dob = new Date(dobStr);
  if (isNaN(dob.getTime())) {
    throw new Error('Invalid date_of_birth format. Expected YYYY-MM-DD.');
  }
  var today = new Date();
  var age = today.getFullYear() - dob.getFullYear();
  var m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

function toCoordOrNull_(val) {
  if (val === '' || val === null || val === undefined) return null;
  var n = Number(val);
  return isNaN(n) ? null : n;
}

function formatUserRow_(data) {
  if (!data) return null;
  return {
    user_id: String(data.user_id || ''),
    full_name: String(data.full_name || ''),
    date_of_birth: normalizeDateKey_(data.date_of_birth),
    age: toInt_(data.age, 0),
    gender: String(data.gender || ''),
    university: String(data.university || ''),
    course: String(data.course || ''),
    academic_year: String(data.academic_year || ''),
    profile_completed: toBool_(data.profile_completed),
    created_at: normalizeIso_(data.created_at),
    latitude: toCoordOrNull_(data.latitude),
    longitude: toCoordOrNull_(data.longitude),
    location_label: String(data.location_label || ''),
    location_updated_at: normalizeIso_(data.location_updated_at)
  };
}

function findUserRowById_(userId) {
  var rows = readAllRows_(CONFIG.SHEETS.USERS);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].data.user_id) === String(userId)) {
      return rows[i];
    }
  }
  return null;
}

function getUserById_(userId) {
  requireNonEmpty_(userId, 'user_id');
  var found = findUserRowById_(userId);
  return found ? formatUserRow_(found.data) : null;
}

function upsertUser_(payload) {
  return withLock_(function () {
    var userId = requireNonEmpty_(payload.user_id, 'user_id');
    var fullName = requireNonEmpty_(payload.full_name, 'full_name');
    var dob = requireNonEmpty_(payload.date_of_birth, 'date_of_birth');
    var gender = requireNonEmpty_(payload.gender, 'gender');
    var university = requireNonEmpty_(payload.university, 'university');
    var course = requireNonEmpty_(payload.course, 'course');
    var academicYear = requireNonEmpty_(payload.academic_year, 'academic_year');

    var age = calculateAgeFromDob_(dob);
    if (age < 18) {
      throw new Error('AGE_RESTRICTION: Users must be at least 18 years old.');
    }

    var existing = findUserRowById_(userId);
    var now = nowIso_();

    var existingData = existing ? formatUserRow_(existing.data) : null;
    var lat = payload.latitude !== undefined ? toCoordOrNull_(payload.latitude) : (existingData ? existingData.latitude : null);
    var lng = payload.longitude !== undefined ? toCoordOrNull_(payload.longitude) : (existingData ? existingData.longitude : null);
    var locLabel = payload.location_label !== undefined
      ? String(payload.location_label || '').trim().slice(0, 120)
      : (existingData ? existingData.location_label : '');
    var locUpdatedAt = (payload.latitude !== undefined && lat !== null)
      ? now
      : (existingData ? existingData.location_updated_at : '');

    var record = {
      user_id: userId,
      full_name: fullName,
      date_of_birth: normalizeDateKey_(dob),
      age: age,
      gender: gender,
      university: university,
      course: course,
      academic_year: academicYear,
      profile_completed: payload.profile_completed !== undefined
        ? Boolean(payload.profile_completed)
        : (existing ? toBool_(existing.data.profile_completed) : false),
      created_at: existing ? normalizeIso_(existing.data.created_at) || now : now,
      latitude: lat === null ? '' : lat,
      longitude: lng === null ? '' : lng,
      location_label: locLabel,
      location_updated_at: locUpdatedAt
    };

    if (existing) {
      updateRow_(CONFIG.SHEETS.USERS, existing.rowIndex, record);
    } else {
      appendRecord_(CONFIG.SHEETS.USERS, record);
    }

    return formatUserRow_(record);
  });
}

function updateUserLocation_(payload) {
  return withLock_(function () {
    var userId = requireNonEmpty_(payload.user_id, 'user_id');
    var lat = toCoordOrNull_(payload.latitude);
    var lng = toCoordOrNull_(payload.longitude);

    if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new Error('INVALID_LOCATION: Valid latitude (-90..90) and longitude (-180..180) are required.');
    }

    var existing = findUserRowById_(userId);
    if (!existing) {
      throw new Error('USER_NOT_FOUND: Create your student profile before saving location.');
    }

    var record = formatUserRow_(existing.data);
    record.latitude = lat;
    record.longitude = lng;
    if (payload.location_label !== undefined) {
      record.location_label = String(payload.location_label || '').trim().slice(0, 120);
    }
    record.location_updated_at = nowIso_();

    updateRow_(CONFIG.SHEETS.USERS, existing.rowIndex, record);
    return record;
  });
}

function markUserProfileCompleted_(userId, completed) {
  var existing = findUserRowById_(userId);
  if (!existing) {
    throw new Error('USER_NOT_FOUND: User record does not exist.');
  }
  var record = formatUserRow_(existing.data);
  record.profile_completed = Boolean(completed);
  updateRow_(CONFIG.SHEETS.USERS, existing.rowIndex, record);
  return record;
}

function deleteUserAccount_(userId) {
  return withLock_(function () {
    requireNonEmpty_(userId, 'user_id');

    // 1. Users
    var users = readAllRows_(CONFIG.SHEETS.USERS);
    var keptUsers = [];
    for (var i = 0; i < users.length; i++) {
      if (String(users[i].data.user_id) !== String(userId)) {
        keptUsers.push(users[i].data);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.USERS, keptUsers);

    // 2. Profiles
    var profiles = readAllRows_(CONFIG.SHEETS.PROFILES);
    var keptProfiles = [];
    for (var p = 0; p < profiles.length; p++) {
      if (String(profiles[p].data.user_id) !== String(userId)) {
        keptProfiles.push(profiles[p].data);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.PROFILES, keptProfiles);

    // 3. Swipes
    var swipes = readAllRows_(CONFIG.SHEETS.SWIPES);
    var keptSwipes = [];
    for (var s = 0; s < swipes.length; s++) {
      var sw = swipes[s].data;
      if (String(sw.sender_id) !== String(userId) && String(sw.receiver_id) !== String(userId)) {
        keptSwipes.push(sw);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.SWIPES, keptSwipes);

    // 4. Matches (collect match IDs to remove associated messages too)
    var matches = readAllRows_(CONFIG.SHEETS.MATCHES);
    var keptMatches = [];
    var removedMatchIds = {};
    for (var m = 0; m < matches.length; m++) {
      var mt = matches[m].data;
      if (String(mt.user1_id) === String(userId) || String(mt.user2_id) === String(userId)) {
        removedMatchIds[String(mt.match_id)] = true;
      } else {
        keptMatches.push(mt);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.MATCHES, keptMatches);

    // 5. Messages
    var messages = readAllRows_(CONFIG.SHEETS.MESSAGES);
    var keptMessages = [];
    for (var msg = 0; msg < messages.length; msg++) {
      var ms = messages[msg].data;
      if (String(ms.sender_id) !== String(userId) && !removedMatchIds[String(ms.match_id)]) {
        keptMessages.push(ms);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.MESSAGES, keptMessages);

    // 6. DailyLikes
    var likes = readAllRows_(CONFIG.SHEETS.DAILY_LIKES);
    var keptLikes = [];
    for (var dl = 0; dl < likes.length; dl++) {
      if (String(likes[dl].data.user_id) !== String(userId)) {
        keptLikes.push(likes[dl].data);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.DAILY_LIKES, keptLikes);

    // 7. Blocks
    var blocks = readAllRows_(CONFIG.SHEETS.BLOCKS);
    var keptBlocks = [];
    for (var b = 0; b < blocks.length; b++) {
      var bl = blocks[b].data;
      if (String(bl.blocker_id) !== String(userId) && String(bl.blocked_user_id) !== String(userId)) {
        keptBlocks.push(bl);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.BLOCKS, keptBlocks);

    // 8. Reports (preserve audit trail or remove user references)
    var reports = readAllRows_(CONFIG.SHEETS.REPORTS);
    var keptReports = [];
    for (var r = 0; r < reports.length; r++) {
      var rp = reports[r].data;
      if (String(rp.reporter_id) !== String(userId) && String(rp.reported_user_id) !== String(userId)) {
        keptReports.push(rp);
      }
    }
    rewriteSheetRecords_(CONFIG.SHEETS.REPORTS, keptReports);

    return { deletedUserId: userId, status: 'DELETED' };
  });
}
