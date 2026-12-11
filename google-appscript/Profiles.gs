/**
 * MatchMe - Up | Profiles Worksheet & Discovery Query Operations
 */

function formatProfileRow_(data) {
  if (!data) return null;
  return {
    user_id: String(data.user_id || ''),
    bio: String(data.bio || ''),
    interests: parseJsonSafe_(data.interests, []),
    preferences: parseJsonSafe_(data.preferences, { interestedIn: ['Everyone'], minAge: 18, maxAge: 35 }),
    photo_urls: parseJsonSafe_(data.photo_urls, []),
    photo_public_ids: parseJsonSafe_(data.photo_public_ids, []),
    updated_at: normalizeIso_(data.updated_at)
  };
}

function findProfileRowById_(userId) {
  var rows = readAllRows_(CONFIG.SHEETS.PROFILES);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].data.user_id) === String(userId)) {
      return rows[i];
    }
  }
  return null;
}

function mergeUserAndProfile_(userObj, profileObj) {
  if (!userObj) return null;
  var p = profileObj || {
    bio: '',
    interests: [],
    preferences: { interestedIn: ['Everyone'], minAge: 18, maxAge: 35 },
    photo_urls: [],
    photo_public_ids: [],
    updated_at: ''
  };
  return {
    user_id: userObj.user_id,
    full_name: userObj.full_name,
    date_of_birth: userObj.date_of_birth,
    age: userObj.age,
    gender: userObj.gender,
    university: userObj.university,
    course: userObj.course,
    academic_year: userObj.academic_year,
    profile_completed: userObj.profile_completed,
    created_at: userObj.created_at,
    latitude: userObj.latitude,
    longitude: userObj.longitude,
    location_label: userObj.location_label,
    location_updated_at: userObj.location_updated_at,
    bio: p.bio,
    interests: p.interests,
    preferences: p.preferences,
    photo_urls: p.photo_urls,
    photo_public_ids: p.photo_public_ids,
    updated_at: p.updated_at
  };
}

function getFullProfileById_(userId) {
  requireNonEmpty_(userId, 'user_id');
  var userObj = getUserById_(userId);
  if (!userObj) return null;
  var profileRow = findProfileRowById_(userId);
  var profileObj = profileRow ? formatProfileRow_(profileRow.data) : null;
  return mergeUserAndProfile_(userObj, profileObj);
}

function upsertProfile_(payload) {
  return withLock_(function () {
    var userId = requireNonEmpty_(payload.user_id, 'user_id');
    var userRow = findUserRowById_(userId);
    if (!userRow) {
      throw new Error('USER_NOT_FOUND: Create user profile details before saving profile media/bio.');
    }

    var existingRow = findProfileRowById_(userId);
    var existing = existingRow ? formatProfileRow_(existingRow.data) : null;

    var bio = payload.bio !== undefined ? String(payload.bio).trim() : (existing ? existing.bio : '');
    var interests = Array.isArray(payload.interests) ? payload.interests : (existing ? existing.interests : []);
    var preferences = payload.preferences && typeof payload.preferences === 'object'
      ? payload.preferences
      : (existing ? existing.preferences : { interestedIn: ['Everyone'], minAge: 18, maxAge: 35 });
    var photoUrls = Array.isArray(payload.photo_urls) ? payload.photo_urls : (existing ? existing.photo_urls : []);
    var photoPublicIds = Array.isArray(payload.photo_public_ids)
      ? payload.photo_public_ids
      : (existing ? existing.photo_public_ids : []);

    var record = {
      user_id: userId,
      bio: bio,
      interests: JSON.stringify(interests),
      preferences: JSON.stringify(preferences),
      photo_urls: JSON.stringify(photoUrls),
      photo_public_ids: JSON.stringify(photoPublicIds),
      updated_at: nowIso_()
    };

    if (existingRow) {
      updateRow_(CONFIG.SHEETS.PROFILES, existingRow.rowIndex, record);
    } else {
      appendRecord_(CONFIG.SHEETS.PROFILES, record);
    }

    var hasRequiredProfileData = bio.length > 0 && photoUrls.length > 0 && interests.length > 0;
    var userObj = formatUserRow_(userRow.data);
    if (payload.profile_completed !== undefined) {
      userObj = markUserProfileCompleted_(userId, Boolean(payload.profile_completed));
    } else if (hasRequiredProfileData && !userObj.profile_completed) {
      userObj = markUserProfileCompleted_(userId, true);
    }

    return mergeUserAndProfile_(userObj, formatProfileRow_(record));
  });
}

function matchesGenderPreference_(viewerGender, viewerPrefs, candidateGender, candidatePrefs) {
  var viewerTargets = (viewerPrefs && Array.isArray(viewerPrefs.interestedIn) && viewerPrefs.interestedIn.length > 0)
    ? viewerPrefs.interestedIn
    : ['Everyone'];

  var viewerWantsCandidate = false;
  for (var i = 0; i < viewerTargets.length; i++) {
    var pref = String(viewerTargets[i]).toLowerCase();
    if (pref === 'everyone' || pref === 'all' || pref === String(candidateGender).toLowerCase()) {
      viewerWantsCandidate = true;
      break;
    }
  }
  if (!viewerWantsCandidate) return false;

  // Respect candidate's preferences if set
  var candidateTargets = (candidatePrefs && Array.isArray(candidatePrefs.interestedIn) && candidatePrefs.interestedIn.length > 0)
    ? candidatePrefs.interestedIn
    : ['Everyone'];

  for (var j = 0; j < candidateTargets.length; j++) {
    var cPref = String(candidateTargets[j]).toLowerCase();
    if (cPref === 'everyone' || cPref === 'all' || cPref === String(viewerGender).toLowerCase()) {
      return true;
    }
  }
  return false;
}

