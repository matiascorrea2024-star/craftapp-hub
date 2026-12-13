import { describe, expect, it } from "vitest";
import {
  HUB_PLANS,
  PAYPAL_IPN_URL,
  PAYPAL_RECEIVER_EMAIL,
  PAYPAL_WEB_URL,
  SUPPORTED_CURRENCIES,
  buildPayPalCheckoutUrl,
  buildPayoneerInvoiceUrl,
} from "@/config/billing";
import {
  STUDIO_TOOLS,
  buildTrackedUrl,
  resolveHighlightedTool,
  resolveSourceLabel,
} from "@/config/tools";
import {
  DEFAULT_INVOICE_INPUT,
  INVOICE_GUIDE_PAGES,
  generateInvoiceReminder,
} from "@/data/invoiceFollowUp";

describe("CraftApp Hub billing & PayPal IPN routing", () => {
  it("routes all paid passes to matiascorrea2024@gmail.com with StoreDoctor IPN and 10 currencies", () => {
    expect(PAYPAL_WEB_URL).toBe("https://www.paypal.com/cgi-bin/webscr");
    expect(PAYPAL_RECEIVER_EMAIL).toBe("matiascorrea2024@gmail.com");
    expect(PAYPAL_IPN_URL).toBe("https://storedoctor.storedoctor-ai.workers.dev/api/paypal-ipn");
    expect(SUPPORTED_CURRENCIES).toEqual(["USD", "EUR", "GBP", "CAD", "AUD", "MXN", "CHF", "SEK", "DKK", "PLN"]);

    const eurUrl = new URL(buildPayPalCheckoutUrl(99, "EUR", "bundle-365", "Bundle"));
    expect(eurUrl.origin + eurUrl.pathname).toBe("https://www.paypal.com/cgi-bin/webscr");
    expect(eurUrl.searchParams.get("business")).toBe("matiascorrea2024@gmail.com");
    expect(eurUrl.searchParams.get("currency_code")).toBe("EUR");
    expect(eurUrl.searchParams.get("amount")).toBe("89.00");
    expect(eurUrl.searchParams.get("notify_url")).toBe(PAYPAL_IPN_URL);
    expect(eurUrl.searchParams.get("custom")).toBe("craftapp-hub|bundle-365|craftapp-hub.pages.dev");
    expect(eurUrl.searchParams.get("return")).toBe("https://craftapp-hub.pages.dev?paid=1");

    const nonceUrl = new URL(buildPayPalCheckoutUrl(99, "USD", "bundle-365", "Bundle", "ca_testnonce99"));
    expect(nonceUrl.searchParams.get("custom")).toBe("craftapp-hub|bundle-365|ca_testnonce99");
    expect(nonceUrl.searchParams.get("return")).toBe("https://craftapp-hub.pages.dev?paid=1&nonce=ca_testnonce99");
    expect(nonceUrl.searchParams.get("rm")).toBe("1");

    for (const plan of HUB_PLANS) {
      const parsed = new URL(plan.checkoutUrl);
      expect(parsed.origin + parsed.pathname).toBe("https://www.paypal.com/cgi-bin/webscr");
      expect(parsed.searchParams.get("business")).toBe("matiascorrea2024@gmail.com");
      expect(parsed.searchParams.get("notify_url")).toBe(PAYPAL_IPN_URL);
      expect(plan.checkoutUrl.toLowerCase()).not.toContain("mercado");
      expect(plan.paypalNoteHint.length).toBeGreaterThan(20);
    }

    const payoneerHref = buildPayoneerInvoiceUrl("All-Access Studio Bundle", 99);
    expect(payoneerHref.startsWith("mailto:matiascorrea2024@gmail.com?")).toBe(true);
    expect(decodeURIComponent(payoneerHref)).toContain("Payoneer USD ACH (XX-1737)");
  });
});

describe("CraftApp Hub query-param routing & UTM tracking", () => {
  it("resolves ?tool= aliases cleanly including invoice", () => {
    expect(resolveHighlightedTool("rate")?.key).toBe("rate");
    expect(resolveHighlightedTool("audit")?.key).toBe("audit");
    expect(resolveHighlightedTool("scope")?.key).toBe("scope");
    expect(resolveHighlightedTool("invoice")?.key).toBe("invoice");
    expect(resolveHighlightedTool("overdue")?.key).toBe("invoice");
    expect(resolveHighlightedTool("unknown")).toBeNull();
    expect(resolveHighlightedTool(null)).toBeNull();
  });

  it("maps traffic source labels and builds UTM links safely", () => {
    expect(resolveSourceLabel("tiktok")).toBe("TikTok Bio");
    expect(resolveSourceLabel("reels")).toBe("Instagram Reels");
    expect(resolveSourceLabel(null)).toBe("Direct Launch");

    const tracked = buildTrackedUrl(STUDIO_TOOLS[0].baseUrl, "TikTok");
    const parsed = new URL(tracked);
    expect(parsed.origin).toBe("https://ratecraft-app.pages.dev");
    expect(parsed.searchParams.get("utm_source")).toBe("tiktok");
    expect(parsed.searchParams.get("utm_medium")).toBe("bio_hub");
    expect(parsed.searchParams.get("utm_campaign")).toBe("craftapp_studio");
  });
});

describe("InvoiceFollowUp generator & SEO guides", () => {
  it("generates stage/tone-specific email subjects, timeline, and covers 5 SEO guides", () => {
    expect(INVOICE_GUIDE_PAGES.length).toBe(5);

    const friendlyFirst = generateInvoiceReminder({
      ...DEFAULT_INVOICE_INPUT,
      tone: "friendly",
      stage: "first",
      daysOverdue: 4,
      amountUsd: 2400,
    });
    expect(friendlyFirst.subject).toContain("$2,400");
    expect(friendlyFirst.body).toContain("INV-2026-08");
    expect(friendlyFirst.timeline.length).toBe(3);
    expect(friendlyFirst.timeline[0].active).toBe(true);

    const firmFinal = generateInvoiceReminder({
      ...DEFAULT_INVOICE_INPUT,
      tone: "firm",
      stage: "final",
      daysOverdue: 28,
    });
    expect(firmFinal.subject).toContain("Work Pause Notice");
    expect(firmFinal.body.toLowerCase()).not.toContain("lawsuit");
    expect(firmFinal.body.toLowerCase()).not.toContain("collections");
    expect(firmFinal.timeline[2].active).toBe(true);
  });
});
