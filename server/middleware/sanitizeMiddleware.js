const forbiddenPropertyNames = new Set(['__proto__', 'prototype', 'constructor']);

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }

  const sanitized = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (
      key.startsWith('$') ||
      key.includes('.') ||
      forbiddenPropertyNames.has(key)
    ) {
      continue;
    }
    sanitized[key] = sanitizeValue(nestedValue);
  }
  return sanitized;
}

export function sanitizeMiddleware(req, _res, next) {
  req.body = sanitizeValue(req.body);
  Object.defineProperty(req, 'query', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: sanitizeValue(req.query),
  });

  let sanitizedParams = sanitizeValue(req.params);
  Object.defineProperty(req, 'params', {
    configurable: true,
    enumerable: true,
    get() {
      return sanitizedParams;
    },
    set(params) {
      sanitizedParams = sanitizeValue(params);
    },
  });

  next();
}

export default sanitizeMiddleware;
