const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth.middleware');
const safetyController = require('../controllers/safety.controller');

const router = express.Router();

router.use(requireAuth);

// User safety
router.post('/blocks', safetyController.blockUser);
router.get('/blocks', safetyController.getBlocks);
router.delete('/blocks/:userId', safetyController.unblockUser);
router.post('/reports', safetyController.createReport);

// Admin moderation
router.get('/admin/reports', requireAdmin, safetyController.adminListReports);
router.patch('/admin/reports/:reportId', requireAdmin, safetyController.adminUpdateReportStatus);
router.delete('/admin/users/:userId', requireAdmin, safetyController.adminDeleteUser);
router.post('/admin/cleanup-messages', requireAdmin, safetyController.adminTriggerCleanup);

module.exports = router;
