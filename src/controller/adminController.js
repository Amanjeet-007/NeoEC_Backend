import { User } from "../model/userModel.js";
import { Product } from "../model/productModel.js";
import { Order } from "../model/orderModel.js";
import { Seller } from "../model/sellerModel.js";
import { DesignRequest } from "../model/designRequestModel.js";
import { buildDesign } from "../utils/storeDesign.js";
import { requestSummary, requestDetail, pickDesign } from "./designController.js";
import { uniqueSlug } from "../utils/storeSlug.js";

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


// ------------------------------------------------------------------------------------------
// Sellers: review applications and manage accounts
// ------------------------------------------------------------------------------------------
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sellerRow = (s, user) => ({
  _id: s._id,
  shopName: s.shopName,
  ownerName: s.ownerName,
  slug: s.slug || "",
  status: s.status,
  phone: s.phone,
  category: s.category,
  plan: s.plan,
  planExpiresAt: s.planExpiresAt || null,
  hasLocation: Boolean(s.location?.coordinates?.length),
  customDesign: Boolean(s.design?.css || (s.design?.tokens && Object.keys(s.design.tokens).length)),
  reviewNote: s.reviewNote || "",
  createdAt: s.createdAt,
  email: user?.email || "",
  role: user?.role || "",
});

export const listSellers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const query = {};
    if (["pending", "approved", "rejected"].includes(req.query.status)) query.status = req.query.status;
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 60) : "";
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      const users = await User.find({ email: rx }).select("_id").limit(50).lean();
      query.$or = [{ shopName: rx }, { ownerName: rx }, { slug: rx }, { phone: rx }, { user: { $in: users.map((u) => u._id) } }];
    }
    const [sellers, total, counts] = await Promise.all([
      Seller.find(query).sort({ status: 1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Seller.countDocuments(query),
      Seller.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);
    const users = await User.find({ _id: { $in: sellers.map((s) => s.user) } }).select("email role").lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    res.json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
      sellers: sellers.map((s) => sellerRow(s, byId.get(String(s.user)))),
    });
  } catch (err) {
    console.error("listSellers error:", err);
    res.status(500).json({ success: false, message: "Failed to load sellers" });
  }
};

export const getSellerDetail = async (req, res) => {
  try {
    const seller = await Seller.findById(req.params.id).lean();
    if (!seller) return res.status(404).json({ success: false, message: "Seller not found" });
    const [user, products, orders] = await Promise.all([
      User.findById(seller.user).select("name email role createdAt").lean(),
      Product.countDocuments({ seller: seller.user }),
      Order.countDocuments({ "products.product": { $in: (await Product.find({ seller: seller.user }).select("_id").lean()).map((p) => p._id) } }),
    ]);
    res.json({ success: true, seller: { ...sellerRow(seller, user), address: seller.address, whatsapp: seller.whatsapp, deliveryZones: seller.deliveryZones, locationLabel: seller.locationLabel, tagline: seller.tagline }, user, stats: { products, orders } });
  } catch (err) {
    res.status(404).json({ success: false, message: "Seller not found" });
  }
};

// approved -> the person becomes a seller; rejected -> they are an ordinary shopper again and their store is hidden.
export const setSellerStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) : "";
    if (!["approved", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ success: false, message: "status must be approved, rejected or pending" });
    }
    const seller = await Seller.findById(req.params.id);
    if (!seller) return res.status(404).json({ success: false, message: "Seller not found" });
    const user = await User.findById(seller.user);
    if (user?.role === "admin") return res.status(400).json({ success: false, message: "This account is an administrator" });

    seller.status = status;
    seller.reviewNote = note;
    seller.reviewedAt = new Date();
    if (status === "approved" && !seller.slug) seller.slug = await uniqueSlug(Seller, seller.shopName);
    await seller.save();
    if (user) {
      user.role = status === "approved" ? "seller" : "user";
      await user.save();
    }
    res.json({ success: true, seller: sellerRow(seller.toObject(), user) });
  } catch (err) {
    console.error("setSellerStatus error:", err);
    res.status(500).json({ success: false, message: "Failed to update seller" });
  }
};

