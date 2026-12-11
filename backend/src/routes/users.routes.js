const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const usersController = require('../controllers/users.controller');

const router = express.Router();

router.use(requireAuth);

router.post('/', usersController.createUser);
router.get('/me', usersController.getMe);
router.put('/me', usersController.updateMe);
router.put('/me/location', usersController.updateMyLocation);
router.delete('/me', usersController.deleteMe);

module.exports = router;
