import { HUB_SITE_URL } from "./tools";

export type SupportedCurrency =
  | "USD"
  | "EUR"
  | "GBP"
  | "CAD"
  | "AUD"
  | "MXN"
  | "CHF"
  | "SEK"
  | "DKK"
  | "PLN";

export const SUPPORTED_CURRENCIES: SupportedCurrency[] = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "MXN",
  "CHF",
  "SEK",
  "DKK",
  "PLN",
];

export const CURRENCY_META: Record<
  SupportedCurrency,
  { code: SupportedCurrency; sym: string; fxRate: number; amounts: Record<number, string> }
> = {
  USD: { code: "USD", sym: "$", fxRate: 1, amounts: { 12: "12.00", 29: "29.00", 59: "59.00", 79: "79.00", 99: "99.00" } },
  EUR: { code: "EUR", sym: "€", fxRate: 0.92, amounts: { 12: "11.00", 29: "27.00", 59: "55.00", 79: "69.00", 99: "89.00" } },
  GBP: { code: "GBP", sym: "£", fxRate: 0.79, amounts: { 12: "10.00", 29: "23.00", 59: "47.00", 79: "59.00", 99: "79.00" } },
  CAD: { code: "CAD", sym: "CA$", fxRate: 1.38, amounts: { 12: "17.00", 29: "39.00", 59: "79.00", 79: "109.00", 99: "135.00" } },
  AUD: { code: "AUD", sym: "A$", fxRate: 1.54, amounts: { 12: "19.00", 29: "45.00", 59: "89.00", 79: "119.00", 99: "149.00" } },
  MXN: { code: "MXN", sym: "MX$", fxRate: 18.9, amounts: { 12: "229.00", 29: "549.00", 59: "1090.00", 79: "1490.00", 99: "1890.00" } },
  CHF: { code: "CHF", sym: "CHF ", fxRate: 0.88, amounts: { 12: "11.00", 29: "26.00", 59: "52.00", 79: "69.00", 99: "89.00" } },
  SEK: { code: "SEK", sym: "SEK ", fxRate: 10.7, amounts: { 12: "129.00", 29: "310.00", 59: "629.00", 79: "849.00", 99: "1050.00" } },
  DKK: { code: "DKK", sym: "DKK ", fxRate: 6.9, amounts: { 12: "85.00", 29: "199.00", 59: "399.00", 79: "529.00", 99: "679.00" } },
  PLN: { code: "PLN", sym: "PLN ", fxRate: 4.0, amounts: { 12: "49.00", 29: "115.00", 59: "235.00", 79: "315.00", 99: "395.00" } },
};

export interface BillingPlan {
  id: string;
  name: string;
  subtitle: string;
  priceUsd: number;
  billingCycle: string;
  badge?: string;
  checkoutUrl: string;
  paypalNoteHint: string;
  includes: string[];
}

export const PAYPAL_WEB_URL = "https://www.paypal.com/cgi-bin/webscr";
export const PAYPAL_RECEIVER_EMAIL = "matiascorrea2024@gmail.com";
export const PAYPAL_IPN_URL =
  "https://storedoctor.storedoctor-ai.workers.dev/api/paypal-ipn";
export const STOREDOCTOR_UNLOCK_URL =
  "https://storedoctor.storedoctor-ai.workers.dev/api/unlock-status";
export const SUPPORT_EMAIL = "matiascorrea2024@gmail.com";
export const BUYER_NONCE_STORAGE_KEY = "craftapp_hub_buyer_nonce_v1";

export function getOrCreateBuyerNonce(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(BUYER_NONCE_STORAGE_KEY);
    if (existing && /^ca_[a-z0-9]{8,32}$/i.test(existing)) {
      return existing;
    }
    const rand =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
        : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    const created = `ca_${rand}`;
    window.localStorage.setItem(BUYER_NONCE_STORAGE_KEY, created);
    return created;
  } catch {
    return `ca_${Math.random().toString(36).slice(2, 14)}`;
  }
}

export function getLocalizedAmount(priceUsd: number, currency: SupportedCurrency): string {
  const meta = CURRENCY_META[currency];
  return meta.amounts[priceUsd] ?? (priceUsd * meta.fxRate).toFixed(2);
}

export function formatLocalizedPrice(priceUsd: number, currency: SupportedCurrency): string {
  const meta = CURRENCY_META[currency];
  const amt = getLocalizedAmount(priceUsd, currency);
  const clean = amt.endsWith(".00") ? amt.slice(0, -3) : amt;
  return `${meta.sym}${clean}`;
}

export const AUTOMATED_UPGRADE_CONFIG = {
  payhipBundleUrl: process.env.NEXT_PUBLIC_PAYHIP_BUNDLE_URL || "",
  paypalSubscriptionsEnabled:
    process.env.NEXT_PUBLIC_PAYPAL_SUBSCRIPTIONS_ENABLED === "true",
};

