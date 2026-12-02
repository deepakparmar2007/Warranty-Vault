import 'dotenv/config';
import express from 'express';
import { pathToFileURL } from 'node:url';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import cron from 'node-cron';
import { connectDB } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import { processReminders } from './services/reminderService.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
  }),
);

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/reminders', reminderRoutes);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Warranty Vault API',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export { app };

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule && process.env.NODE_ENV !== 'test') {
  connectDB().catch((error) => {
    console.error(`MongoDB connection failed: ${error.message}`);
  });

  cron.schedule('0 9 * * *', async () => {
    try {
      const summary = await processReminders();
      console.info('Daily warranty reminder run completed:', summary);
    } catch (error) {
      console.error(`Daily warranty reminder run failed: ${error.message}`);
    }
  });

  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`Warranty Vault API listening on port ${port}`);
  });
}
