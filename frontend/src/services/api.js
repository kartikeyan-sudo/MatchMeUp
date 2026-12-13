import apiClient from './apiClient';

export const api = {
  // Auth (SMTP-backed signup & email verification)
  authSignup: (payload) => apiClient.post('/auth/signup', payload).then((r) => r.data.data),
  resendVerification: (payload) =>
    apiClient.post('/auth/resend-verification', payload).then((r) => r.data.data),

  // Users
  createUser: (payload) => apiClient.post('/users', payload).then((r) => r.data.data),
  getMe: () => apiClient.get('/users/me').then((r) => r.data.data),
  updateMe: (payload) => apiClient.put('/users/me', payload).then((r) => r.data.data),
  updateLocation: (payload) => apiClient.put('/users/me/location', payload).then((r) => r.data.data),
  deleteMe: () => apiClient.delete('/users/me').then((r) => r.data.data),

  // Profiles & Discover
  getDiscover: (limit = 25, maxDistanceKm = undefined) =>
    apiClient
      .get('/profiles/discover', {
        params: {
          limit,
          ...(maxDistanceKm !== undefined ? { maxDistanceKm } : {})
        }
      })
      .then((r) => r.data.data),
  getProfileById: (id) => apiClient.get(`/profiles/${id}`).then((r) => r.data.data),
  updateProfile: (id, payload) => apiClient.put(`/profiles/${id}`, payload).then((r) => r.data.data),

  // Images (Signed Cloudinary uploads through backend)
  getImageSignature: () => apiClient.post('/images/signature').then((r) => r.data.data),
  uploadImage: (file, replacePublicId = '') => {
    const formData = new FormData();
    formData.append('image', file);
    if (replacePublicId) {
      formData.append('replace_public_id', replacePublicId);
    }
    return apiClient
      .post('/images/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      .then((r) => r.data.data);
  },
  deleteImage: (publicId) =>
    apiClient.post('/images/delete', { publicId }).then((r) => r.data.data),

  // Swipes & Daily Likes
  recordSwipe: (receiverId, action) =>
    apiClient.post('/swipes', { receiver_id: receiverId, action }).then((r) => r.data.data),
  getDailyLikes: () => apiClient.get('/swipes/daily-likes').then((r) => r.data.data),

  // Matches
  getMatches: () => apiClient.get('/matches').then((r) => r.data.data),
  getMatchById: (matchId) => apiClient.get(`/matches/${matchId}`).then((r) => r.data.data),

  // Messages
  getMessages: (matchId) => apiClient.get(`/messages/${matchId}`).then((r) => r.data.data),
  sendMessage: (matchId, message) =>
    apiClient.post(`/messages/${matchId}`, { message }).then((r) => r.data.data),

  // Safety
  blockUser: (blockedUserId) =>
    apiClient.post('/blocks', { blocked_user_id: blockedUserId }).then((r) => r.data.data),
  getBlocks: () => apiClient.get('/blocks').then((r) => r.data.data),
  unblockUser: (userId) => apiClient.delete(`/blocks/${userId}`).then((r) => r.data.data),
  createReport: (payload) => apiClient.post('/reports', payload).then((r) => r.data.data),

  // Admin Moderation
  adminListReports: (status = '') =>
    apiClient.get('/admin/reports', { params: status ? { status } : {} }).then((r) => r.data.data),
  adminUpdateReportStatus: (reportId, status) =>
    apiClient.patch(`/admin/reports/${reportId}`, { status }).then((r) => r.data.data),
  adminDeleteUser: (userId) =>
    apiClient.delete(`/admin/users/${userId}`).then((r) => r.data.data),
  adminTriggerCleanup: () =>
    apiClient.post('/admin/cleanup-messages').then((r) => r.data.data)
};
