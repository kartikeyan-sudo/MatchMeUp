const multer = require('multer');
const { AppError } = require('../utils/errors');

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError(
          'Unsupported image format. Please upload JPG, PNG, or WEBP.',
          400,
          'INVALID_IMAGE_TYPE'
        )
      );
    }
    return cb(null, true);
  }
});

module.exports = {
  uploadSingleImage: upload.single('image'),
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES
};
