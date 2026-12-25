import postcss from "postcss";

/**
 * Per-store design: a small set of validated "tokens" (become CSS variables) plus optional custom CSS.
 *
 * Nothing a seller or developer submits is trusted:
 *  - tokens are checked one by one against the TOKENS table below;
 *  - CSS is parsed, checked against an allow-list of properties, scoped to one wrapper element and re-written.
 * The compiled result is what gets stored and sent to browsers.
 */

export const FONT_STACKS = {
  modern: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  rounded: '"Trebuchet MS", "Segoe UI", Verdana, sans-serif',
  mono: '"Courier New", Courier, monospace',
};

const hexColor = (v) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toLowerCase() : null);
const intRange = (min, max) => (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

// name -> { cssVar, label, hint, default, check(value) -> cleaned value or null }
export const TOKENS = {
  brand: { cssVar: "--store-brand", label: "Brand colour", hint: "Buttons, prices and highlights", default: "#d9532f", check: hexColor },
  brandText: { cssVar: "--store-on-brand", label: "Text on brand colour", hint: "Text inside brand-coloured buttons", default: "#ffffff", check: hexColor },
  bg: { cssVar: "--store-bg", label: "Page background", hint: "Behind everything", default: "#faf9f6", check: hexColor },
  surface: { cssVar: "--store-surface", label: "Card background", hint: "Product cards and panels", default: "#ffffff", check: hexColor },
  text: { cssVar: "--store-text", label: "Main text", hint: "Names and headings", default: "#121417", check: hexColor },
  muted: { cssVar: "--store-muted", label: "Secondary text", hint: "Small print, old prices", default: "#6b7280", check: hexColor },
  border: { cssVar: "--store-border", label: "Borders", hint: "Card and input outlines", default: "#e5e7eb", check: hexColor },
  radius: { cssVar: "--store-radius", label: "Corner roundness (px)", hint: "0 = sharp, 32 = very round", default: 16, check: intRange(0, 32), unit: "px" },
  font: { cssVar: "--store-font", label: "Font style", hint: "modern, serif, rounded or mono", default: "modern", check: (v) => (Object.hasOwn(FONT_STACKS, v) ? v : null) },
  columns: { cssVar: "--store-columns", label: "Product columns on desktop", hint: "2 to 5", default: 4, check: intRange(2, 5) },
};

// Stable hooks (data-slot="...") that custom CSS may target. Keep these names when refactoring the UI.
export const SLOTS = [
  ["store-header", "Top bar of the store"],
  ["store-logo", "Logo circle"],
  ["store-name", "Shop name"],
  ["store-tagline", "Tagline under the name"],
  ["store-search", "Search box"],
  ["store-sort", "Sort menu"],
  ["store-grid", "Grid holding the products"],
  ["product-card", "One product card"],
  ["product-image", "Product picture area"],
  ["product-name", "Product name"],
  ["product-price", "Price line"],
  ["add-to-bag", "Add to Bag button"],
  ["whatsapp-button", "Chat on WhatsApp button (if the seller shows it)"],
  ["powered-by", "'Powered by NEO' line"],
];

export const MAX_CSS_BYTES = 20000;
const MAX_RULES = 300;
const MAX_DECLS = 2000;

export const defaultTokens = () => Object.fromEntries(Object.entries(TOKENS).map(([k, t]) => [k, t.default]));

/** Validate a tokens object. Unknown keys are errors, empty/undefined values are skipped. */
export function validateTokens(input) {
  if (input == null) return { ok: true, tokens: {} };
  if (typeof input !== "object" || Array.isArray(input)) return { ok: false, errors: ["tokens must be an object"] };
  const tokens = {};
  const errors = [];
  for (const [key, value] of Object.entries(input)) {
    const def = TOKENS[key];
    if (!def) {
      errors.push(`Unknown token "${key}". Allowed: ${Object.keys(TOKENS).join(", ")}`);
      continue;
    }
    if (value === "" || value == null) continue;
    const clean = def.check(value);
    if (clean === null) errors.push(`Invalid value for "${key}"`);
    else tokens[key] = clean;
  }
  return errors.length ? { ok: false, errors } : { ok: true, tokens };
}

/** Tokens -> { "--store-brand": "#d9532f", ... } ready for an inline style. */
export function tokensToVars(tokens = {}) {
  const vars = {};
  for (const [key, value] of Object.entries(tokens)) {
    const def = TOKENS[key];
    if (!def) continue;
    vars[def.cssVar] = key === "font" ? FONT_STACKS[value] : def.unit ? `${value}${def.unit}` : String(value);
  }
  return vars;
}

// ---------------------------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------------------------
const EXACT_PROPS = new Set([
  "color", "background", "background-color", "background-image", "background-size", "background-position", "background-repeat",
  "border", "border-radius", "border-color", "border-width", "border-style", "box-shadow", "outline", "outline-offset", "opacity",
  "display", "position", "top", "right", "bottom", "left", "z-index", "overflow", "overflow-x", "overflow-y", "visibility",
  "width", "height", "aspect-ratio", "object-fit", "object-position", "cursor", "transform", "transform-origin", "transition",
  "letter-spacing", "line-height", "text-align", "text-transform", "text-shadow", "white-space", "word-break", "filter", "gap",
  "row-gap", "column-gap", "order", "float", "clear", "vertical-align",
]);
const PROP_PREFIXES = [
  "margin", "padding", "border-", "grid", "flex", "font", "text-decoration", "text-indent", "min-", "max-",
  "align", "justify", "place-", "list-style",
];

const propAllowed = (prop) => {
  const p = prop.toLowerCase();
  if (p.startsWith("--")) return true;
  if (EXACT_PROPS.has(p)) return true;
  return PROP_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix));
};

