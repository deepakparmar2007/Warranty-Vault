import mongoose from 'mongoose';

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    console.warn('MongoDB connection skipped: MONGO_URI is not configured.');
    return null;
  }

  await mongoose.connect(mongoUri);
  console.info(`MongoDB connected: ${mongoose.connection.host}`);
  return mongoose.connection;
}
