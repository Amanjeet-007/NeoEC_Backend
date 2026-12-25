import { Seller } from "../model/sellerModel.js";
import { DesignRequest } from "../model/designRequestModel.js";
import { designGuide, publicDesign, MAX_CSS_BYTES } from "../utils/storeDesign.js";

const ACTIVE = ["open", "preview_ready", "approved"];
const MAX_ACTIVE_REQUESTS = 3;
const HISTORY_LIMIT = 10;

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const cleanText = (v, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const cleanCss = (v) => (typeof v === "string" && v.trim() ? v.slice(0, MAX_CSS_BYTES + 1) : "");

const currentDesign = (seller) => ({
  tokens: seller.design?.tokens || {},
  cssSource: seller.design?.cssSource || "",
  css: seller.design?.css || "",
  version: seller.design?.version || 0,
  updatedAt: seller.design?.updatedAt || null,
  isDefault: !publicDesign(seller.design),
});

export const requestSummary = (r) => ({
  _id: r._id,
  status: r.status,
  shopName: r.shopName,
  slug: r.slug,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  lastMessage: r.messages?.length ? r.messages[r.messages.length - 1] : null,
  hasProposal: Boolean(r.proposal?.updatedAt),
});

export const requestDetail = (r) => ({
  ...requestSummary(r),
  messages: r.messages,
  proposal: r.proposal?.updatedAt
    ? { tokens: r.proposal.tokens || {}, cssSource: r.proposal.cssSource || "", css: r.proposal.css || "", updatedAt: r.proposal.updatedAt, updatedBy: r.proposal.updatedBy }
    : null,
});

// The approved seller record of the signed-in user.
async function mySeller(req, res) {
  const seller = await Seller.findOne({ user: req.userId });
  if (!seller || seller.status !== "approved") {
    fail(res, 403, "Your shop must be approved before you can change its design");
    return null;
  }
  return seller;
}

async function myRequest(req, res, seller) {
  const request = await DesignRequest.findOne({ _id: req.params.id, seller: seller._id });
  if (!request) fail(res, 404, "Request not found");
  return request;
}

const push = (request, from, authorName, text, extra = {}) => request.messages.push({ from, authorName, text, ...extra });

// ------------------------------------------------------------------------------------------
// Seller: current design
// ------------------------------------------------------------------------------------------
export const getMyDesign = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const requests = await DesignRequest.find({ seller: seller._id }).sort({ updatedAt: -1 }).limit(30);
    res.json({ success: true, design: currentDesign(seller), guide: designGuide(), requests: requests.map(requestSummary), slug: seller.slug });
  } catch (err) {
    console.error("getMyDesign error:", err);
    fail(res, 500, "Failed to load design");
  }
};

// Back to the default NEO design. Safe for the seller to do alone: it only removes customisation.
export const resetMyDesign = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    if (publicDesign(seller.design)) {
      seller.design.history = [{ ...pickDesign(seller.design), note: "Reset to default by seller" }, ...(seller.design.history || [])].slice(0, HISTORY_LIMIT);
    }
    seller.design.tokens = {};
    seller.design.cssSource = "";
    seller.design.css = "";
    seller.design.version = (seller.design.version || 0) + 1;
    seller.design.updatedAt = new Date();
    seller.markModified("design");
    await seller.save();
    res.json({ success: true, design: currentDesign(seller) });
  } catch (err) {
    console.error("resetMyDesign error:", err);
    fail(res, 500, "Failed to reset design");
  }
};

export const pickDesign = (d) => ({ tokens: d?.tokens || {}, cssSource: d?.cssSource || "", css: d?.css || "", version: d?.version || 0, at: new Date() });

