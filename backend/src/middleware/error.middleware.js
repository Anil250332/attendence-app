function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    error: "Not Found"
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = error.status || 500;
  const message = status === 500 ? 'Internal server error.' : error.message;

  if (status === 500) {
    console.error(error);
  }

  return res.status(status).json({
    success: false,
    message: message,
    error: error.message || message
  });
}

module.exports = {
  errorHandler,
  notFoundHandler
};
