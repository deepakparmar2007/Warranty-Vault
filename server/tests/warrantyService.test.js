import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExpiryDate,
  enrichProductWithWarranty,
  getWarrantyStatus,
} from '../services/warrantyService.js';

const utcDate = (date) => date.toISOString();

test('calculates standard year and month durations and includes the expiry day', () => {
  assert.equal(
    utcDate(calculateExpiryDate('2025-06-15', 1, 'years')),
    '2026-06-15T23:59:59.999Z',
  );
  assert.equal(
    utcDate(calculateExpiryDate('2025-01-31', 24, 'months')),
    '2027-01-31T23:59:59.999Z',
  );
});

test('clamps month-end dates to the last day of the target month', () => {
  assert.equal(
    utcDate(calculateExpiryDate('2025-01-31', 1, 'months')),
    '2025-02-28T23:59:59.999Z',
  );
  assert.equal(
    utcDate(calculateExpiryDate('2024-01-31', 1, 'months')),
    '2024-02-29T23:59:59.999Z',
  );
});

test('clamps leap-day anniversaries in non-leap years', () => {
  assert.equal(
    utcDate(calculateExpiryDate('2024-02-29', 1, 'years')),
    '2025-02-28T23:59:59.999Z',
  );
});

test('classifies warranties at active, expiring, and expired day boundaries', () => {
  const purchaseDate = '2024-01-01';
  const referenceDate = '2025-02-01T12:00:00.000Z';

  const active = getWarrantyStatus(purchaseDate, '2025-03-04', 30, referenceDate);
  assert.equal(active.status, 'Active');
  assert.equal(active.daysRemaining, 31);
  assert.equal(active.isExpired, false);
  assert.equal(active.isExpiringSoon, false);
  assert.equal(
    getWarrantyStatus(purchaseDate, '2025-03-03', 30, referenceDate).status,
    'Expiring Soon',
  );
  assert.equal(
    getWarrantyStatus(purchaseDate, '2025-02-01', 30, referenceDate).daysRemaining,
    0,
  );
  assert.equal(
    getWarrantyStatus(purchaseDate, '2025-02-01', 30, referenceDate).status,
    'Expiring Soon',
  );
  assert.equal(
    getWarrantyStatus(purchaseDate, '2025-03-03', 30, referenceDate).isExpiringSoon,
    true,
  );
  assert.equal(
    getWarrantyStatus(purchaseDate, '2025-01-31', 30, referenceDate).daysRemaining,
    -1,
  );
  assert.equal(
    getWarrantyStatus(purchaseDate, '2025-01-31', 30, referenceDate).status,
    'Expired',
  );
});

test('clamps elapsed percentage and enriches Mongoose-like or plain product objects', () => {
  const product = {
    name: 'Laptop',
    purchaseDate: '2025-01-01',
    expiryDate: '2026-01-01T23:59:59.999Z',
  };
  const enriched = enrichProductWithWarranty(
    { toObject: () => product },
    30,
  );

  assert.equal(enriched.name, 'Laptop');
  assert.deepEqual(Object.keys(enriched.warrantyStatus).sort(), [
    'daysRemaining',
    'elapsedPercentage',
    'status',
  ]);
  assert.equal(
    getWarrantyStatus(product.purchaseDate, product.expiryDate, 30, '2024-12-31').elapsedPercentage,
    0,
  );
  assert.equal(
    getWarrantyStatus(product.purchaseDate, product.expiryDate, 30, '2027-01-01').elapsedPercentage,
    100,
  );
  assert.throws(() => calculateExpiryDate('not-a-date', 1, 'months'), TypeError);
  assert.throws(() => calculateExpiryDate('2025-02-31', 1, 'months'), TypeError);
  assert.throws(() => calculateExpiryDate('2025-01-01', -1, 'months'), TypeError);
  assert.throws(() => calculateExpiryDate('2025-01-01', 1, 'weeks'), TypeError);
});
