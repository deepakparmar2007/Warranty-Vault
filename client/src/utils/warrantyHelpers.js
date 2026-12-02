const millisecondsPerDay = 24 * 60 * 60 * 1000;
const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const displayDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year, month) {
  if (month === 1) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month];
}

function parseDateOnly(value) {
  if (value instanceof Date) {
    return Number.isFinite(value.getTime()) ? new Date(value.getTime()) : null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  const day = Number(dayText);
  if (month < 0 || month > 11 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }

  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  date.setUTCHours(0, 0, 0, 0);
  return Number.isFinite(date.getTime()) ? date : null;
}

/**
 * Previews the server's UTC-clamped expiry date; returns null for incomplete form values.
 */
export function previewExpiryDate(purchaseDateStr, duration, unit) {
  const purchaseDate = parseDateOnly(purchaseDateStr);
  const parsedDuration =
    typeof duration === 'string' && duration.trim() !== '' ? Number(duration) : duration;

  if (
    !purchaseDate ||
    !Number.isSafeInteger(parsedDuration) ||
    parsedDuration < 0 ||
    (unit !== 'months' && unit !== 'years')
  ) {
    return null;
  }

  const monthsToAdd = parsedDuration * (unit === 'years' ? 12 : 1);
  if (!Number.isSafeInteger(monthsToAdd)) {
    return null;
  }

  const monthIndex = purchaseDate.getUTCMonth() + monthsToAdd;
  const year = purchaseDate.getUTCFullYear() + Math.floor(monthIndex / 12);
  const month = monthIndex % 12;
  if (!Number.isSafeInteger(year)) {
    return null;
  }

  const day = Math.min(purchaseDate.getUTCDate(), daysInMonth(year, month));
  const expiryDate = new Date(0);
  expiryDate.setUTCFullYear(year, month, day);
  expiryDate.setUTCHours(23, 59, 59, 999);
  return Number.isFinite(expiryDate.getTime()) ? expiryDate : null;
}

export function formatIndianCurrency(amount) {
  if (amount === null || amount === undefined || (typeof amount === 'string' && amount.trim() === '')) {
    throw new TypeError('amount must be a finite number.');
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) {
    throw new TypeError('amount must be a finite number.');
  }

  return currencyFormatter.format(numericAmount);
}

export function formatDisplayDate(dateInput) {
  const date = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
  if (dateInput === null || dateInput === undefined || !Number.isFinite(date.getTime())) {
    throw new TypeError('dateInput must be a valid date.');
  }

  return displayDateFormatter.format(date);
}

export function formatDaysRemaining(daysRemaining) {
  if (!Number.isSafeInteger(daysRemaining)) {
    throw new TypeError('daysRemaining must be an integer.');
  }

  if (daysRemaining === 0) {
    return 'Expires today';
  }
  if (daysRemaining === 1) {
    return '1 day left';
  }
  if (daysRemaining > 1) {
    return `${daysRemaining} days left`;
  }

  const daysExpired = Math.abs(daysRemaining);
  return `Expired ${daysExpired} ${daysExpired === 1 ? 'day' : 'days'} ago`;
}
