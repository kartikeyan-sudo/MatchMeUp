const multer = require('multer');
const { AppError } = require('../utils/errors');

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'ROUTE_NOT_FOUND'));
};

const errorHandler = (err, req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image exceeds maximum allowed size of 5 MB.'
      : err.message;
    return res.status(400).json({
      success: false,
      code: 'UPLOAD_ERROR',
      error: message
    });
  }

  const statusCode = err instanceof AppError ? err.statusCode : (err.statusCode || 500);
  const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
  const message = statusCode >= 500 && process.env.NODE_ENV === 'production'
    ? 'An unexpected server error occurred.'
    : (err.message || 'Internal server error');

  if (statusCode >= 500) {
    // Log metadata only — never log request bodies (which may contain messages)
    console.error(`[Error ${statusCode}] ${req.method} ${req.originalUrl} -> ${code}: ${err.message}`);
  }

  return res.status(statusCode).json({
    success: false,
    code,
    error: message
  });
};

module.exports = {
  notFoundHandler,
  errorHandler
};
