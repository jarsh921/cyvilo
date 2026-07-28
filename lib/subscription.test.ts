import { describe, expect, it } from "vitest";
import { isSubscriptionActive, type MySubscription } from "./subscription";

function sub(overrides: Partial<MySubscription> = {}): MySubscription {
  return {
    plan: "standard",
    status: "active",
    cancel_at_period_end: false,
    current_period_end: null,
    ...overrides,
  };
}

describe("isSubscriptionActive", () => {
  it("is false for null (no subscription at all)", () => {
    expect(isSubscriptionActive(null)).toBe(false);
  });
  it("is true for status active", () => {
    expect(isSubscriptionActive(sub({ status: "active" }))).toBe(true);
  });
  it("is true for status trialing", () => {
    expect(isSubscriptionActive(sub({ status: "trialing" }))).toBe(true);
  });
  it("is false for status canceled", () => {
    expect(isSubscriptionActive(sub({ status: "canceled" }))).toBe(false);
  });
  it("is false for status past_due", () => {
    expect(isSubscriptionActive(sub({ status: "past_due" }))).toBe(false);
  });
  it("is true even if cancel_at_period_end is set -- still active until the period actually ends", () => {
    expect(isSubscriptionActive(sub({ status: "active", cancel_at_period_end: true }))).toBe(true);
  });
});