// ------------------------------------------------------------------------------------------
// Seller: requests (the "chat")
// ------------------------------------------------------------------------------------------
export const createRequest = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const text = cleanText(req.body?.message);
    if (text.length < 5) return fail(res, 400, "Please describe the change you want (at least 5 characters)");
    const cssSource = cleanCss(req.body?.cssSource);
    if (cssSource.length > MAX_CSS_BYTES) return fail(res, 400, `CSS is larger than ${MAX_CSS_BYTES / 1000} KB`);

    const active = await DesignRequest.countDocuments({ seller: seller._id, status: { $in: ACTIVE } });
    if (active >= MAX_ACTIVE_REQUESTS) return fail(res, 429, "You already have several open requests. Please wait for them to finish or cancel one.");

    const request = new DesignRequest({ seller: seller._id, user: req.userId, slug: seller.slug, shopName: seller.shopName });
    push(request, "seller", seller.ownerName || seller.shopName, text, { cssSource });
    await request.save();
    res.status(201).json({ success: true, request: requestDetail(request) });
  } catch (err) {
    console.error("createRequest error:", err);
    fail(res, 500, "Failed to create request");
  }
};

export const getRequest = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const request = await myRequest(req, res, seller);
    if (request) res.json({ success: true, request: requestDetail(request) });
  } catch (err) {
    fail(res, 404, "Request not found");
  }
};

export const addMessage = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const request = await myRequest(req, res, seller);
    if (!request) return;
    if (!ACTIVE.includes(request.status)) return fail(res, 409, "This request is closed. Please start a new one.");
    const text = cleanText(req.body?.text);
    const cssSource = cleanCss(req.body?.cssSource);
    if (!text && !cssSource) return fail(res, 400, "Message is empty");
    if (cssSource.length > MAX_CSS_BYTES) return fail(res, 400, `CSS is larger than ${MAX_CSS_BYTES / 1000} KB`);
    push(request, "seller", seller.ownerName || seller.shopName, text, { cssSource });
    // A new message while we were waiting on the seller means they want something different.
    if (request.status === "preview_ready") request.status = "open";
    await request.save();
    res.status(201).json({ success: true, request: requestDetail(request) });
  } catch (err) {
    console.error("addMessage error:", err);
    fail(res, 500, "Failed to send message");
  }
};

export const approveRequest = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const request = await myRequest(req, res, seller);
    if (!request) return;
    if (request.status !== "preview_ready") return fail(res, 409, "There is no preview waiting for your approval");
    request.status = "approved";
    push(request, "system", "", "The seller approved the preview. It will go live shortly.");
    await request.save();
    res.json({ success: true, request: requestDetail(request) });
  } catch (err) {
    fail(res, 500, "Failed to approve");
  }
};

export const requestChanges = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const request = await myRequest(req, res, seller);
    if (!request) return;
    if (!["preview_ready", "approved"].includes(request.status)) return fail(res, 409, "Nothing to change right now");
    const text = cleanText(req.body?.text);
    if (text.length < 3) return fail(res, 400, "Please say what should change");
    push(request, "seller", seller.ownerName || seller.shopName, text);
    request.status = "open";
    await request.save();
    res.json({ success: true, request: requestDetail(request) });
  } catch (err) {
    fail(res, 500, "Failed to send");
  }
};

export const cancelRequest = async (req, res) => {
  try {
    const seller = await mySeller(req, res);
    if (!seller) return;
    const request = await myRequest(req, res, seller);
    if (!request) return;
    if (!ACTIVE.includes(request.status)) return fail(res, 409, "This request is already closed");
    request.status = "cancelled";
    push(request, "system", "", "The seller cancelled this request.");
    await request.save();
    res.json({ success: true, request: requestDetail(request) });
  } catch (err) {
    fail(res, 500, "Failed to cancel");
  }
};

// ------------------------------------------------------------------------------------------
// Preview: the seller (owner) or an admin sees the proposal on the real store page
// ------------------------------------------------------------------------------------------
export const getPreviewDesign = async (req, res) => {
  try {
    const request = await DesignRequest.findById(req.params.requestId);
    const seller = request && (await Seller.findById(request.seller));
    const isOwner = seller && String(seller.user) === String(req.userId);
    const isAdmin = req.user?.role === "admin";
    if (!request || !seller || seller.slug !== String(req.params.slug).toLowerCase() || !(isOwner || isAdmin)) {
      return fail(res, 404, "Preview not found");
    }
    if (!request.proposal?.updatedAt) return fail(res, 404, "There is no preview yet");
    res.json({ success: true, design: publicDesign(request.proposal), status: request.status });
  } catch (err) {
    fail(res, 404, "Preview not found");
  }
};
