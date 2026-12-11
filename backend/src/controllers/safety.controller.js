const databaseService = require('../services/database.service');
const cloudinaryService = require('../services/cloudinary.service');
const { getSupabaseAdminClient } = require('../config/supabase');
const { AppError } = require('../utils/errors');

const REPORT_REASONS = [
  'Fake profiles',
  'Harassment',
  'Inappropriate content',
  'Impersonation',
  'Spam',
  'Other'
];

const blockUser = async (req, res, next) => {
  try {
    const blockedUserId = req.body.blocked_user_id ? String(req.body.blocked_user_id).trim() : '';
    if (!blockedUserId) {
      return next(new AppError('blocked_user_id is required.', 400, 'VALIDATION_ERROR'));
    }
    if (blockedUserId === req.user.id) {
      return next(new AppError('You cannot block yourself.', 400, 'INVALID_BLOCK'));
    }

    const result = await databaseService.blockUser(req.user.id, blockedUserId);
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const unblockUser = async (req, res, next) => {
  try {
    const blockedUserId = req.params.userId;
    const result = await databaseService.unblockUser(req.user.id, blockedUserId);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const getBlocks = async (req, res, next) => {
  try {
    const blocks = await databaseService.getMyBlocks(req.user.id);
    return res.json({ success: true, data: blocks });
  } catch (err) {
    return next(err);
  }
};

const createReport = async (req, res, next) => {
  try {
    const reportedUserId = req.body.reported_user_id ? String(req.body.reported_user_id).trim() : '';
    const reason = req.body.reason ? String(req.body.reason).trim() : '';
    const description = req.body.description ? String(req.body.description).trim() : '';

    if (!reportedUserId) {
      return next(new AppError('reported_user_id is required.', 400, 'VALIDATION_ERROR'));
    }
    if (!REPORT_REASONS.includes(reason)) {
      return next(
        new AppError(`Reason must be one of: ${REPORT_REASONS.join(', ')}`, 400, 'VALIDATION_ERROR')
      );
    }

    const report = await databaseService.createReport({
      reporterId: req.user.id,
      reportedUserId,
      reason,
      description
    });

    return res.status(201).json({ success: true, data: report });
  } catch (err) {
    return next(err);
  }
};

const adminListReports = async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status).toUpperCase() : '';
    const reports = await databaseService.listReports(status);
    return res.json({ success: true, data: reports });
  } catch (err) {
    return next(err);
  }
};

const adminUpdateReportStatus = async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const status = req.body.status ? String(req.body.status).toUpperCase() : '';
    const updated = await databaseService.updateReportStatus(reportId, status);
    return res.json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
};

const adminDeleteUser = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId;
    const existing = await databaseService.getUserWithProfile(targetUserId);

    if (existing?.photo_public_ids?.length) {
      await cloudinaryService.deleteManyCloudinaryImages(existing.photo_public_ids);
    }

    await databaseService.deleteUserAccount(targetUserId);

    const supabaseAdmin = getSupabaseAdminClient();
    await supabaseAdmin.auth.admin.deleteUser(targetUserId).catch(() => null);

    return res.json({
      success: true,
      data: { deletedUserId: targetUserId }
    });
  } catch (err) {
    return next(err);
  }
};

const adminTriggerCleanup = async (req, res, next) => {
  try {
    const result = await databaseService.cleanupExpiredMessages();
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  REPORT_REASONS,
  blockUser,
  unblockUser,
  getBlocks,
  createReport,
  adminListReports,
  adminUpdateReportStatus,
  adminDeleteUser,
  adminTriggerCleanup
};
