const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function parseDate(input, fieldName) {
  if (
    input === null ||
    input === undefined ||
    (typeof input !== 'string' && typeof input !== 'number' && !(input instanceof Date)) ||
    (typeof input === 'string' && input.trim() === '')
  ) {
    throw new TypeError(`${fieldName} must be a valid date.`);
  }

  if (typeof input === 'string') {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
    if (dateOnly) {
      const year = Number(dateOnly[1]);
      const month = Number(dateOnly[2]) - 1;
      const day = Number(dateOnly[3]);
      if (month < 0 || month > 11 || day < 1 || day > daysInMonth(year, month)) {
        throw new TypeError(`${fieldName} must be a valid date.`);
      }
    }
  }

  const date = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  if (!Number.isFinite(date.getTime())) {
    throw new TypeError(`${fieldName} must be a valid date.`);
  }

  return date;
}

function validateDuration(duration) {
  if (!Number.isSafeInteger(duration) || duration < 0) {
    throw new TypeError('duration must be a non-negative integer.');
  }
}

function validateUnit(unit) {
  if (unit !== 'months' && unit !== 'years') {
    throw new TypeError("unit must be either 'months' or 'years'.");
  }
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year, month) {
  if (month === 1) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month];
}

function utcMidnight(date) {
  const normalized = new Date(0);
  normalized.setUTCFullYear(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  normalized.setUTCHours(0, 0, 0, 0);
  return normalized.getTime();
}

/**
 * Adds a warranty duration using UTC calendar dates, clamping month-end dates
 * and including the entire calculated expiry day.
 */
export function calculateExpiryDate(purchaseDateInput, duration, unit) {
  const purchaseDate = parseDate(purchaseDateInput, 'purchaseDateInput');
  validateDuration(duration);
  validateUnit(unit);

  const monthsToAdd = duration * (unit === 'years' ? 12 : 1);
  if (!Number.isSafeInteger(monthsToAdd)) {
    throw new RangeError('The requested warranty duration is too large.');
  }

  const monthIndex = purchaseDate.getUTCMonth() + monthsToAdd;
  const targetYear = purchaseDate.getUTCFullYear() + Math.floor(monthIndex / 12);
  const targetMonth = monthIndex % 12;
  if (!Number.isSafeInteger(targetYear)) {
    throw new RangeError('The requested expiry date is outside the supported range.');
  }

  const targetDay = Math.min(purchaseDate.getUTCDate(), daysInMonth(targetYear, targetMonth));
  const expiryDate = new Date(0);
  expiryDate.setUTCFullYear(targetYear, targetMonth, targetDay);
  expiryDate.setUTCHours(23, 59, 59, 999);

  if (!Number.isFinite(expiryDate.getTime())) {
    throw new RangeError('The requested expiry date is outside the supported range.');
  }

  return expiryDate;
}

/**
 * Calculates the UTC-day status and elapsed warranty percentage at referenceDate.
 */
export function getWarrantyStatus(
  purchaseDateInput,
  expiryDateInput,
  thresholdDays = 30,
  referenceDate = new Date(),
) {
  const purchaseDate = parseDate(purchaseDateInput, 'purchaseDateInput');
  const expiryDate = parseDate(expiryDateInput, 'expiryDateInput');
  const reference = parseDate(referenceDate, 'referenceDate');

  if (!Number.isSafeInteger(thresholdDays) || thresholdDays < 0) {
    throw new TypeError('thresholdDays must be a non-negative integer.');
  }

  const daysRemaining = Math.ceil(
    (utcMidnight(expiryDate) - utcMidnight(reference)) / MILLISECONDS_PER_DAY,
  );
  const warrantyDurationMs = expiryDate.getTime() - purchaseDate.getTime();
  const elapsedPercentage =
    warrantyDurationMs <= 0
      ? reference.getTime() >= expiryDate.getTime()
        ? 100
        : 0
      : Math.min(
          100,
          Math.max(0, ((reference.getTime() - purchaseDate.getTime()) / warrantyDurationMs) * 100),
        );

  const isExpired = daysRemaining < 0;
  const isExpiringSoon = daysRemaining >= 0 && daysRemaining <= thresholdDays;
  const status = isExpired ? 'Expired' : isExpiringSoon ? 'Expiring Soon' : 'Active';

  return { status, daysRemaining, elapsedPercentage, isExpired, isExpiringSoon };
}

/**
 * Returns a plain product object with server-computed warranty status details.
 */
export function enrichProductWithWarranty(
  productDoc,
  thresholdDays = 30,
  referenceDate = new Date(),
) {
  if (!productDoc || typeof productDoc !== 'object') {
    throw new TypeError('productDoc must be a Product document or plain object.');
  }

  const product = typeof productDoc.toObject === 'function' ? productDoc.toObject() : { ...productDoc };
  const { status, daysRemaining, elapsedPercentage } = getWarrantyStatus(
    product.purchaseDate,
    product.expiryDate,
    thresholdDays,
    referenceDate,
  );

  return {
    ...product,
    warrantyStatus: { status, daysRemaining, elapsedPercentage },
  };
}
