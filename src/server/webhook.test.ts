import Stripe from "stripe";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { handleStripeWebhook, paidInfoFrom } from "./webhook";

const secret = "whsec_test_secret";
const stripe = new Stripe("sk_test_dummy");
const sign = (body: string) => stripe.webhooks.generateTestHeaderString({ payload: body, secret });
const construct = (body: string, sig: string) => stripe.webhooks.constructEvent(body, sig, secret);

const completed = JSON.stringify({
  id: "evt_1", object: "event", type: "checkout.session.completed",
  data: { object: { id: "cs_1", object: "checkout.session", payment_status: "paid", customer_details: { email: "a@b.test", name: "A B" }, collected_information: { shipping_details: { name: "A B", address: { line1: "1 St", line2: null, city: "X", state: null, postal_code: "1", country: "US" } } } } },
});

describe("handleStripeWebhook", () => {
  it("fulfils a signed checkout.session.completed", async () => {
    const fulfil = vi.fn(async () => "paid");
    const r = await handleStripeWebhook(completed, sign(completed), { constructEvent: construct, fulfil });
    expect(r.status).toBe(200);
    expect(fulfil).toHaveBeenCalledWith("cs_1", { email: "a@b.test", name: "A B", address: { line1: "1 St", line2: null, city: "X", state: null, postalCode: "1", country: "US" } });
  });
  it("rejects a bad signature", async () => {
    const fulfil = vi.fn();
    const r = await handleStripeWebhook(completed, "t=1,v1=bad", { constructEvent: construct, fulfil });
    expect(r.status).toBe(400);
    expect(fulfil).not.toHaveBeenCalled();
  });
  it("rejects a missing signature", async () => {
    expect((await handleStripeWebhook(completed, null, { constructEvent: construct, fulfil: vi.fn() })).status).toBe(400);
  });
  it("does not fulfil an unpaid session", async () => {
    const unpaid = JSON.stringify({ id: "evt_3", object: "event", type: "checkout.session.completed", data: { object: { id: "cs_2", object: "checkout.session", payment_status: "unpaid" } } });
    const fulfil = vi.fn();
    const r = await handleStripeWebhook(unpaid, sign(unpaid), { constructEvent: construct, fulfil });
    expect(r).toEqual({ status: 200, body: "Not paid yet" });
    expect(fulfil).not.toHaveBeenCalled();
  });
  it("ignores other event types", async () => {
    const other = JSON.stringify({ id: "evt_2", object: "event", type: "customer.created", data: { object: {} } });
    const fulfil = vi.fn();
    expect((await handleStripeWebhook(other, sign(other), { constructEvent: construct, fulfil })).status).toBe(200);
    expect(fulfil).not.toHaveBeenCalled();
  });
  it("returns 500 when the database fails so Stripe retries", async () => {
    const r = await handleStripeWebhook(completed, sign(completed), { constructEvent: construct, fulfil: async () => { throw new Error("db down"); } });
    expect(r.status).toBe(500);
  });
});

describe("paidInfoFrom", () => {
  it("reads the legacy shipping_details field when collected_information has none", () => {
    // Older Stripe API versions put the address at the top level of the session.
    const legacy = {
      id: "cs_old", object: "checkout.session", customer_details: { email: "old@b.test", name: "Card Name" }, collected_information: null,
      shipping_details: { name: "Ship Name", address: { line1: "2 Rd", line2: "Apt 1", city: "Y", state: "CA", postal_code: "9", country: "US" } },
    } as unknown as Stripe.Checkout.Session;
    expect(paidInfoFrom(legacy)).toEqual({ email: "old@b.test", name: "Ship Name", address: { line1: "2 Rd", line2: "Apt 1", city: "Y", state: "CA", postalCode: "9", country: "US" } });
  });
  it("prefers collected_information when both are present", () => {
    const both = {
      id: "cs_new", object: "checkout.session", customer_details: { email: "n@b.test", name: null },
      collected_information: { shipping_details: { name: "New", address: { line1: "N", line2: null, city: null, state: null, postal_code: null, country: "GB" } } },
      shipping_details: { name: "Old", address: { line1: "O", line2: null, city: null, state: null, postal_code: null, country: "US" } },
    } as unknown as Stripe.Checkout.Session;
    expect(paidInfoFrom(both).name).toBe("New");
    expect(paidInfoFrom(both).address.country).toBe("GB");
  });
});
