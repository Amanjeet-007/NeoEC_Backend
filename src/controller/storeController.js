import { publicDesign } from "../utils/storeDesign.js";
import { Seller } from "../model/sellerModel.js";
import { Product } from "../model/productModel.js";
import { uploadFile, deleteFile } from "../utils/imagekit.js";
import { slugProblem, uniqueSlug, whatsappDigits } from "../utils/storeSlug.js";
import { isProActive } from "../utils/orderNotify.js";
import { whatsappConfigured } from "../utils/whatsapp.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pageNumber = (v) => Math.max(1, parseInt(v, 10) || 1);
const pageSize = (v, fallback) => Math.min(48, Math.max(1, parseInt(v, 10) || fallback));

// _id is the tie-breaker so paginated results never repeat or skip items
const SORTS = {
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  rating: { rating: -1, _id: 1 },
  best_selling: { soldCount: -1, _id: 1 },
};

// ---------------------------------------------------------------------------------------------
// Owner endpoints (/api/seller/store)
// ---------------------------------------------------------------------------------------------
const ownerPayload = (seller) => ({
  shopName: seller.shopName,
  slug: seller.slug || "",
  tagline: seller.tagline || "",
  logo: seller.logo?.url || "",
  storeEnabled: seller.storeEnabled !== false,
  showWhatsapp: seller.showWhatsapp === true,
  plan: {
    active: Boolean(isProActive(seller)),
    expiresAt: isProActive(seller) ? seller.planExpiresAt : null,
  },
  whatsappOrders: seller.whatsappOrders === true && Boolean(isProActive(seller)),
  whatsappOrdersAvailable: whatsappConfigured(),
  whatsapp: seller.whatsapp || seller.phone || "",
  whatsappValid: Boolean(whatsappDigits(seller.whatsapp || seller.phone)),
});

const findOwnSeller = (req) => Seller.findOne({ user: req.user._id || req.user.id });

export const getMyStore = async (req, res) => {
  try {
    const seller = await findOwnSeller(req);
    if (!seller) return res.status(404).json({ success: false, message: "Seller profile not found" });
    if (!seller.slug) {
      seller.slug = await uniqueSlug(Seller, seller.shopName);
      await seller.save();
    }
    res.json({ success: true, store: ownerPayload(seller) });
  } catch (err) {
    console.error("getMyStore error:", err);
    res.status(500).json({ success: false, message: "Failed to load store settings" });
  }
};

export const updateMyStore = async (req, res) => {
  try {
    const seller = await findOwnSeller(req);
    if (!seller) return res.status(404).json({ success: false, message: "Seller profile not found" });

    const { slug, tagline, storeEnabled, showWhatsapp, whatsappOrders } = req.body || {};

    if (slug !== undefined && slug !== seller.slug) {
      const clean = String(slug).trim().toLowerCase();
      const problem = slugProblem(clean);
      if (problem) return res.status(400).json({ success: false, message: problem });
      if (await Seller.exists({ slug: clean, _id: { $ne: seller._id } })) {
        return res.status(409).json({ success: false, message: "That store name is already taken." });
      }
      seller.slug = clean;
    }
    if (tagline !== undefined) {
      if (typeof tagline !== "string" || tagline.length > 120) {
        return res.status(400).json({ success: false, message: "Tagline can be at most 120 characters." });
      }
      seller.tagline = tagline.trim();
    }
    if (storeEnabled !== undefined) seller.storeEnabled = Boolean(storeEnabled);
    if (showWhatsapp !== undefined) seller.showWhatsapp = Boolean(showWhatsapp);
    if (whatsappOrders !== undefined) {
      if (whatsappOrders && !isProActive(seller)) {
        return res.status(403).json({ success: false, message: "Receiving orders on WhatsApp is part of the paid plan." });
      }
      if (whatsappOrders && !whatsappDigits(seller.whatsapp || seller.phone)) {
        return res.status(400).json({ success: false, message: "Add a valid WhatsApp number to your seller profile first." });
      }
      seller.whatsappOrders = Boolean(whatsappOrders);
    }

    try {
      await seller.save();
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ success: false, message: "That store name is already taken." });
      }
      throw err;
    }
    res.json({ success: true, message: "Store settings saved", store: ownerPayload(seller) });
  } catch (err) {
    console.error("updateMyStore error:", err);
    res.status(500).json({ success: false, message: "Failed to save store settings" });
  }
};

