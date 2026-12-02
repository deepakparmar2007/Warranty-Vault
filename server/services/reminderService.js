import { randomUUID } from 'node:crypto';
import Notification from '../models/Notification.js';
import Product from '../models/Product.js';
import ReminderLog from '../models/ReminderLog.js';
import ReminderPreference from '../models/ReminderPreference.js';
import User from '../models/User.js';
import { sendReminderEmail } from '../config/mailer.js';
import { getWarrantyStatus } from './warrantyService.js';

const DEFAULT_PREFERENCES = {
  emailEnabled: true,
  inAppEnabled: true,
  intervals: [30, 7, 1],
};
const PENDING_LEASE_MS = 15 * 60 * 1000;
const MAX_RETRIES = 3;

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

async function getOrCreatePreference(userId) {
  try {
    return await ReminderPreference.findOneAndUpdate(
      { userId },
      {
        $setOnInsert: {
          userId,
          ...DEFAULT_PREFERENCES,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    const preference = await ReminderPreference.findOne({ userId });
    if (!preference) {
      throw error;
    }
    return preference;
  }
}

function selectDueInterval(daysRemaining, intervals) {
  if (daysRemaining < 0) {
    return null;
  }

  return intervals
    .filter((intervalDays) => daysRemaining <= intervalDays)
    .sort((left, right) => left - right)[0] ?? null;
}

function reminderKey({ userId, product, intervalDays, channel }) {
  return {
    userId,
    productId: product._id,
    intervalDays,
    expiryDateSnapshot: product.expiryDate,
    channel,
  };
}

async function claimReminderLog(key) {
  const existing = await ReminderLog.findOne(key).select('+processingToken');
  const token = randomUUID();

  if (!existing) {
    try {
      const log = await ReminderLog.create({
        ...key,
        status: 'pending',
        processingToken: token,
      });
      return { log, token, skipped: false };
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return { log: null, token: null, skipped: true };
      }
      throw error;
    }
  }

  if (existing.status === 'sent' || (existing.status === 'failed' && existing.retryCount >= MAX_RETRIES)) {
    return { log: null, token: null, skipped: true };
  }

  const filter = { _id: existing._id, status: existing.status };
  if (existing.status === 'pending') {
    if (Date.now() - existing.updatedAt.getTime() < PENDING_LEASE_MS) {
      return { log: null, token: null, skipped: true };
    }
    filter.updatedAt = existing.updatedAt;
    filter.processingToken = existing.processingToken
      ? existing.processingToken
      : { $exists: false };
  } else {
    filter.retryCount = existing.retryCount;
  }

  const log = await ReminderLog.findOneAndUpdate(
    filter,
    {
      $set: {
        status: 'pending',
        processingToken: token,
        errorMessage: '',
      },
    },
    { new: true, runValidators: true },
  );

  return log
    ? { log, token, skipped: false }
    : { log: null, token: null, skipped: true };
}

async function markReminderSent(log, token) {
  const result = await ReminderLog.updateOne(
    { _id: log._id, status: 'pending', processingToken: token },
    {
      $set: { status: 'sent', errorMessage: '' },
      $unset: { processingToken: 1 },
    },
  );
  if (result.modifiedCount !== 1) {
    throw new Error('The reminder delivery lease was lost before it could be marked sent.');
  }
}

async function markReminderFailed(log, token, error) {
  const result = await ReminderLog.updateOne(
    { _id: log._id, status: 'pending', processingToken: token },
    {
      $set: {
        status: 'failed',
        retryCount: log.retryCount + 1,
        errorMessage: String(error.message || 'Reminder delivery failed.').slice(0, 500),
      },
      $unset: { processingToken: 1 },
    },
  );
  if (result.modifiedCount !== 1) {
    throw new Error('The reminder delivery lease was lost before the failure could be recorded.');
  }
}

async function createInAppNotification(log, user, product, daysRemaining) {
  const dayLabel = daysRemaining === 1 ? 'day' : 'days';
  try {
    await Notification.create({
      userId: user._id,
      productId: product._id,
      reminderLogId: log._id,
      title: `Warranty expires in ${daysRemaining} ${dayLabel}`,
      message: `The warranty for ${product.name} expires on ${product.expiryDate.toISOString().slice(0, 10)}.`,
    });
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error) && error.keyPattern?.reminderLogId) {
      return false;
    }
    throw error;
  }
}

async function deliverChannel({ channel, daysRemaining, intervalDays, product, user, summary }) {
  const key = reminderKey({ userId: user._id, product, intervalDays, channel });
  const claim = await claimReminderLog(key);
  if (claim.skipped) {
    summary.skippedDuplicates += 1;
    return;
  }

  try {
    let notificationCreated = false;
    if (channel === 'in-app') {
      notificationCreated = await createInAppNotification(
        claim.log,
        user,
        product,
        daysRemaining,
      );
    } else {
      await sendReminderEmail({
        to: user.email,
        userName: user.name,
        productName: product.name,
        brand: product.brand,
        expiryDate: product.expiryDate,
        daysRemaining,
        serialNumber: product.serialNumber,
      });
    }

    await markReminderSent(claim.log, claim.token);
    if (notificationCreated) {
      summary.notificationsCreated += 1;
    } else if (channel === 'email') {
      summary.emailsSent += 1;
    }
  } catch (error) {
    await markReminderFailed(claim.log, claim.token, error);
    summary.failures += 1;
    console.error(
      `Warranty ${channel} reminder failed for product ${product._id}: ${error.message}`,
    );
  }
}

export async function processReminders({ targetUserId = null } = {}) {
  const productFilter = targetUserId ? { userId: targetUserId } : {};
  const products = await Product.find(productFilter).sort({ userId: 1, expiryDate: 1 });
  const userIds = [...new Set(products.map((product) => product.userId.toString()))];
  const users = await User.find({ _id: { $in: userIds } }).select('name email');
  const usersById = new Map(users.map((user) => [user._id.toString(), user]));
  const preferencesByUser = new Map();
  const referenceDate = new Date();
  const summary = {
    processedProducts: 0,
    notificationsCreated: 0,
    emailsSent: 0,
    skippedDuplicates: 0,
    failures: 0,
  };

  for (const product of products) {
    summary.processedProducts += 1;
    const user = usersById.get(product.userId.toString());
    if (!user) {
      summary.failures += 1;
      console.error(`Skipping reminder for product ${product._id}: its owner no longer exists.`);
      continue;
    }

    let preference = preferencesByUser.get(user._id.toString());
    if (!preference) {
      preference = await getOrCreatePreference(user._id);
      preferencesByUser.set(user._id.toString(), preference);
    }

    const { daysRemaining } = getWarrantyStatus(
      product.purchaseDate,
      product.expiryDate,
      30,
      referenceDate,
    );
    const intervalDays = selectDueInterval(daysRemaining, preference.intervals);
    if (intervalDays === null) {
      continue;
    }

    if (preference.inAppEnabled) {
      await deliverChannel({
        channel: 'in-app',
        daysRemaining,
        intervalDays,
        product,
        user,
        summary,
      });
    }
    if (preference.emailEnabled) {
      await deliverChannel({
        channel: 'email',
        daysRemaining,
        intervalDays,
        product,
        user,
        summary,
      });
    }
  }

  return summary;
}
