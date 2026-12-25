// Usage: node scripts/makeAdmin.js you@example.com
import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../src/model/userModel.js";

const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) {
  console.error("Usage: node scripts/makeAdmin.js <email>");
  process.exit(1);
}
const uri = process.env.mongoDb_URI || process.env.mongoDB_cloud_URI;
await mongoose.connect(uri);
const res = await User.updateOne({ email }, { $set: { role: "admin" } });
console.log(res.matchedCount ? `${email} is now an admin` : `No user with email ${email}`);
await mongoose.disconnect();