export const uploadStoreLogo = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Choose an image (JPG, PNG or WebP, up to 3 MB)." });
    const seller = await findOwnSeller(req);
    if (!seller) return res.status(404).json({ success: false, message: "Seller profile not found" });

    const uploaded = await uploadFile(req.file, "/store-logos");
    const previous = seller.logo?.fileId;
    seller.logo = { url: uploaded.url, fileId: uploaded.fileId };
    await seller.save();
    if (previous) await deleteFile(previous);

    res.json({ success: true, message: "Logo updated", store: ownerPayload(seller) });
  } catch (err) {
    console.error("uploadStoreLogo error:", err);
    res.status(500).json({ success: false, message: "Could not upload the logo. Please try again." });
  }
};

export const removeStoreLogo = async (req, res) => {
  try {
    const seller = await findOwnSeller(req);
    if (!seller) return res.status(404).json({ success: false, message: "Seller profile not found" });
    const previous = seller.logo?.fileId;
    seller.logo = { url: "", fileId: "" };
    await seller.save();
    if (previous) await deleteFile(previous);
    res.json({ success: true, message: "Logo removed", store: ownerPayload(seller) });
  } catch (err) {
    console.error("removeStoreLogo error:", err);
    res.status(500).json({ success: false, message: "Could not remove the logo" });
  }
};

// ---------------------------------------------------------------------------------------------
// Public endpoints (/api/store/:slug). Never expose the shop's address, coordinates, phone,
// e-mail or user id. The WhatsApp number is public only when the seller chose to show it.
// ---------------------------------------------------------------------------------------------
const findPublicStore = (slug) =>
  Seller.findOne({
    slug: String(slug || "").toLowerCase(),
    status: "approved",
    storeEnabled: { $ne: false },
  }).lean();

export const getPublicStore = async (req, res) => {
  try {
    const seller = await findPublicStore(req.params.slug);
    if (!seller) return res.status(404).json({ success: false, message: "Store not found" });

    const productCount = await Product.countDocuments({ seller: seller.user });
    res.json({
      success: true,
      store: {
        slug: seller.slug,
        name: seller.shopName,
        tagline: seller.tagline || "",
        logo: seller.logo?.url || "",
        category: seller.category || "",
        deliveryZones: seller.deliveryZones || "",
        whatsapp: seller.showWhatsapp === true ? whatsappDigits(seller.whatsapp || seller.phone) : null,
        productCount,
        design: publicDesign(seller.design),
      },
    });
  } catch (err) {
    console.error("getPublicStore error:", err);
    res.status(500).json({ success: false, message: "Failed to load store" });
  }
};

export const getPublicStoreProducts = async (req, res) => {
  try {
    const seller = await findPublicStore(req.params.slug);
    if (!seller) return res.status(404).json({ success: false, message: "Store not found" });

    const page = pageNumber(req.query.page);
    const limit = pageSize(req.query.limit, 12);
    const query = { seller: seller.user };

    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      query.$or = [{ name: rx }, { description: rx }, { category: rx }, { brand: rx }];
    }

    const [products, total] = await Promise.all([
      Product.find(query)
        .sort(SORTS[req.query.sort] || { createdAt: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    res.json({ success: true, total, page, totalPages: Math.ceil(total / limit) || 1, products });
  } catch (err) {
    console.error("getPublicStoreProducts error:", err);
    res.status(500).json({ success: false, message: "Failed to load products" });
  }
};
