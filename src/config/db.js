import mongoose from "mongoose";

const isProduction = () => process.env.NODE_ENV === "production";

// Connects to MongoDB Atlas when mongoDB_cloud_URI is set, otherwise to a local MongoDB.
// In production there is no local fallback: a silent fallback to 127.0.0.1 only hides the real
// problem (wrong password, Atlas IP allowlist) behind "buffering timed out" errors.
const connectDb = async () => {
  const cloudUri = (process.env.mongoDB_cloud_URI || "").trim();
  const localUri = process.env.mongoDb_URI || "mongodb://127.0.0.1:27017/neo_ecommerce";

  if (cloudUri) {
    try {
      await mongoose.connect(cloudUri, { serverSelectionTimeoutMS: 8000 });
      console.log("MongoDB Cloud Atlas successfully connected! [" + (isProduction() ? "Production" : "Cloud") + " Mode]");
      return;
    } catch (cloudErr) {
      console.error("Cloud MongoDB connection failed:", cloudErr.message);
      if (isProduction()) {
        console.error(
          "Check mongoDB_cloud_URI (user/password; special characters must be URL-encoded) and Atlas Network Access (allow 0.0.0.0/0)."
        );
        return;
      }
      console.warn("Falling back to local database.");
    }
  } else if (isProduction()) {
    console.error("mongoDB_cloud_URI is not set. Add it in the environment variables.");
    return;
  }

  try {
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 5000 });
    console.log("Local MongoDB connected successfully! [Development Mode]");
  } catch (localErr) {
    console.error("Local MongoDB connection also failed:", localErr.message);
    console.warn("Note: Ensure MongoDB service is running or check your connection string in .env");
  }
};

export default connectDb;
