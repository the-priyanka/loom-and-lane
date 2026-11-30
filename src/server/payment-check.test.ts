import { describe, expect, it } from "vitest";
import { checkPayment } from "./payment-check";

const expected = { paymentOrderId: "order_1", totalCents: 4800 };
const payment = { id: "pay_1", order_id: "order_1", status: "captured", amount: 4800, currency: "USD", email: "a@b.test", contact: "+919999999999" };

describe("checkPayment", () => {
  it("accepts a captured payment for the full amount and reads email and phone", () => {
    const r = checkPayment(payment, expected);
    expect(r).toEqual({
      ok: true,
      info: { paymentId: "pay_1", email: "a@b.test", phone: "+919999999999", name: null, address: { line1: null, line2: null, city: null, state: null, postalCode: null, country: null } },
    });
  });
  it("accepts an authorized payment (Razorpay captures it right after)", () => {
    expect(checkPayment({ ...payment, status: "authorized" }, expected).ok).toBe(true);
  });
  it("rejects a payment for another order, a short amount, another currency, or a failed payment", () => {
    expect(checkPayment({ ...payment, order_id: "order_2" }, expected).ok).toBe(false);
    expect(checkPayment({ ...payment, amount: 100 }, expected).ok).toBe(false);
    expect(checkPayment({ ...payment, currency: "INR" }, expected).ok).toBe(false);
    expect(checkPayment({ ...payment, status: "failed" }, expected).ok).toBe(false);
  });
  it("turns empty email and phone into null", () => {
    const r = checkPayment({ ...payment, email: "", contact: undefined }, expected);
    expect(r.ok && r.info.email).toBeNull();
    expect(r.ok && r.info.phone).toBeNull();
  });
});
