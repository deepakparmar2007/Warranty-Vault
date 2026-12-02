export function notFoundHandler(req, res, next) {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err.name === 'CastError') {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid resource ID format',
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      status: 'error',
      message: 'Duplicate record exists',
    });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((fieldError) => ({
      field: fieldError.path || 'unknown',
      message: fieldError.message || 'Invalid value.',
    }));
    return res.status(400).json({
      status: 'error',
      message: errors.length
        ? errors.map(({ field, message }) => `${field}: ${message}`).join(' ')
        : 'Validation failed.',
      errors,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid or expired session',
    });
  }

  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;

  res.status(statusCode).json({
    status: 'error',
    message: statusCode >= 500 ? 'Internal server error' : err.message,
  });
}
