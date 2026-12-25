import { Seller } from "../model/sellerModel.js";
import { User } from "../model/userModel.js";
import { Product } from "../model/productModel.js";
import { Order } from "../model/orderModel.js";
import { uniqueSlug } from "../utils/storeSlug.js";

// Validates a lat/lng pair and returns GeoJSON coordinates ([lng, lat]), or null if invalid.
export const toCoordinates = (lat, lng) => {
  if (lat === undefined || lat === null || lat === "" || lng === undefined || lng === null || lng === "") {
    return null;
  }
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null;
  return [Number(ln.toFixed(6)), Number(la.toFixed(6))];
};

const shopLocationPayload = (seller) => {
  const c = seller?.location?.coordinates;
  return {
    hasLocation: Array.isArray(c) && c.length === 2,
    lat: c?.[1] ?? null,
    lng: c?.[0] ?? null,
    label: seller?.locationLabel || "",
    shopName: seller?.shopName || "",
    address: seller?.address || "",
  };
};

// Owner only: read the shop's saved map location
export const getShopLocation = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const seller = await Seller.findOne({ user: userId }).select("shopName address location locationLabel").lean();
    if (!seller) {
      return res.status(404).json({ success: false, message: "Seller profile not found" });
    }
    return res.status(200).json({ success: true, location: shopLocationPayload(seller) });
  } catch (error) {
    console.error("getShopLocation error:", error);
    return res.status(500).json({ success: false, message: "Failed to load shop location" });
  }
};

// Owner only: set or change the shop's map location
export const updateShopLocation = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { lat, lng, label } = req.body || {};
    const coordinates = toCoordinates(lat, lng);
    if (!coordinates) {
      return res.status(400).json({
        success: false,
        message: "A valid latitude (-90 to 90) and longitude (-180 to 180) are required",
      });
    }

    const seller = await Seller.findOne({ user: userId });
    if (!seller) {
      return res.status(404).json({ success: false, message: "Seller profile not found" });
    }

    seller.location = { type: "Point", coordinates };
    seller.locationLabel = typeof label === "string" ? label.trim().slice(0, 200) : "";
    await seller.save();

    return res.status(200).json({
      success: true,
      message: "Shop location saved",
      location: shopLocationPayload(seller),
    });
  } catch (error) {
    console.error("updateShopLocation error:", error);
    return res.status(500).json({ success: false, message: "Failed to save shop location" });
  }
};

// Register as a seller / Upgrade account
export const registerSeller = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const {
      shopName,
      ownerName,
      phone,
      whatsapp,
      address,
      category = "General",
      deliveryZones = "Pan-India",
      deliveryAvailable = "yes",
      lat,
      lng,
      locationLabel,
    } = req.body;
    const coordinates = toCoordinates(lat, lng);

    if (!shopName || !ownerName || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: "Shop name, owner name, phone, and address are required",
      });
    }

    let seller = await Seller.findOne({ user: userId });

    if (seller) {
      seller.shopName = shopName;
      seller.ownerName = ownerName;
      seller.phone = phone;
      seller.whatsapp = whatsapp || phone;
      seller.address = address;
      seller.category = category;
      seller.deliveryZones = deliveryZones;
      seller.deliveryAvailable = deliveryAvailable;
      // An approved seller keeps editing their shop details; everyone else (new or rejected) waits for an admin.
      if (seller.status !== "approved") seller.status = "pending";
      if (coordinates) {
        seller.location = { type: "Point", coordinates };
        seller.locationLabel = typeof locationLabel === "string" ? locationLabel.trim().slice(0, 200) : "";
      }
      await seller.save();
    } else {
      seller = await Seller.create({
        user: userId,
        shopName,
        ownerName,
        phone,
        whatsapp: whatsapp || phone,
        address,
        category,
        deliveryZones,
        deliveryAvailable,
        status: "pending",
        ...(coordinates && {
          location: { type: "Point", coordinates },
          locationLabel: typeof locationLabel === "string" ? locationLabel.trim().slice(0, 200) : "",
        }),
      });
    }

    // Every seller gets a public store link right away
    if (!seller.slug) {
      seller.slug = await uniqueSlug(Seller, seller.shopName);
      await seller.save();
    }

    // The seller role is only given when an admin approves the application (see adminController.setSellerStatus).
    const approved = seller.status === "approved";
    const user = await User.findById(userId);
    if (user) {
      user.phone = phone;
      if (!user.address?.line1) {
        user.address = {
          fullName: ownerName,
          line1: address,
          city: "Delhi",
          state: "Delhi",
          pincode: "110001",
          country: "India",
        };
      }
      await user.save();
    }

    res.status(200).json({
      success: true,
      message: approved
        ? "Your shop details were updated."
        : "Application received. We will review it and let you know once your shop is approved.",
      pending: !approved,
      seller,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("registerSeller error:", err);
    res.status(500).json({ success: false, message: "Seller registration failed: " + err.message });
  }
};

// Get seller dashboard analytics
export const getSellerAnalytics = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    const [products, sellerProfile] = await Promise.all([
      Product.find({ seller: userId }),
      Seller.findOne({ user: userId }),
    ]);

    const productIds = products.map((p) => p._id);

    // Find orders that contain any of this seller's products
    const orders = await Order.find({ "products.product": { $in: productIds } })
      .sort({ createdAt: -1 })
      .populate("user", "name email");

    // Calculate revenue from seller's items in those orders
    let totalRevenue = 0;
    orders.forEach((order) => {
      order.products.forEach((p) => {
        if (productIds.some((id) => id.toString() === p.product.toString())) {
          totalRevenue += (p.priceAtPurchase || 0) * (p.quantity || 1);
        }
      });
    });

    // Low stock items
    const lowStockCount = products.filter((p) => p.stock <= 5).length;

    // Top selling products
    const sortedBySold = [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    const topProducts = sortedBySold.slice(0, 5).map((p) => ({
      _id: p._id,
      name: p.name,
      sold: p.soldCount || 0,
      stock: p.stock,
      price: p.price,
      image: p.images?.[0]?.name || "",
    }));

    // Recent orders formatted for table
    const formattedOrders = orders.slice(0, 10).map((o) => ({
      id: o.orderId,
      _id: o._id,
      customer: o.shippingAddress?.fullName || o.user?.name || "Customer",
      amount: "₹" + o.totalAmount,
      status: o.orderStatus,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    }));

    res.json({
      success: true,
      stats: [
        {
          label: "Total Revenue",
          value: "₹" + totalRevenue.toLocaleString("en-IN"),
          change: "+18.2% this month",
          positive: true,
        },
        {
          label: "Total Orders",
          value: orders.length.toString(),
          change: "+12.4% vs last week",
          positive: true,
        },
        {
          label: "Active Products",
          value: products.length.toString(),
          change: `${lowStockCount} low stock alerts`,
          positive: lowStockCount === 0,
        },
        {
          label: "Seller Rating",
          value: "4.9 ★",
          change: "Top Rated Badge",
          positive: true,
        },
      ],
      recentOrders: formattedOrders,
      topProducts,
      seller: sellerProfile || {
        shopName: req.user.name + "'s Official Store",
        status: "approved",
      },
    });
  } catch (err) {
    console.error("getSellerAnalytics error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all orders containing seller's products
export const getSellerOrders = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const products = await Product.find({ seller: userId }).select("_id");
    const productIds = products.map((p) => p._id);

    const orders = await Order.find({ "products.product": { $in: productIds } })
      .sort({ createdAt: -1 })
      .populate("user", "name email");

    res.json({ success: true, count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export default { registerSeller, getSellerAnalytics, getSellerOrders };
