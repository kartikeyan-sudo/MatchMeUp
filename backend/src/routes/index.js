const express = require('express');
const authRoutes = require('./auth.routes');
const usersRoutes = require('./users.routes');
const profilesRoutes = require('./profiles.routes');
const imagesRoutes = require('./images.routes');
const swipesRoutes = require('./swipes.routes');
const matchesRoutes = require('./matches.routes');
const messagesRoutes = require('./messages.routes');
const safetyRoutes = require('./safety.routes');
const { getIstDateKey } = require('../utils/date');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'MatchMe - Up API',
      status: 'ok',
      date_ist: getIstDateKey()
    }
  });
});

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/profiles', profilesRoutes);
router.use('/images', imagesRoutes);
router.use('/swipes', swipesRoutes);
router.use('/matches', matchesRoutes);
router.use('/messages', messagesRoutes);
router.use('/', safetyRoutes);

module.exports = router;
