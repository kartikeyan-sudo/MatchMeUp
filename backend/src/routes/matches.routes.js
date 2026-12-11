const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const matchesController = require('../controllers/matches.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', matchesController.getMatches);
router.get('/:matchId', matchesController.getMatchById);

module.exports = router;
