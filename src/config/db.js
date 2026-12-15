import mongoose from "mongoose";

const connectDb = async () => {
  const cloudUri = process.env.mongoDB_cloud_URI;
  const localUri = process.env.mongoDb_URI || "mongodb://127.0.0.1:27017/neo_ecommerce";

  // Try cloud connection if provided
  const isCleanCloudUri = cloudUri && !cloudUri.includes(String.fromCharCode(41));
  if (isCleanCloudUri) {
    try {
      await mongoose.connect(cloudUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log("MongoDB Cloud Atlas successfully connected! [Production Mode]");
      return;
    } catch (cloudErr) {
      console.warn("Cloud MongoDB connection failed, falling back to local database:", cloudErr.message);
    }
  }

  // Fallback to local MongoDB
  try {
    await mongoose.connect(localUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("Local MongoDB connected successfully! [Development Mode]");
  } catch (localErr) {
    console.error("Local MongoDB connection also failed:", localErr.message);
    console.warn("Note: Ensure MongoDB service is running or check your connection string in .env");
  }
};

export default connectDb;