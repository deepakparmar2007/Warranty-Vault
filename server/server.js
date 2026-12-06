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
import { getClientOrigins } from './config/clientOrigins.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { sanitizeMiddleware } from './middleware/sanitizeMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import { processReminders } from './services/reminderService.js';
import { getJwtSecret } from './utils/jwtSecret.js';

const clientOrigins = getClientOrigins();

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: clientOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10mb' }));
app.use(sanitizeMiddleware);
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
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? 'ok' : 'error',
    service: 'Warranty Vault API',
    timestamp: new Date().toISOString(),
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export { app };

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule && process.env.NODE_ENV !== 'test') {
  const port = process.env.PORT || 5000;
  const startServer = async () => {
    try {
      if (process.env.NODE_ENV === 'production') {
        getJwtSecret();
        if (!process.env.MONGO_URI?.trim()) {
          throw new Error('MONGO_URI must be configured in production.');
        }
      }

      await connectDB();
      if (process.env.NODE_ENV === 'production' && mongoose.connection.readyState !== 1) {
        throw new Error('MongoDB must be connected before the production API can start.');
      }

      cron.schedule('0 9 * * *', async () => {
        try {
          const summary = await processReminders();
          console.info('Daily warranty reminder run completed:', summary);
        } catch (error) {
          console.error(`Daily warranty reminder run failed: ${error.message}`);
        }
      });

      app.listen(port, () => {
        console.log(`Warranty Vault API listening on port ${port}`);
      });
    } catch (error) {
      console.error(`Warranty Vault API startup failed: ${error.message}`);
      process.exitCode = 1;
    }
  };

  void startServer();
}
