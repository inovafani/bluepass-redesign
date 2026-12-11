import { describe, expect, it } from "vitest";
import { quoteView, type KaiCoreBluePassQuote } from "./quote-view";

const base: KaiCoreBluePassQuote = {
  id: "cmquote0000000000001",
  status: "READY_FOR_TRAVELLER",
  operationalStatus: "READY_FOR_TRAVELLER",
  selectedYachtName: "Alila Purnama",
  operatorName: "Alila Marine",
  destination: "Komodo",
  dateWindow: "20 July 2026",
  guests: 4,
  currency: "USD",
  grossPriceCents: 410000,
  conservationContributionCents: 20500,
  inclusions: null,
  exclusions: null,
  terms: null,
  paymentText: null,
  confirmationText: null,
};
const at = (operationalStatus: KaiCoreBluePassQuote["operationalStatus"], extra: Partial<KaiCoreBluePassQuote> = {}) => ({
  ...base,
  operationalStatus,
  ...extra,
});

describe("quoteView", () => {
  it("closes an expired quote instead of offering payment", () => {
    for (const stage of ["READY_FOR_TRAVELLER", "TRAVELLER_APPROVED", "PAYMENT_READY"] as const) {
      const view = quoteView(at(stage, { paymentExpired: true }));
      expect(view.action).toBeNull();
      expect(view.title).toBe("This quote has expired.");
      expect(view.lead).toContain("not been charged");
    }
  });

  it("does not expire a quote that has been paid", () => {
    expect(quoteView(at("PAID", { paymentExpired: true })).title).toBe("Payment received.");
  });

  it("offers payment as soon as there is a price, with no separate approval step", () => {
    for (const stage of ["READY_FOR_TRAVELLER", "TRAVELLER_APPROVED", "PAYMENT_READY"] as const) {
      expect(quoteView(at(stage)).action).toBe("pay");
      expect(quoteView(at(stage, { grossPriceCents: null })).action).toBeNull();
      expect(quoteView(at(stage, { grossPriceCents: 0 })).action).toBeNull();
    }
    for (const stage of ["NEEDS_FINAL_PRICE", "PAID", "BOOKING_CONFIRMED"] as const) {
      expect(quoteView(at(stage)).action).toBeNull();
    }
  });

  it("never claims a booking or a charge before they exist", () => {
    for (const stage of ["NEEDS_FINAL_PRICE", "READY_FOR_TRAVELLER", "TRAVELLER_APPROVED", "PAYMENT_READY"] as const) {
      const text = `${quoteView(at(stage)).title} ${quoteView(at(stage)).lead}`;
      expect(text).not.toMatch(/you are booked|payment received|confirmed\./i);
    }
    expect(quoteView(at("BOOKING_CONFIRMED")).title).toBe("You are booked.");
  });

  it("names the operator, with a fallback", () => {
    expect(quoteView(at("NEEDS_FINAL_PRICE")).title).toContain("Alila Marine");
    expect(quoteView(at("NEEDS_FINAL_PRICE", { operatorName: null })).title).toContain("your operator");
  });

  it("shows the payment banners only where they apply", () => {
    expect(quoteView(at("PAYMENT_READY"), "success").banner).toMatch(/refresh/i);
    expect(quoteView(at("TRAVELLER_APPROVED"), "success").banner).toMatch(/refresh/i);
    expect(quoteView(at("PAYMENT_READY"), "cancelled").banner).toMatch(/not been charged/i);
    expect(quoteView(at("READY_FOR_TRAVELLER"), "success").banner).toMatch(/refresh/i);
    expect(quoteView(at("READY_FOR_TRAVELLER"), "cancelled").banner).toMatch(/not been charged/i);
    expect(quoteView(at("PAID"), "success").banner).toBeNull();
    expect(quoteView(at("NEEDS_FINAL_PRICE"), "cancelled").banner).toBeNull();
    expect(quoteView(at("PAYMENT_READY")).banner).toBeNull();
  });
});
