const databaseService = require('../services/database.service');

const getMatches = async (req, res, next) => {
  try {
    const matches = await databaseService.getUserMatches(req.user.id);
    const activeMatches = matches.filter((m) => m.chat_status !== 'LOCKED' && m.messages_remaining > 0);
    const lockedMatches = matches.filter((m) => m.chat_status === 'LOCKED' || m.messages_remaining <= 0);

    return res.json({
      success: true,
      data: {
        matches,
        activeMatches,
        lockedMatches
      }
    });
  } catch (err) {
    return next(err);
  }
};

const getMatchById = async (req, res, next) => {
  try {
    const match = await databaseService.getMatchById(req.params.matchId, req.user.id);
    return res.json({ success: true, data: match });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getMatches,
  getMatchById
};
