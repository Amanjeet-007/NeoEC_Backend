import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    from: { type: String, enum: ["seller", "admin", "system"], required: true },
    authorName: { type: String, default: "" },
    text: { type: String, default: "", maxlength: 2000 },
    // Optional CSS pasted by the seller's own developer. Stored as text only: it is never applied until an admin loads it into a proposal.
    cssSource: { type: String, default: "", maxlength: 20000 },
    at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const designRequestSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "Seller", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    slug: { type: String, default: "" },
    shopName: { type: String, default: "" },
    // open: waiting for us | preview_ready: waiting for the seller | approved: waiting for us to publish | live | rejected | cancelled
    status: {
      type: String,
      enum: ["open", "preview_ready", "approved", "live", "rejected", "cancelled"],
      default: "open",
      index: true,
    },
    messages: { type: [messageSchema], default: [] },
    proposal: {
      tokens: { type: mongoose.Schema.Types.Mixed, default: {} },
      cssSource: { type: String, default: "" },
      css: { type: String, default: "" },
      updatedAt: { type: Date },
      updatedBy: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

export const DesignRequest = mongoose.model("DesignRequest", designRequestSchema);
