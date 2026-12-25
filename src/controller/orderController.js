import { Order } from "../model/orderModel.js";
import { User } from "../model/userModel.js";
import { Product } from "../model/productModel.js";
import { Seller } from "../model/sellerModel.js";
import { toCoordinates } from "./sellerController.js";
import { notifySellersOfOrder } from "../utils/orderNotify.js";

// Place a new Order
export const placeOrder = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const {
      shippingAddress,
      paymentMethod = "COD",
      paymentStatus = "pending",
      couponCode = "",
      discountAmount = 0,
      customItems = null,
      deliveryLocation = null,
      razorpayPaymentId = "",
      razorpayOrderId = "",
      razorpaySignature = "",
    } = req.body;

    const user = await User.findById(userId).populate("cart.product");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Determine items: either customItems or from user.cart
    let orderItems = [];

    if (Array.isArray(customItems) && customItems.length > 0) {
      for (const item of customItems) {
        const prod = await Product.findById(item.productId || item.product);
        if (prod) {
          orderItems.push({
            product: prod._id,
            name: prod.name,
            image: prod.images?.[0]?.name || item.image || "",
            priceAtPurchase: prod.price,
            quantity: Number(item.quantity) || 1,
            color: item.color || "Crimson",
            size: item.size || "M",
          });
        }
      }
    } else {
      if (!user.cart || user.cart.length === 0) {
        return res.status(400).json({ success: false, message: "Your cart is empty" });
      }

      orderItems = user.cart
        .filter((item) => item.product)
        .map((item) => ({
          product: item.product._id,
          name: item.product.name,
          image: item.product.images?.[0]?.name || "",
          priceAtPurchase: item.product.price,
          quantity: item.quantity,
          color: "Crimson",
          size: "M",
        }));
    }

    if (orderItems.length === 0) {
      return res.status(400).json({ success: false, message: "No valid items found for order" });
    }

    // Calculate financials
    const subtotal = orderItems.reduce(
      (sum, item) => sum + item.quantity * item.priceAtPurchase,
      0
    );
    const shippingFee = subtotal > 499 ? 0 : 49;
    const discount = Math.min(Number(discountAmount) || 0, subtotal);
    const totalAmount = Math.max(0, subtotal + shippingFee - discount);

    // Update product stock and sold counts
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity, soldCount: item.quantity },
      });
    }

    const pin = toCoordinates(deliveryLocation?.lat, deliveryLocation?.lng);
    const orderId = "NEO-" + Math.floor(100000 + Math.random() * 900000);
    const trackingNumber = "TRK-NEO-" + Math.floor(1000000 + Math.random() * 9000000);

    const estDate = new Date();
    estDate.setDate(estDate.getDate() + 3);

    const order = await Order.create({
      orderId,
      user: userId,
      products: orderItems,
      shippingAddress: shippingAddress || user.address || {},
      ...(pin && { deliveryLocation: { lat: pin[1], lng: pin[0] } }),
      subtotal,
      shippingFee,
      discountAmount: discount,
      couponCode,
      totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === "COD" ? "pending" : (paymentStatus || "paid"),
      orderStatus: "placed",
      trackingNumber,
      carrier: "Neo Express Priority",
      estimatedDelivery: estDate,
      timeline: [
        {
          status: "placed",
          title: "Order Placed",
          description: "Order placed successfully via " + paymentMethod,
          time: new Date(),
        },
      ],
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    // Clear user's cart and register order
    user.cart = [];
    user.orders.push(order._id);
    await user.save();

    // Paid sellers can get a WhatsApp alert. Fire and forget: it must never delay or fail the order.
    notifySellersOfOrder(order).catch(() => {});

    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order,
    });
  } catch (err) {
    console.error("placeOrder Error:", err);
    res.status(500).json({ success: false, message: "Failed to place order: " + err.message });
  }
};

