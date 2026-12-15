import mongoose from "mongoose";

const orderTimelineSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      enum: ["placed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"],
    },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    time: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderProductSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true },
    image: { type: String, default: "" },
    priceAtPurchase: { type: Number, required: true },
    quantity: { type: Number, required: true, default: 1 },
    color: { type: String, default: "" },
    size: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      default: function () {
        return "NEO-" + Math.floor(100000 + Math.random() * 900000);
      },
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    products: [orderProductSchema],
    shippingAddress: {
      fullName: { type: String, default: "Valued Customer" },
      phone: { type: String, default: "" },
      line1: { type: String, default: "" },
      line2: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      pincode: { type: String, default: "" },
      country: { type: String, default: "India" },
    },
    // Where the buyer pinned the delivery spot on the map (optional).
    deliveryLocation: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    subtotal: { type: Number, required: true, default: 0 },
    shippingFee: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    totalAmount: { type: Number, required: true },

    paymentMethod: {
      type: String,
      enum: ["COD", "Razorpay", "UPI", "Card", "Wallet"],
      default: "COD",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    orderStatus: {
      type: String,
      enum: ["placed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"],
      default: "placed",
    },

    trackingNumber: {
      type: String,
      default: function () {
        return "TRK-" + Math.floor(10000000 + Math.random() * 90000000);
      },
    },
    carrier: {
      type: String,
      default: "Neo Express Logistics",
    },
    estimatedDelivery: {
      type: Date,
      default: function () {
        const d = new Date();
        d.setDate(d.getDate() + 3);
        return d;
      },
    },
    timeline: {
      type: [orderTimelineSchema],
      default: function () {
        return [
          {
            status: "placed",
            title: "Order Placed",
            description: "Your order has been received and verified by NEO systems.",
            time: new Date(),
          },
        ];
      },
    },

    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpaySignature: String,
  },
  { timestamps: true }
);

export const Order = mongoose.model("Order", orderSchema);
export default Order;