export function buildPayPalCheckoutUrl(
  priceUsd: number,
  currency: SupportedCurrency = "USD",
  planId = "bundle-365",
  itemName = `CraftApp Studio Pass ($${priceUsd} USD)`,
  nonce?: string
): string {
  const amount = getLocalizedAmount(priceUsd, currency);
  const cleanNonce = (nonce || "").trim();
  const returnUrl = cleanNonce
    ? `${HUB_SITE_URL}?paid=1&nonce=${encodeURIComponent(cleanNonce)}`
    : `${HUB_SITE_URL}?paid=1`;
  const params = new URLSearchParams({
    cmd: "_xclick",
    business: PAYPAL_RECEIVER_EMAIL,
    item_name: itemName,
    amount,
    currency_code: currency,
    no_shipping: "1",
    rm: "1",
    custom: `craftapp-hub|${planId}|${cleanNonce || "craftapp-hub.pages.dev"}`,
    notify_url: PAYPAL_IPN_URL,
    return: returnUrl,
  });
  return `${PAYPAL_WEB_URL}?${params.toString()}`;
}

export function buildPayoneerInvoiceUrl(
  planName: string,
  priceUsd: number,
  currency: SupportedCurrency = "USD"
): string {
  const localLabel = `${formatLocalizedPrice(priceUsd, currency)} ${currency}`;
  const amountSummary =
    currency === "USD" ? `$${priceUsd} USD` : `${localLabel} ($${priceUsd} USD ACH equivalent)`;
  const subject = encodeURIComponent(`${planName} - Payoneer USD ACH Invoice (${amountSummary})`);
  const body = encodeURIComponent(
    `Hi CraftApp Studio,\n\nPlease send a Payoneer USD ACH (XX-1737) / B2B Invoice for:\nPlan: ${planName} (${amountSummary})\nPreferred Rail: Payoneer USD ACH (XX-1737) / B2B Invoice\nDelivery Email: `
  );
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}

export const HUB_PLANS: BillingPlan[] = [
  {
    id: "bundle-365",
    name: "All-Access Studio Bundle",
    subtitle:
      "Everything you need from quote to scope protection. Get both Pro studios for one year—pay once, keep working without automatic renewals.",
    priceUsd: 99,
    billingCycle: "one-time / 365 days",
    badge: "Save $39 vs buying separately",
    checkoutUrl:
      AUTOMATED_UPGRADE_CONFIG.payhipBundleUrl ||
      buildPayPalCheckoutUrl(99, "USD", "bundle-365", "CraftApp All-Access Studio Bundle (365-Day)"),
    paypalNoteHint:
      "Instant IPN verification via matiascorrea2024@gmail.com. Include your delivery email in checkout notes to receive both 365-day SC-PRO and RC-PRO license keys within 24 hours.",
    includes: [
      "Two 365-day Pro license keys: ScopeCraft Pro + RateCraft Pro ($138 combined value)",
      "Clean unbranded US Letter PDFs across 3-tier quotes, SOWs, and Change Orders",
      "Your studio branding, saved local library, and share links",
      "One-time payment via PayPal (10 currencies) or Payoneer USD ACH",
    ],
  },
  {
    id: "scopecraft-365",
    name: "ScopeCraft Pro (365-Day)",
    subtitle: "Structured SOWs + Paid Change Orders",
    priceUsd: 79,
    billingCycle: "one-time / 365 days",
    checkoutUrl: buildPayPalCheckoutUrl(79, "USD", "scopecraft-365", "ScopeCraft Pro (365-Day Pass)"),
    paypalNoteHint:
      "Instant IPN verification via matiascorrea2024@gmail.com. Your 365-day SC-PRO license key is emailed within 24 hours.",
    includes: [
      "Clean SOW & Change Order PDFs with custom studio header",
      "Unlimited Change Order exports & saved local templates",
      "365-day SC-PRO license key emailed within 24 hours",
    ],
  },
  {
    id: "ratecraft-365",
    name: "RateCraft Pro (365-Day)",
    subtitle: "3-Tier Pricing & Quote PDF Studio",
    priceUsd: 59,
    billingCycle: "one-time / 365 days",
    checkoutUrl: buildPayPalCheckoutUrl(59, "USD", "ratecraft-365", "RateCraft Pro (365-Day Pass)"),
    paypalNoteHint:
      "Instant IPN verification via matiascorrea2024@gmail.com. Your 365-day RC-PRO license key is emailed within 24 hours.",
    includes: [
      "Clean 3-tier US Letter proposal PDFs with studio header",
      "Unlimited saved pricing presets & tier customization",
      "365-day RC-PRO license key emailed within 24 hours",
    ],
  },
  {
    id: "single-30",
    name: "Single-Tool 30-Day Pass",
    subtitle: "Try Pro on ScopeCraft or RateCraft",
    priceUsd: 12,
    billingCycle: "one-time / 30 days",
    checkoutUrl: buildPayPalCheckoutUrl(12, "USD", "single-30", "CraftApp Single-Tool 30-Day Pass"),
    paypalNoteHint:
      "PayPal note: EMAIL + SCOPECRAFT or EMAIL + RATECRAFT. Verified automatically via IPN; 30-day license key emailed within 24 hours.",
    includes: [
      "Choose ScopeCraft Pro OR RateCraft Pro in your PayPal note",
      "Clean PDF exports + custom branding for 30 days",
      "Zero recurring commitment",
    ],
  },
];
