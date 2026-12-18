import { User } from "../model/userModel.js";
import { Product } from "../model/productModel.js";
import { Order } from "../model/orderModel.js";
import { Seller } from "../model/sellerModel.js";

export const adminController = async (req, res) => {
  try {
    const users = await User.find().select("-password").limit(50);
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAdminStats = async (req, res) => {
  try {
    const [userCount, productCount, orderCount, recentOrders] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.find().sort({ createdAt: -1 }).limit(10).populate("user", "name email"),
    ]);

    const revenueResult = await Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    res.json({
      success: true,
      stats: {
        users: userCount,
        products: productCount,
        orders: orderCount,
        revenue: totalRevenue,
      },
      recentOrders,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Switch a seller between the free and paid plan (billing is handled outside the app for now).
export const setSellerPlan = async (req, res) => {
  try {
    const { slug, plan, months = 1 } = req.body || {};
    if (!slug || !["free", "pro"].includes(plan)) {
      return res.status(400).json({ success: false, message: "slug and plan ('free' or 'pro') are required" });
    }
    const seller = await Seller.findOne({ slug: String(slug).toLowerCase() });
    if (!seller) return res.status(404).json({ success: false, message: "Seller not found" });

    if (plan === "free") {
      seller.plan = "free";
      seller.planExpiresAt = undefined;
      seller.whatsappOrders = false;
    } else {
      const m = Number(months);
      if (!Number.isInteger(m) || m < 1 || m > 24) {
        return res.status(400).json({ success: false, message: "months must be a whole number from 1 to 24" });
      }
      // Renewing early extends from the current expiry instead of losing the remaining days.
      const start = seller.planExpiresAt && seller.planExpiresAt > new Date() ? seller.planExpiresAt : new Date();
      seller.plan = "pro";
      seller.planExpiresAt = new Date(start.getTime() + m * 30 * 24 * 60 * 60 * 1000);
    }
    await seller.save();
    res.json({ success: true, slug: seller.slug, plan: seller.plan, planExpiresAt: seller.planExpiresAt || null });
  } catch (err) {
    console.error("setSellerPlan error:", err);
    res.status(500).json({ success: false, message: "Failed to update plan" });
  }
};

export default adminController;
