class AppError extends Error {
  constructor(type, message) {
    super(message);
    this.type = type; // 'VALIDATION' | 'CONFLICT' | 'NOT_FOUND' | 'FORBIDDEN'
  }
}

module.exports = AppError;