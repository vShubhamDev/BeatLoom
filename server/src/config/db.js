import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';



export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  
  if (!uri) {
    logger.warn("No MONGODB_URI provided. Running in memory-only mode.");
    return;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000 // 5 seconds timeout
    });
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.warn(`Failed to connect to MongoDB: ${error.message}. Running in memory-only mode.`);
  }
};