function haversineKm_(lat1, lon1, lat2, lon2) {
  var toRad = function (deg) { return (deg * Math.PI) / 180; };
  var R = 6371;
  var dLat = toRad(lat2 - lat1);
  var dLon = toRad(lon2 - lon1);
  var a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getDiscoverProfiles_(payload) {
  var userId = requireNonEmpty_(payload.user_id, 'user_id');
  var limit = toInt_(payload.limit, 25);
  if (limit < 1 || limit > 100) limit = 25;

  var me = getFullProfileById_(userId);
  if (!me || !me.profile_completed) {
    return [];
  }

  var rawMaxDist = payload.max_distance_km !== undefined
    ? payload.max_distance_km
    : (me.preferences && me.preferences.maxDistanceKm !== undefined ? me.preferences.maxDistanceKm : 0);
  var maxDistanceKm = toInt_(rawMaxDist, 0);
  var meHasLoc = me.latitude !== null && me.longitude !== null;

  var allUsers = readAllRows_(CONFIG.SHEETS.USERS);
  var allProfiles = readAllRows_(CONFIG.SHEETS.PROFILES);
  var allSwipes = readAllRows_(CONFIG.SHEETS.SWIPES);
  var allMatches = readAllRows_(CONFIG.SHEETS.MATCHES);
  var allBlocks = readAllRows_(CONFIG.SHEETS.BLOCKS);

  // Build exclusion set
  var excluded = {};
  excluded[String(userId)] = true;

  for (var s = 0; s < allSwipes.length; s++) {
    if (String(allSwipes[s].data.sender_id) === String(userId)) {
      excluded[String(allSwipes[s].data.receiver_id)] = true;
    }
  }

  for (var m = 0; m < allMatches.length; m++) {
    var mt = allMatches[m].data;
    if (String(mt.user1_id) === String(userId)) {
      excluded[String(mt.user2_id)] = true;
    } else if (String(mt.user2_id) === String(userId)) {
      excluded[String(mt.user1_id)] = true;
    }
  }

  for (var b = 0; b < allBlocks.length; b++) {
    var bl = allBlocks[b].data;
    if (String(bl.blocker_id) === String(userId)) {
      excluded[String(bl.blocked_user_id)] = true;
    } else if (String(bl.blocked_user_id) === String(userId)) {
      excluded[String(bl.blocker_id)] = true;
    }
  }

  // Index profiles by user_id
  var profileMap = {};
  for (var p = 0; p < allProfiles.length; p++) {
    var formattedProfile = formatProfileRow_(allProfiles[p].data);
    profileMap[formattedProfile.user_id] = formattedProfile;
  }

  var minAge = (me.preferences && me.preferences.minAge) ? toInt_(me.preferences.minAge, 18) : 18;
  var maxAge = (me.preferences && me.preferences.maxAge) ? toInt_(me.preferences.maxAge, 99) : 99;
  if (minAge < 18) minAge = 18;

  var results = [];
  for (var u = 0; u < allUsers.length; u++) {
    var candidateUser = formatUserRow_(allUsers[u].data);
    if (excluded[candidateUser.user_id]) continue;
    if (!candidateUser.profile_completed) continue;
    if (candidateUser.age < 18) continue;
    if (candidateUser.age < minAge || candidateUser.age > maxAge) continue;

    var candidateProfile = profileMap[candidateUser.user_id];
    if (!candidateProfile || !candidateProfile.photo_urls || candidateProfile.photo_urls.length === 0) {
      continue;
    }

    if (!matchesGenderPreference_(me.gender, me.preferences, candidateUser.gender, candidateProfile.preferences)) {
      continue;
    }

    var distanceKm = null;
    if (meHasLoc && candidateUser.latitude !== null && candidateUser.longitude !== null) {
      distanceKm = Math.round(haversineKm_(me.latitude, me.longitude, candidateUser.latitude, candidateUser.longitude) * 10) / 10;
      if (maxDistanceKm > 0 && distanceKm > maxDistanceKm) {
        continue;
      }
    }

    // Omit sensitive fields like date_of_birth, raw coordinates, and photo_public_ids from public discover cards
    results.push({
      user_id: candidateUser.user_id,
      full_name: candidateUser.full_name,
      age: candidateUser.age,
      gender: candidateUser.gender,
      university: candidateUser.university,
      course: candidateUser.course,
      academic_year: candidateUser.academic_year,
      bio: candidateProfile.bio,
      interests: candidateProfile.interests,
      photo_urls: candidateProfile.photo_urls,
      distance_km: distanceKm,
      location_label: candidateUser.location_label || ''
    });
  }

  // Sort closest nearby profiles first, followed by profiles without location
  results.sort(function (a, b) {
    if (a.distance_km !== null && b.distance_km !== null) {
      return a.distance_km - b.distance_km;
    }
    if (a.distance_km !== null) return -1;
    if (b.distance_km !== null) return 1;
    return 0;
  });

  return results.slice(0, limit);
}
