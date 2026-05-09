const { env } = require('../config/env');

const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${req.method} ${req.url}:`, err);

  const statusCode = err.status || 500;
  const message = err.message || 'Internal Server Error';

  // Standardized Error Response
  res.status(statusCode).json({
    success: false,
    message: message,
    error: env.isProduction ? undefined : err.stack,
    code: err.code || 'INTERNAL_ERROR'
  });
};

const notFoundHandler = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  next(error);
};

module.exports = { errorHandler, notFoundHandler };
