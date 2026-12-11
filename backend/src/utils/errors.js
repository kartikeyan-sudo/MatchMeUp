class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const mapAppsScriptError = (errorMessage = '') => {
  const msg = String(errorMessage);
  if (msg.startsWith('DAILY_LIKE_LIMIT_REACHED')) {
    return new AppError(
      'You have used all 5 Likes for today. You can still pass profiles or come back tomorrow!',
      429,
      'DAILY_LIKE_LIMIT_REACHED'
    );
  }
  if (msg.startsWith('CHAT_LIMIT_REACHED')) {
    return new AppError(
      'Your 6 introductory messages are over. This chat is now read-only.',
      403,
      'CHAT_LIMIT_REACHED'
    );
  }
  if (msg.startsWith('AGE_RESTRICTION')) {
    return new AppError('You must be at least 18 years old to use MatchMe - Up.', 400, 'AGE_RESTRICTION');
  }
  if (msg.startsWith('BLOCKED_USER')) {
    return new AppError('This action cannot be completed because one user has blocked the other.', 403, 'BLOCKED_USER');
  }
  if (msg.startsWith('FORBIDDEN')) {
    return new AppError('You are not authorized to access this resource.', 403, 'FORBIDDEN');
  }
  if (msg.startsWith('MATCH_NOT_FOUND') || msg.startsWith('USER_NOT_FOUND') || msg.startsWith('REPORT_NOT_FOUND')) {
    return new AppError(msg.split(':').slice(1).join(':').trim() || 'Resource not found.', 404, 'NOT_FOUND');
  }
  if (msg.startsWith('INVALID_') || msg.startsWith('MESSAGE_TOO_LONG') || msg.startsWith('Missing required field')) {
    return new AppError(msg, 400, 'VALIDATION_ERROR');
  }
  if (msg.startsWith('CONCURRENCY_BUSY')) {
    return new AppError('Server is busy processing another request. Please try again.', 503, 'CONCURRENCY_BUSY');
  }
  if (msg.startsWith('UNAUTHORIZED')) {
    return new AppError('Database middleware authentication failed.', 502, 'APPS_SCRIPT_AUTH_ERROR');
  }
  return new AppError(msg || 'Database operation failed.', 502, 'APPS_SCRIPT_ERROR');
};

module.exports = {
  AppError,
  mapAppsScriptError
};