// ------------------------------------------------------------------------------------------
// Design requests (the other side of the seller's chat)
// ------------------------------------------------------------------------------------------
export const listDesignRequests = async (req, res) => {
  try {
    const query = {};
    if (["open", "preview_ready", "approved", "live", "rejected", "cancelled"].includes(req.query.status)) query.status = req.query.status;
    const requests = await DesignRequest.find(query).sort({ updatedAt: -1 }).limit(100);
    const counts = await DesignRequest.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]);
    res.json({ success: true, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])), requests: requests.map(requestSummary) });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to load requests" });
  }
};

const findRequest = async (req, res) => {
  const request = await DesignRequest.findById(req.params.id).catch(() => null);
  if (!request) res.status(404).json({ success: false, message: "Request not found" });
  return request;
};

export const getDesignRequest = async (req, res) => {
  const request = await findRequest(req, res);
  if (!request) return;
  const seller = await Seller.findById(request.seller).lean();
  res.json({ success: true, request: requestDetail(request), current: seller ? { tokens: seller.design?.tokens || {}, cssSource: seller.design?.cssSource || "", version: seller.design?.version || 0 } : null });
};

export const adminReply = async (req, res) => {
  const request = await findRequest(req, res);
  if (!request) return;
  const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 2000) : "";
  if (!text) return res.status(400).json({ success: false, message: "Message is empty" });
  if (!["open", "preview_ready", "approved"].includes(request.status)) return res.status(409).json({ success: false, message: "This request is closed" });
  request.messages.push({ from: "admin", authorName: req.user.name || "NEO team", text });
  await request.save();
  res.status(201).json({ success: true, request: requestDetail(request) });
};

export const saveProposal = async (req, res) => {
  try {
    const request = await findRequest(req, res);
    if (!request) return;
    if (!["open", "preview_ready", "approved"].includes(request.status)) return res.status(409).json({ success: false, message: "This request is closed" });
    const built = buildDesign({ tokens: req.body?.tokens, cssSource: req.body?.cssSource });
    if (!built.ok) return res.status(400).json({ success: false, message: "The design has problems", errors: built.errors });
    request.proposal = { tokens: built.tokens, cssSource: built.cssSource, css: built.css, updatedAt: new Date(), updatedBy: req.user.name || "admin" };
    request.markModified("proposal");
    // Changing the proposal after the seller approved it needs a fresh approval.
    request.status = "preview_ready";
    request.messages.push({ from: "system", text: "A preview is ready. Open the preview, then approve it or tell us what to change." });
    await request.save();
    res.json({ success: true, request: requestDetail(request) });
  } catch (err) {
    console.error("saveProposal error:", err);
    res.status(500).json({ success: false, message: "Failed to save proposal" });
  }
};

export const publishRequest = async (req, res) => {
  try {
    const request = await findRequest(req, res);
    if (!request) return;
    if (request.status !== "approved") return res.status(409).json({ success: false, message: "The seller has not approved this preview yet" });
    const seller = await Seller.findById(request.seller);
    if (!seller) return res.status(404).json({ success: false, message: "Seller not found" });
    // Re-check at publish time: never trust what was stored earlier.
    const built = buildDesign({ tokens: request.proposal?.tokens, cssSource: request.proposal?.cssSource });
    if (!built.ok) return res.status(400).json({ success: false, message: "The design has problems", errors: built.errors });

    seller.design.history = [{ ...pickDesign(seller.design), note: `Replaced by request ${request._id}` }, ...(seller.design.history || [])].slice(0, 10);
    seller.design.tokens = built.tokens;
    seller.design.cssSource = built.cssSource;
    seller.design.css = built.css;
    seller.design.version = (seller.design.version || 0) + 1;
    seller.design.updatedAt = new Date();
    seller.markModified("design");
    await seller.save();

    request.status = "live";
    request.messages.push({ from: "system", text: "Your new design is now live." });
    await request.save();
    res.json({ success: true, request: requestDetail(request), version: seller.design.version });
  } catch (err) {
    console.error("publishRequest error:", err);
    res.status(500).json({ success: false, message: "Failed to publish" });
  }
};

export const rejectRequest = async (req, res) => {
  const request = await findRequest(req, res);
  if (!request) return;
  if (!["open", "preview_ready", "approved"].includes(request.status)) return res.status(409).json({ success: false, message: "This request is already closed" });
  const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 500) : "";
  request.status = "rejected";
  request.messages.push({ from: "system", text: text ? `We could not do this request: ${text}` : "We could not do this request." });
  await request.save();
  res.json({ success: true, request: requestDetail(request) });
};

export default adminController;
