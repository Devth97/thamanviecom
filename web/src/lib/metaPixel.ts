// Meta Pixel helpers for the headless (Vercel) storefront.
//
// Scope: this site only sends the browser events that happen on thamanvi.com
// itself — PageView, ViewContent, AddToCart. Checkout is hosted by Shopify, and
// Shopify's Facebook & Instagram app already sends InitiateCheckout and
// Purchase from there (browser + Conversions API, deduplicated by Shopify).
// Do NOT fire InitiateCheckout or Purchase from this codebase, or they will be
// double counted.

/** Meta dataset "sarees" in business portfolio thamanvisarees. */
export const META_PIXEL_ID = "1298201641240939";

/**
 * Shopify's Facebook & Instagram app names catalog items
 * `shopify_<COUNTRY>_<productId>_<variantId>`. Using the same IDs lets Meta
 * match storefront events to catalog products (catalog ads, retargeting).
 */
const CATALOG_COUNTRY = "IN";

type FbqArgs = unknown[];
type Fbq = (...args: FbqArgs) => void;

declare global {
  interface Window {
    fbq?: Fbq;
    /** Events tracked before the Pixel base code ran; flushed by layout.tsx. */
    __metaQueue?: FbqArgs[];
  }
}

/** "gid://shopify/ProductVariant/123" → "123" */
export function shopifyNumericId(gid: string): string {
  return gid.split("/").pop()?.split("?")[0] ?? gid;
}

export function metaContentId(productGid: string, variantGid: string): string {
  return `shopify_${CATALOG_COUNTRY}_${shopifyNumericId(productGid)}_${shopifyNumericId(variantGid)}`;
}

function newEventId(eventName: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${eventName}.${rand}`;
}

export type MetaProductEvent = {
  productGid: string;
  variantGid: string;
  name: string;
  /** Unit price, e.g. "12500.0" */
  price: string;
  currency: string;
  quantity?: number;
};

/**
 * Sends a standard product event. Every event carries an eventID so a future
 * Conversions API sender can deduplicate against it.
 */
export function trackMetaProductEvent(
  eventName: "ViewContent" | "AddToCart",
  p: MetaProductEvent,
): void {
  if (typeof window === "undefined") return;
  const quantity = p.quantity ?? 1;
  const unitPrice = Number(p.price);
  if (!Number.isFinite(unitPrice)) return;

  const contentId = metaContentId(p.productGid, p.variantGid);
  const args: FbqArgs = [
    "track",
    eventName,
    {
      content_ids: [contentId],
      content_type: "product",
      content_name: p.name,
      contents: [{ id: contentId, quantity, item_price: unitPrice }],
      value: Math.round(unitPrice * quantity * 100) / 100,
      currency: p.currency,
    },
    { eventID: newEventId(eventName) },
  ];

  if (window.fbq) window.fbq(...args);
  else (window.__metaQueue ??= []).push(args);
}