// Get all orders for the current user
export const getMyOrders = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const orders = await Order.find({ user: userId }).sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get single order by orderId or Mongo _id
export const getSingleOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findOne({
      $or: [{ orderId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    }).populate("products.product");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Map data for an order. Only the buyer who placed it can read it, and only once the order exists
// (i.e. after confirmation), so a shop's exact location is never exposed while browsing.
export const getOrderTracking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;
    const order = await Order.findOne({
      $or: [{ orderId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
      user: userId,
    }).populate("products.product", "seller");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const sellerIds = order.products.map((p) => p.product?.seller).filter(Boolean);
    const shops = sellerIds.length
      ? await Seller.find({ user: { $in: sellerIds }, "location.coordinates.1": { $exists: true } })
          .select("user shopName location phone")
          .lean()
      : [];
    // Orders can mix shops; track the first one that has a pinned location.
    const shop = sellerIds.map((sid) => shops.find((s) => String(s.user ?? "") === String(sid))).find(Boolean) || shops[0];

    const [lng, lat] = shop?.location?.coordinates || [];
    const dl = order.deliveryLocation;

    res.json({
      success: true,
      status: order.orderStatus,
      store: shop ? { name: shop.shopName, lat, lng, phone: shop.phone || "" } : null,
      customer: dl?.lat != null && dl?.lng != null ? { lat: dl.lat, lng: dl.lng } : null,
      outForDeliverySince:
        [...order.timeline].reverse().find((t) => t.status === "out_for_delivery")?.time || null,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update order status (for seller or admin)
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const validStatuses = ["placed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const order = await Order.findOne({
      $or: [{ orderId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    order.orderStatus = status;

    const titles = {
      placed: "Order Placed",
      processing: "Processing & Quality Check",
      shipped: "Shipped from Fulfillment Hub",
      out_for_delivery: "Out for Delivery",
      delivered: "Delivered to Customer",
      cancelled: "Order Cancelled",
    };

    order.timeline.push({
      status,
      title: titles[status] || status,
      description: note || `Order updated to ${status}`,
      time: new Date(),
    });

    await order.save();

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      order,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Cancel an order
export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id;

    const order = await Order.findOne({
      $or: [{ orderId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
      user: userId,
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.orderStatus === "delivered" || order.orderStatus === "shipped") {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel order after it has been shipped or delivered",
      });
    }

    order.orderStatus = "cancelled";
    order.timeline.push({
      status: "cancelled",
      title: "Cancelled by User",
      description: "User requested order cancellation",
      time: new Date(),
    });

    // Restore stock
    for (const item of order.products) {
      if (item.product) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
    }

    await order.save();

    res.json({
      success: true,
      message: "Order cancelled successfully",
      order,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Real-time Simulation: Move order to next step
export const simulateNextStep = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findOne({
      $or: [{ orderId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const steps = ["placed", "processing", "shipped", "out_for_delivery", "delivered"];
    const currentIndex = steps.indexOf(order.orderStatus);

    if (currentIndex >= 0 && currentIndex < steps.length - 1) {
      const nextStatus = steps[currentIndex + 1];
      order.orderStatus = nextStatus;

      const descriptions = {
        processing: "Package inspected, packed, and awaiting courier pickup.",
        shipped: "Dispatched from Delhi Hub via Neo Express Logistics.",
        out_for_delivery: "Courier executive is on the way to your delivery address.",
        delivered: "Delivered! Package handed over to recipient.",
      };

      order.timeline.push({
        status: nextStatus,
        title: nextStatus.replace(/_/g, " ").toUpperCase(),
        description: descriptions[nextStatus] || "Progress updated",
        time: new Date(),
      });

      await order.save();
      return res.json({ success: true, message: `Simulated to ${nextStatus}`, order });
    }

    res.json({ success: true, message: "Order is already at final status", order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export default {
  placeOrder,
  getMyOrders,
  getSingleOrder,
  updateOrderStatus,
  cancelOrder,
  simulateNextStep,
};
