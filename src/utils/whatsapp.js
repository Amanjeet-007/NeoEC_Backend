// WhatsApp Business Cloud API (Meta Graph API) - used only to notify paid sellers about new orders.
// Business-initiated messages must use a pre-approved template. Create one in Meta Business Manager:
//   name: new_order (or WHATSAPP_ORDER_TEMPLATE), language: en (or WHATSAPP_TEMPLATE_LANG), category: Utility
//   body: "New NEO order {{1}} from {{2}}. Items: {{3}}. Total: Rs {{4}}. Open Seller Studio for delivery details."
const apiBase = () => process.env.WHATSAPP_API_BASE || "https://graph.facebook.com/v21.0";

export const whatsappConfigured = () =>
  Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

// Template parameters may not contain new lines, tabs or runs of 4+ spaces.
const clean = (text, max = 200) =>
  String(text ?? "").replace(/[\r\n\t]+/g, " ").replace(/ {4,}/g, "   ").trim().slice(0, max) || "-";

export async function sendTemplateMessage({ to, params }) {
  if (!whatsappConfigured()) return { ok: false, skipped: true, error: "WhatsApp is not configured" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${apiBase()}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: process.env.WHATSAPP_ORDER_TEMPLATE || "new_order",
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text: clean(text) })) }],
        },
      }),
    });
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json())?.error?.message || ""; } catch { /* ignore */ }
      return { ok: false, status: res.status, error: detail || `HTTP ${res.status}` };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    return { ok: false, error: err?.name === "AbortError" ? "WhatsApp request timed out" : err?.message };
  } finally {
    clearTimeout(timer);
  }
}
