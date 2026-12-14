import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  // Concurrent requests share the same connection attempt on a cold start.
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
      .then((client) => client.connection)
      .finally(() => {
        // Allow another attempt after a failure or a later disconnection.
        connectionPromise = null;
      });
  }

  return connectionPromise;
};

export default connectDB;
