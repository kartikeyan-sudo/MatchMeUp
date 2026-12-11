const databaseService = require('../services/database.service');
const { AppError } = require('../utils/errors');

const createSwipe = async (req, res, next) => {
  try {
    const receiverId = req.body.receiver_id ? String(req.body.receiver_id).trim() : '';
    const action = req.body.action ? String(req.body.action).trim().toUpperCase() : '';

    if (!receiverId) {
      return next(new AppError('receiver_id is required.', 400, 'VALIDATION_ERROR'));
    }
    if (action !== 'LIKE' && action !== 'PASS') {
      return next(new AppError('action must be LIKE or PASS.', 400, 'VALIDATION_ERROR'));
    }
    if (receiverId === req.user.id) {
      return next(new AppError('You cannot swipe on your own profile.', 400, 'INVALID_SWIPE'));
    }

    const result = await databaseService.recordSwipe({
      senderId: req.user.id,
      receiverId,
      action
    });

    if (result.matched && result.match) {
      const partner = await databaseService.getUserWithProfile(receiverId);
      if (partner) {
        result.match.partner = {
          user_id: partner.user_id,
          full_name: partner.full_name,
          age: partner.age,
          university: partner.university,
          course: partner.course,
          academic_year: partner.academic_year,
          photo_urls: partner.photo_urls
        };
      }
    }

    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
};

const getDailyLikes = async (req, res, next) => {
  try {
    const status = await databaseService.getDailyLikes(req.user.id);
    return res.json({ success: true, data: status });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createSwipe,
  getDailyLikes
};
