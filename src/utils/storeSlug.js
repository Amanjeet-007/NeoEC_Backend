// Store URL names: https://<site>/s/<slug>
export const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "auth", "cart", "store", "stores", "shop", "neo", "neoshop", "www", "help",
  "support", "login", "signup", "settings", "profile", "orders", "order", "track", "seller", "sellers",
  "request", "payment", "wishlist", "service", "search", "searched", "s", "static", "assets", "public",
]);

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

export const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");

/** Returns an error message, or "" when the slug is acceptable. */
export const slugProblem = (slug) => {
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) {
    return "Use 3-30 characters: lowercase letters, numbers and hyphens (not at the start or end).";
  }
  if (slug.includes("--")) return "Do not use two hyphens in a row.";
  if (RESERVED_SLUGS.has(slug)) return "That name is reserved. Please pick another one.";
  return "";
};

/** Picks a free slug starting from `base` (e.g. the shop name). */
export const uniqueSlug = async (Seller, base) => {
  let root = slugify(base);
  if (root.length < 3 || RESERVED_SLUGS.has(root)) root = `shop-${root}`.replace(/-+$/g, "");
  if (root.length < 3) root = "shop";
  for (let i = 0; i < 20; i++) {
    const suffix = i === 0 ? "" : `-${i === 1 ? 2 : Math.random().toString(36).slice(2, 6)}`;
    const candidate = (root.slice(0, 30 - suffix.length) + suffix).replace(/-+$/g, "");
    if (!slugProblem(candidate) && !(await Seller.exists({ slug: candidate }))) return candidate;
  }
  return `shop-${Date.now().toString(36)}`;
};

/** International digits for wa.me links (India default), or null when it does not look valid. */
export const whatsappDigits = (value) => {
  let d = String(value || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : null;
};
