function jsonSyntaxErrorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Bad Request',
      message: 'Malformed JSON payload.',
    });
  }
  return next(err);
}

function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

function globalErrorHandler(err, req, res, _next) {
  console.error('[Error]', err);
  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    success: false,
    error: status === 500 ? 'Internal Server Error' : err.name || 'Error',
    message: err.message || 'An unexpected error occurred.',
  });
}

module.exports = {
  jsonSyntaxErrorHandler,
  notFoundHandler,
  globalErrorHandler,
};
