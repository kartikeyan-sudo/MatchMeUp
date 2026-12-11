const databaseService = require('../services/database.service');
const { AppError } = require('../utils/errors');

const getMessages = async (req, res, next) => {
  try {
    const result = await databaseService.getMessages(req.params.matchId, req.user.id);
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const text = req.body.message ? String(req.body.message).trim() : '';
    if (!text) {
      return next(new AppError('Message cannot be empty.', 400, 'VALIDATION_ERROR'));
    }
    if (text.length > 1000) {
      return next(new AppError('Message cannot exceed 1000 characters.', 400, 'MESSAGE_TOO_LONG'));
    }

    const result = await databaseService.sendMessage({
      matchId: req.params.matchId,
      senderId: req.user.id,
      message: text
    });

    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getMessages,
  sendMessage
};
