const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const swipesController = require('../controllers/swipes.controller');

const router = express.Router();

router.use(requireAuth);

router.post('/', swipesController.createSwipe);
router.get('/daily-likes', swipesController.getDailyLikes);

module.exports = router;
