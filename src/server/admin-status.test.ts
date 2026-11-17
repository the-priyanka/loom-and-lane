import { describe, expect, it } from "vitest";
import { nextStatus } from "./admin-status";

describe("nextStatus", () => {
  it("moves paid orders forward only", () => {
    expect(nextStatus("PAID")).toBe("SHIPPED");
    expect(nextStatus("SHIPPED")).toBe("DELIVERED");
    expect(nextStatus("DELIVERED")).toBeNull();
    expect(nextStatus("PENDING")).toBeNull();
    expect(nextStatus("CANCELLED")).toBeNull();
  });
});
