import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { errorHandler } from '../middleware/errorMiddleware.js';

function invokeErrorHandler(error) {
  const result = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  errorHandler(error, {}, result, () => {});
  return result;
}

test('maps Mongoose cast and duplicate-key errors to safe client responses', () => {
  const castError = invokeErrorHandler({ name: 'CastError' });
  assert.equal(castError.statusCode, 400);
  assert.deepEqual(castError.body, {
    status: 'error',
    message: 'Invalid resource ID format',
  });

  const duplicateError = invokeErrorHandler({ code: 11000 });
  assert.equal(duplicateError.statusCode, 409);
  assert.deepEqual(duplicateError.body, {
    status: 'error',
    message: 'Duplicate record exists',
  });
});

test('maps Mongoose validation errors to field-level messages', () => {
  const result = invokeErrorHandler({
    name: 'ValidationError',
    errors: {
      name: { path: 'name', message: 'Name is required.' },
      price: { path: 'price', message: 'Price must be positive.' },
    },
  });

  assert.equal(result.statusCode, 400);
  assert.equal(result.body.status, 'error');
  assert.equal(result.body.message, 'name: Name is required. price: Price must be positive.');
  assert.deepEqual(result.body.errors, [
    { field: 'name', message: 'Name is required.' },
    { field: 'price', message: 'Price must be positive.' },
  ]);
});

test('maps token errors to a generic unauthorized response', () => {
  for (const error of [
    new jwt.JsonWebTokenError('private token detail'),
    new jwt.TokenExpiredError('private token detail', new Date()),
  ]) {
    const result = invokeErrorHandler(error);
    assert.equal(result.statusCode, 401);
    assert.deepEqual(result.body, {
      status: 'error',
      message: 'Invalid or expired session',
    });
  }
});

test('does not expose stack traces in production responses', () => {
  const originalEnvironment = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const error = new Error('Internal error');
    const result = invokeErrorHandler(error);
    assert.equal(result.statusCode, 500);
    assert.deepEqual(result.body, {
      status: 'error',
      message: 'Internal server error',
    });
    assert.equal(Object.hasOwn(result.body, 'stack'), false);
  } finally {
    if (originalEnvironment === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalEnvironment;
    }
  }
});
