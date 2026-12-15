import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    fileId: { type: String, default: "" },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    originalPrice: {
      type: Number,
      default: function () {
        return Math.round(this.price * 1.25);
      },
    },
    discountPercent: {
      type: Number,
      default: 20,
    },
    stock: {
      type: Number,
      default: 10,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    // Finer grouping used to match similar products
    subCategory: {
      type: String,
      trim: true,
      default: "",
    },
    tags: {
      type: [String],
      default: [],
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    brand: {
      type: String,
      default: "NEO Premium",
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: 4.8,
    },
    numReviews: {
      type: Number,
      default: 12,
    },
    colors: {
      type: [String],
      default: ["Crimson Red", "Burnt Gold", "Retro Ice"],
    },
    sizes: {
      type: [String],
      default: ["S", "M", "L", "XL"],
    },
    features: {
      type: [String],
      default: ["Premium Quality Materials", "7-Day Easy Return Policy", "1-Year Official Warranty"],
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    searchCount: {
      type: Number,
      default: 0,
    },
    soldCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({
  name: "text",
  description: "text",
  brand: "text",
  category: "text",
});

export const Product = mongoose.model("Product", productSchema);
export default Product;
