// Usage (from the backend folder):
//   node scripts/seedProducts.js            preview only, writes nothing
//   node scripts/seedProducts.js --apply    add products that are not there yet
//   node scripts/seedProducts.js --remove   delete only the products this script added
//   add --local to use the local database instead of the cloud one
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Product } from "../src/model/productModel.js";
import { buildProducts } from "./catalog.js";

dotenv.config();

const args = process.argv.slice(2);
const uri = args.includes("--local")
  ? process.env.mongoDb_URI
  : process.env.mongoDB_cloud_URI || process.env.mongoDb_URI;

const countByCategory = async () => {
  const rows = await Product.aggregate([{ $group: { _id: "$category", n: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  return rows.map((r) => `${r._id}: ${r.n}`).join(", ") || "empty";
};

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  // Print the host only; never the connection string, which holds the password.
  console.log(`Database: ${mongoose.connection.host}/${mongoose.connection.name}`);
  console.log("Before:", await countByCategory(), `(total ${await Product.countDocuments()})`);

  const products = buildProducts();
  
  if (args.includes("--remove")) {
    const { deletedCount } = await Product.deleteMany({ "images.fileId": /^seed-catalog-/ });
    console.log(`Removed ${deletedCount} products`);
  } else if (args.includes("--apply")) {
    // Matched by name; existing products are never modified.
    const present = new Set(await Product.distinct("name", { name: { $in: products.map((p) => p.name) } }));
    const added = await Product.insertMany(products.filter((p) => !present.has(p.name)));
    console.log(`Added ${added.length}, skipped ${present.size} already present`);
  } else {
    const existing = await Product.countDocuments({ name: { $in: products.map((p) => p.name) } });
    console.log(`Preview: ${products.length - existing} would be added. Run with --apply to write.`);
  }

  console.log("After:", await countByCategory(), `(total ${await Product.countDocuments()})`);
} catch (err) {
  console.error("Seeding failed:", err.message.replace(/mongodb(\+srv)?:\/\/\S+/g, "[uri hidden]"));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
