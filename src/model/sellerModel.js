import mongoose from "mongoose";

const sellerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    shopName: {
      type: String,
      required: true,
      trim: true,
    },
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    whatsapp: {
      type: String,
      default: "",
    },
    address: {
      type: String,
      required: true,
    },
    // GeoJSON point, coordinates are [longitude, latitude]. Absent until the seller picks a spot.
    location: {
      type: { type: String, enum: ["Point"] },
      coordinates: { type: [Number], default: undefined },
    },
    locationLabel: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200,
    },
    // Public storefront: https://<site>/s/<slug>
    slug: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    tagline: { type: String, default: "", trim: true, maxlength: 120 },
    logo: {
      url: { type: String, default: "" },
      fileId: { type: String, default: "" },
    },
    storeEnabled: { type: Boolean, default: true },
    // Off unless the seller turns it on: the WhatsApp button is never shown by default.
    showWhatsapp: { type: Boolean, default: false },
    // Paid plan: lets the seller receive new orders on WhatsApp (Meta WhatsApp Cloud API).
    plan: { type: String, enum: ["free", "pro"], default: "free" },
    planExpiresAt: { type: Date },
    whatsappOrders: { type: Boolean, default: false },
    category: {
      type: String,
      default: "General",
    },
    deliveryZones: {
      type: String,
      default: "All India",
    },
    deliveryAvailable: {
      type: String,
      enum: ["yes", "no"],
      default: "yes",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved", // Auto-approved for frictionless demo/marketplace experience
    },
    totalRevenue: {
      type: Number,
      default: 0,
    },
    // Admin review of the application (set when an admin approves or rejects it).
    reviewNote: { type: String, default: "", maxlength: 500 },
    reviewedAt: { type: Date },
    // Per-store look. Empty = the default NEO design. Only ever written through utils/storeDesign.js (validated and scoped).
    design: {
      tokens: { type: mongoose.Schema.Types.Mixed, default: {} },
      cssSource: { type: String, default: "" },
      css: { type: String, default: "" },
      version: { type: Number, default: 0 },
      updatedAt: { type: Date },
      history: {
        type: [
          {
            tokens: { type: mongoose.Schema.Types.Mixed, default: {} },
            cssSource: { type: String, default: "" },
            css: { type: String, default: "" },
            version: { type: Number, default: 0 },
            at: { type: Date, default: Date.now },
            note: { type: String, default: "" },
          },
        ],
        default: [],
      },
    },
    rating: {
      type: Number,
      default: 4.9,
    },
  },
  { timestamps: true }
);

// Documents without a location are simply skipped by the 2dsphere index.
sellerSchema.index({ location: "2dsphere" });

export const Seller =mongoose.model("Seller", sellerSchema);
export default Seller;
