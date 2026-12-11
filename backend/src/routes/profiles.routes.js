const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const profilesController = require('../controllers/profiles.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/discover', profilesController.getDiscover);
router.get('/:id', profilesController.getProfileById);
router.put('/:id', profilesController.updateProfile);

module.exports = router;
