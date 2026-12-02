export function notFoundHandler(req, res, next) {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;

  res.status(statusCode).json({
    status: 'error',
    message: statusCode >= 500 ? 'Internal server error' : err.message,
  });
}
