import { describe, expect, it } from "vitest";
import { toArabic } from "@/i18n/translate";
import { addAlert, alertOf, isOrderScreen, MAX_ALERTS, parseStaffEvent, showsOrder, type StaffEvent } from "./live-alerts";

const placed: StaffEvent = {
  type: "order_placed",
  orderId: 123,
  reference: "GG-123456",
  customerName: "Mona Saleh",
  totalPiastres: 183900,
  at: "2026-12-03T10:00:00.000Z",
};

describe("live alerts", () => {
  it("reads only staff events, and never throws on a bad one", () => {
    expect(parseStaffEvent("order_placed", JSON.stringify(placed))).toEqual({ ...placed, count: undefined });
    expect(parseStaffEvent("hello", "{}")).toBeNull();
    expect(parseStaffEvent("order_placed", "not json")).toBeNull();
    expect(parseStaffEvent("proof_uploaded", JSON.stringify({ orderId: "1" }))).toBeNull();
  });

  it("writes the alert for a new order and for payment photos, in both languages", () => {
    const order = alertOf(placed);
    expect(order).toMatchObject({ title: "New order #123 · 1,839 EGP", detail: "GG-123456 · Mona Saleh", href: "/orders/123" });
    expect(toArabic(order.title)).toBe("طلب جديد #123 · 1,839 ج.م");

    const one = alertOf({ ...placed, type: "proof_uploaded", count: 1 });
    expect(one.title).toBe("Payment photo for order #123");
    const two = alertOf({ ...placed, type: "proof_uploaded", count: 2 });
    expect(two.title).toBe("2 payment photos for order #123");
    for (const title of [one.title, two.title]) expect(toArabic(title)).not.toBe(title);
  });

  it("keeps the newest alerts first, once each, at most MAX_ALERTS", () => {
    let list = addAlert([], alertOf(placed));
    list = addAlert(list, alertOf(placed));
    expect(list).toHaveLength(1);
    for (let id = 1; id <= MAX_ALERTS + 5; id++) list = addAlert(list, alertOf({ ...placed, orderId: id }));
    expect(list).toHaveLength(MAX_ALERTS);
    expect(list[0].orderId).toBe(MAX_ALERTS + 5);
  });

  it("reloads only the screens that show the order", () => {
    expect(showsOrder("/", 123)).toBe(true);
    expect(showsOrder("/orders", 123)).toBe(true);
    expect(showsOrder("/orders/", 123)).toBe(true);
    expect(showsOrder("/orders/123", 123)).toBe(true);
    expect(showsOrder("/orders/124", 123)).toBe(false);
    expect(showsOrder("/products", 123)).toBe(false);
    expect(isOrderScreen("/orders/124")).toBe(true);
    expect(isOrderScreen("/customers")).toBe(false);
  });
});
