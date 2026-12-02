import mongoose from 'mongoose';

const reminderPreferenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    emailEnabled: { type: Boolean, default: true },
    inAppEnabled: { type: Boolean, default: true },
    intervals: {
      type: [Number],
      default: [30, 7, 1],
      validate: {
        validator: (intervals) =>
          Array.isArray(intervals) &&
          intervals.every((interval) => Number.isSafeInteger(interval) && interval > 0),
        message: 'Reminder intervals must be positive integers.',
      },
    },
  },
  { timestamps: true },
);

const ReminderPreference =
  mongoose.models.ReminderPreference ||
  mongoose.model('ReminderPreference', reminderPreferenceSchema);

export default ReminderPreference;
