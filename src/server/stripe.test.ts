import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { assertTestKey } from "./stripe";

describe("assertTestKey", () => {
  it("accepts test keys", () => expect(assertTestKey("sk_test_abc")).toBe("sk_test_abc"));
  it("refuses live and missing keys", () => {
    expect(() => assertTestKey("sk_live_abc")).toThrow(/test mode/);
    expect(() => assertTestKey(undefined)).toThrow(/test mode/);
    expect(() => assertTestKey("")).toThrow(/test mode/);
  });
});
