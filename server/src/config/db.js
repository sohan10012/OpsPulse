import mongoose from 'mongoose';
import { logger } from './logger.js';

export async function connectDB(uri) {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    logger.error({ err }, 'MongoDB connection error');
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  logger.info('Connected to MongoDB');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('Disconnected from MongoDB');
}
