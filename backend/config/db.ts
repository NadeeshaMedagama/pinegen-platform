import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

const connectDB = async () => {
  try {
    if (mongoose.connections[0].readyState) {
      console.log("MongoDB is already connected");
      return;
    }

    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB Connected Successfully");
  } catch (error: any) {
    console.error("MongoDB connection error:", error.message);
    // Don't exit the process, let the application handle the error
    throw error;
  }
};

export default connectDB;
