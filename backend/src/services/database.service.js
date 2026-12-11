const { callAppsScript } = require('./appsScript.service');

/**
 * Modular database repository layer.
 * Currently backed by Google Apps Script + Google Sheets.
 * Designed so all callers remain isolated from storage details
 * to simplify future migration to PostgreSQL.
 */
const databaseService = {
  // Users
  upsertUser: (userData) => callAppsScript('upsertUser', userData),
  updateUserLocation: ({ userId, latitude, longitude, locationLabel }) =>
    callAppsScript('updateUserLocation', {
      user_id: userId,
      latitude,
      longitude,
      location_label: locationLabel
    }),
  getUserWithProfile: (userId) => callAppsScript('getUser', { user_id: userId }),
  deleteUserAccount: (userId) => callAppsScript('deleteUserAccount', { user_id: userId }),

  // Profiles & Discovery
  upsertProfile: (profileData) => callAppsScript('upsertProfile', profileData),
  getDiscoverProfiles: (userId, limit = 25, maxDistanceKm = undefined) =>
    callAppsScript('getDiscoverProfiles', {
      user_id: userId,
      limit,
      ...(maxDistanceKm !== undefined ? { max_distance_km: maxDistanceKm } : {})
    }),

  // Swipes & Daily Likes
  getDailyLikes: (userId) => callAppsScript('getDailyLikes', { user_id: userId }),
  recordSwipe: ({ senderId, receiverId, action }) =>
    callAppsScript('recordSwipe', {
      sender_id: senderId,
      receiver_id: receiverId,
      action
    }),

  // Matches
  getUserMatches: (userId) => callAppsScript('getUserMatches', { user_id: userId }),
  getMatchById: (matchId, requesterId) =>
    callAppsScript('getMatchById', { match_id: matchId, requester_id: requesterId }),

  // Messages
  getMessages: (matchId, requesterId) =>
    callAppsScript('getMessages', { match_id: matchId, requester_id: requesterId }),
  sendMessage: ({ matchId, senderId, message }) =>
    callAppsScript('sendMessage', {
      match_id: matchId,
      sender_id: senderId,
      message
    }),
  cleanupExpiredMessages: () => callAppsScript('cleanupExpiredMessages', {}),

  // Blocks
  blockUser: (blockerId, blockedUserId) =>
    callAppsScript('blockUser', {
      blocker_id: blockerId,
      blocked_user_id: blockedUserId
    }),
  unblockUser: (blockerId, blockedUserId) =>
    callAppsScript('unblockUser', {
      blocker_id: blockerId,
      blocked_user_id: blockedUserId
    }),
  getMyBlocks: (userId) => callAppsScript('getMyBlocks', { user_id: userId }),

  // Reports & Admin Moderation
  createReport: ({ reporterId, reportedUserId, reason, description }) =>
    callAppsScript('createReport', {
      reporter_id: reporterId,
      reported_user_id: reportedUserId,
      reason,
      description
    }),
  listReports: (status = '') => callAppsScript('listReports', { status }),
  updateReportStatus: (reportId, status) =>
    callAppsScript('updateReportStatus', { report_id: reportId, status })
};

module.exports = databaseService;
