import { describe, expect, it } from "vitest";
import { makeOrderNumber } from "./order-number";

describe("makeOrderNumber", () => {
  it("uses date and a 4-digit random part", () => {
    expect(makeOrderNumber(new Date("2026-11-20T10:00:00Z"), () => 0.0421)).toBe("LL-261120-0421");
    expect(makeOrderNumber(new Date("2026-01-05T10:00:00Z"), () => 0.9999)).toBe("LL-260105-9999");
  });
});
