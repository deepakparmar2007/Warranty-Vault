import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getClientOrigins,
  getPrimaryClientOrigin,
} from '../config/clientOrigins.js';

test('normalizes trailing slashes and uses the first configured origin for reset links', () => {
  const configuredOrigins = 'http://localhost:5173/,https://warranty-vault-two.vercel.app/';

  assert.deepEqual(getClientOrigins(configuredOrigins), [
    'http://localhost:5173',
    'https://warranty-vault-two.vercel.app',
  ]);
  assert.equal(getPrimaryClientOrigin(configuredOrigins), 'http://localhost:5173');
});

test('falls back to the local origin when the configured list is empty', () => {
  assert.deepEqual(getClientOrigins(' , '), ['http://localhost:5173']);
});
