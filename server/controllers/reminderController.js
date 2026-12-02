import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import ReminderLog from '../models/ReminderLog.js';
import ReminderPreference from '../models/ReminderPreference.js';
import { processReminders } from '../services/reminderService.js';

const defaultPreferences = {
  emailEnabled: true,
  inAppEnabled: true,
  intervals: [30, 7, 1],
};
const editablePreferenceFields = new Set(['emailEnabled', 'inAppEnabled', 'intervals']);

async function findOrCreatePreferences(userId) {
  try {
    return await ReminderPreference.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId, ...defaultPreferences } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const preference = await ReminderPreference.findOne({ userId });
    if (!preference) {
      throw error;
    }
    return preference;
  }
}

function isValidNotificationId(value) {
  return mongoose.isObjectIdOrHexString(value);
}

export async function getPreferences(req, res) {
  const preferences = await findOrCreatePreferences(req.user._id);
  return res.status(200).json({ preferences });
}

export async function updatePreferences(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ status: 'error', message: 'A preferences object is required.' });
  }

  const unknownField = Object.keys(body).find((field) => !editablePreferenceFields.has(field));
  if (unknownField) {
    return res.status(400).json({ status: 'error', message: `Unsupported preference: ${unknownField}.` });
  }
  if (Object.keys(body).length === 0) {
    return res.status(400).json({ status: 'error', message: 'At least one preference must be provided.' });
  }

  if (
    Object.hasOwn(body, 'emailEnabled') &&
    typeof body.emailEnabled !== 'boolean'
  ) {
    return res.status(400).json({ status: 'error', message: 'emailEnabled must be a boolean.' });
  }
  if (
    Object.hasOwn(body, 'inAppEnabled') &&
    typeof body.inAppEnabled !== 'boolean'
  ) {
    return res.status(400).json({ status: 'error', message: 'inAppEnabled must be a boolean.' });
  }
  if (
    Object.hasOwn(body, 'intervals') &&
    (!Array.isArray(body.intervals) ||
      body.intervals.some((interval) => !Number.isSafeInteger(interval) || interval <= 0) ||
      new Set(body.intervals).size !== body.intervals.length)
  ) {
    return res.status(400).json({
      status: 'error',
      message: 'intervals must be an array of unique positive integers.',
    });
  }

  const updates = Object.fromEntries(
    Object.entries(body).filter(([field]) => editablePreferenceFields.has(field)),
  );
  const insertDefaults = Object.fromEntries(
    Object.entries(defaultPreferences).filter(([field]) => !Object.hasOwn(updates, field)),
  );
  let preferences;
  try {
    preferences = await ReminderPreference.findOneAndUpdate(
      { userId: req.user._id },
      {
        $set: updates,
        $setOnInsert: { userId: req.user._id, ...insertDefaults },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
    preferences = await ReminderPreference.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true },
    );
  }

  return res.status(200).json({ preferences });
}

export async function getNotifications(req, res) {
  const userFilter = { userId: req.user._id };
  const [notifications, unreadCount] = await Promise.all([
    Notification.find(userFilter)
      .sort({ createdAt: -1 })
      .limit(30)
      .populate({
        path: 'productId',
        match: { userId: req.user._id },
        select: 'name brand',
      }),
    Notification.countDocuments({ ...userFilter, isRead: false }),
  ]);

  return res.status(200).json({ notifications, unreadCount });
}

export async function markNotificationRead(req, res) {
  if (!isValidNotificationId(req.params.id)) {
    return res.status(404).json({ status: 'error', message: 'Notification not found.' });
  }

  const result = await Notification.updateOne(
    { _id: req.params.id, userId: req.user._id },
    { $set: { isRead: true } },
  );
  if (result.matchedCount !== 1) {
    return res.status(404).json({ status: 'error', message: 'Notification not found.' });
  }

  return res.status(200).json({ message: 'Notification marked as read.' });
}

export async function markAllNotificationsRead(req, res) {
  const result = await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { $set: { isRead: true } },
  );

  return res.status(200).json({
    message: 'Notifications marked as read.',
    modifiedCount: result.modifiedCount,
  });
}

export async function getReminderLogs(req, res) {
  const logs = await ReminderLog.find({ userId: req.user._id })
    .select('productId intervalDays expiryDateSnapshot channel status retryCount createdAt updatedAt')
    .sort({ createdAt: -1 })
    .limit(30)
    .populate({
      path: 'productId',
      match: { userId: req.user._id },
      select: 'name brand',
    });

  return res.status(200).json({ logs });
}

export async function runUserReminderCheck(req, res) {
  const summary = await processReminders({ targetUserId: req.user._id });
  return res.status(200).json({ summary });
}

export async function triggerGlobalCron(req, res) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers['x-cron-secret'] !== cronSecret) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized cron request.' });
  }

  const summary = await processReminders();
  return res.status(200).json({ summary });
}
