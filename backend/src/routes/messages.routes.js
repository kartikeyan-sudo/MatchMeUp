const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const messagesController = require('../controllers/messages.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/:matchId', messagesController.getMessages);
router.post('/:matchId', messagesController.sendMessage);

module.exports = router;
