import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let connectionPromise: Promise<void> | null = null;

const connectDatabase = async (): Promise<void> => {
  const mongoURI = process.env.MONGODB_URI;

  if (!mongoURI) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (mongoose.connection.readyState === 1) return;

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(mongoURI, {
        // Always use TalentLens' application database, even if the Atlas URI
        // copied into a hosting dashboard has an empty database path.
        dbName: process.env.MONGODB_DB_NAME || "hrcompetition",
      })
      .then(() => {
        console.log("MongoDB Connected Successfully!");
      })
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }

  await connectionPromise;
};

export default connectDatabase;
