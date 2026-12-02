import mongoose from 'mongoose';

const reminderLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    intervalDays: { type: Number, required: true },
    expiryDateSnapshot: { type: Date, required: true },
    channel: { type: String, enum: ['email', 'in-app'], required: true },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
    },
    retryCount: { type: Number, default: 0 },
    errorMessage: { type: String, default: '' },
    processingToken: { type: String, select: false },
  },
  { timestamps: true },
);

reminderLogSchema.index(
  { productId: 1, intervalDays: 1, expiryDateSnapshot: 1, channel: 1 },
  { unique: true },
);

const ReminderLog = mongoose.models.ReminderLog || mongoose.model('ReminderLog', reminderLogSchema);

export default ReminderLog;
