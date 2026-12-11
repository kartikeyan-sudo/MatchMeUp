const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const { uploadSingleImage } = require('../middleware/upload.middleware');
const imagesController = require('../controllers/images.controller');

const router = express.Router();

router.use(requireAuth);

router.post('/signature', imagesController.getSignature);
router.post('/upload', uploadSingleImage, imagesController.uploadImage);
router.post('/delete', imagesController.deleteImageByBody);
router.delete('/:publicId(*)', imagesController.deleteImageByParam);

module.exports = router;