const BAD_VALUE = /expression|javascript:|vbscript|data:|behavior|binding|@import|image-set|element\(|paint\(|attr\(|env\(|[\\<>]/i;
const ALLOWED_URL = /^https:\/\/ik\.imagekit\.io\/[\w\-./%~+=?&,]+$/i;
const BAD_SELECTOR = /(^|[\s>+~,(])(html|body|head)(?![\w-])|:root|:host|::backdrop|\\|[{};<>]/i;

function checkValue(prop, rawValue, problems, line) {
  const where = `line ${line}`;
  const value = String(rawValue).trim();
  if (BAD_VALUE.test(value)) {
    problems.push(`${where}: "${prop}" contains a value that is not allowed`);
    return;
  }
  const urls = [...value.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)];
  if (/url\(/i.test(value) && (urls.length === 0 || urls.some((m) => !ALLOWED_URL.test(m[2])))) {
    problems.push(`${where}: images in CSS must come from https://ik.imagekit.io/ (the NEO image host)`);
  }
  const lower = prop.toLowerCase();
  if (lower === "position" && !["static", "relative"].includes(value.toLowerCase())) {
    problems.push(`${where}: position can only be "static" or "relative"`);
  }
  if (lower === "z-index" && !(Number.isInteger(Number(value)) && Number(value) >= -1 && Number(value) <= 10)) {
    problems.push(`${where}: z-index must be a whole number from -1 to 10`);
  }
}

/**
 * Parse, validate and scope custom CSS.
 * Every selector gets the prefix [data-store-theme] so it can only affect the storefront wrapper.
 */
export function compileCss(source) {
  const src = typeof source === "string" ? source : "";
  if (!src.trim()) return { ok: true, css: "" };
  if (Buffer.byteLength(src, "utf8") > MAX_CSS_BYTES) return { ok: false, errors: [`CSS is larger than ${MAX_CSS_BYTES / 1000} KB`] };
  if (/<\/?[a-z!]/i.test(src)) return { ok: false, errors: ["CSS must not contain HTML"] };

  let root;
  try {
    root = postcss.parse(src);
  } catch (err) {
    return { ok: false, errors: [`CSS could not be read: ${String(err.reason || err.message).slice(0, 120)} (line ${err.line || "?"})`] };
  }

  const problems = [];
  let rules = 0;
  let decls = 0;

  const handleRule = (rule) => {
    rules += 1;
    const line = rule.source?.start?.line ?? "?";
    if (rule.nodes?.some((n) => n.type === "rule" || n.type === "atrule")) {
      problems.push(`line ${line}: nested rules are not supported, write each rule separately`);
      return;
    }
    const selectors = rule.selectors || [];
    if (!selectors.length) problems.push(`line ${line}: empty selector`);
    const scoped = [];
    for (const raw of selectors) {
      const sel = raw.trim();
      if (!sel || BAD_SELECTOR.test(sel) || sel.startsWith("&")) {
        problems.push(`line ${line}: selector "${sel.slice(0, 40)}" is not allowed (html, body, :root and nesting are blocked)`);
        continue;
      }
      scoped.push(`[data-store-theme] ${sel}`);
    }
    if (scoped.length) rule.selectors = scoped;

    rule.walkDecls((decl) => {
      decls += 1;
      const dLine = decl.source?.start?.line ?? line;
      if (!propAllowed(decl.prop)) {
        problems.push(`line ${dLine}: property "${decl.prop}" is not allowed`);
        return;
      }
      checkValue(decl.prop, decl.value, problems, dLine);
      decl.important = false; // keep rules predictable; scoped selectors already win over the base styles
    });
  };

  const handleContainer = (container, depth) => {
    container.each((node) => {
      if (node.type === "comment") {
        node.remove();
      } else if (node.type === "rule") {
        handleRule(node);
      } else if (node.type === "decl") {
        problems.push(`line ${node.source?.start?.line ?? "?"}: declarations must be inside a rule`);
      } else if (node.type === "atrule") {
        const line = node.source?.start?.line ?? "?";
        if (node.name.toLowerCase() === "media" && depth === 0 && /^[\w\s:().,<>=\-/]{1,120}$/.test(node.params)) {
          handleContainer(node, depth + 1);
        } else {
          problems.push(`line ${line}: "@${node.name}" is not allowed (only @media is supported)`);
        }
      }
    });
  };

  handleContainer(root, 0);
  if (rules > MAX_RULES) problems.push(`Too many rules (max ${MAX_RULES})`);
  if (decls > MAX_DECLS) problems.push(`Too many declarations (max ${MAX_DECLS})`);
  if (problems.length) return { ok: false, errors: problems.slice(0, 12) };

  const css = root.toString().trim();
  if (/[<]/.test(css)) return { ok: false, errors: ["CSS must not contain HTML"] };
  return { ok: true, css };
}

/** Everything a design needs, validated: used by admin "save proposal" and by tests. */
export function buildDesign({ tokens, cssSource }) {
  const t = validateTokens(tokens);
  const c = compileCss(cssSource);
  const errors = [...(t.ok ? [] : t.errors), ...(c.ok ? [] : c.errors)];
  if (errors.length) return { ok: false, errors };
  return { ok: true, tokens: t.tokens, cssSource: typeof cssSource === "string" ? cssSource : "", css: c.css };
}

/** What the public site receives. */
export const publicDesign = (design) => {
  if (!design) return null;
  const hasTokens = design.tokens && Object.keys(design.tokens).length > 0;
  if (!hasTokens && !design.css) return null;
  return { tokens: design.tokens || {}, vars: tokensToVars(design.tokens || {}), css: design.css || "", version: design.version || 0 };
};

export const designGuide = () => ({
  tokens: Object.entries(TOKENS).map(([name, t]) => ({ name, cssVar: t.cssVar, label: t.label, hint: t.hint, default: t.default })),
  fonts: Object.keys(FONT_STACKS),
  slots: SLOTS.map(([name, description]) => ({ name, description, selector: `[data-slot="${name}"]` })),
  rules: [
    "Selectors are automatically limited to the store page: write plain selectors like [data-slot=\"product-card\"] { ... }.",
    "Allowed at-rule: @media (for example @media (max-width: 640px)).",
    "Not allowed: @import, @font-face, nested rules, html/body/:root selectors, position other than static/relative, !important.",
    "Images in CSS must come from https://ik.imagekit.io/ (upload the picture in your request and we will host it).",
    `Maximum size ${MAX_CSS_BYTES / 1000} KB.`,
  ],
});
