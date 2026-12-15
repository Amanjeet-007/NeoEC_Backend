import { User } from "../model/userModel.js";
import { Product } from "../model/productModel.js";
import { Order } from "../model/orderModel.js";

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

export default adminController;
