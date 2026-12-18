import { Product } from "../model/productModel.js";
import { Seller } from "../model/sellerModel.js";
import { sendTemplateMessage, whatsappConfigured } from "./whatsapp.js";
import { whatsappDigits } from "./storeSlug.js";

export const isProActive = (seller) =>
  seller?.plan === "pro" && seller.planExpiresAt && new Date(seller.planExpiresAt) > new Date();

/**
 * Tells each paid seller (who switched on "orders on WhatsApp") about their part of a new order.
 * The message is deliberately short; delivery details stay inside Seller Studio.
 * Never throws: a WhatsApp problem must not affect the customer's order.
 */
export async function notifySellersOfOrder(order) {
  try {
    if (!whatsappConfigured()) return;

    const products = await Product.find({ _id: { $in: order.products.map((p) => p.product) } })
      .select("seller")
      .lean();
    const sellerOf = new Map(products.map((p) => [String(p._id), p.seller ? String(p.seller) : null]));
    const sellerIds = [...new Set([...sellerOf.values()].filter(Boolean))];
    if (!sellerIds.length) return;

    const sellers = await Seller.find({
      user: { $in: sellerIds },
      whatsappOrders: true,
      plan: "pro",
      planExpiresAt: { $gt: new Date() },
    }).lean();

    const firstName = String(order.shippingAddress?.fullName || "a customer").split(" ")[0];

    for (const seller of sellers) {
      const to = whatsappDigits(seller.whatsapp || seller.phone);
      if (!to) continue;
      const mine = order.products.filter((p) => sellerOf.get(String(p.product)) === String(seller.user));
      if (!mine.length) continue;
      const items = mine.map((p) => `${p.quantity} x ${p.name}`).join(", ");
      const total = mine.reduce((sum, p) => sum + p.priceAtPurchase * p.quantity, 0);

      const result = await sendTemplateMessage({ to, params: [order.orderId, firstName, items, total] });
      if (!result.ok) console.error(`WhatsApp order alert failed for ${order.orderId}:`, result.error);
    }
  } catch (err) {
    console.error("notifySellersOfOrder error:", err?.message);
  }
}
