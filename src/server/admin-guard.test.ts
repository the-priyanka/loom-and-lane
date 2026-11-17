import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { NotAdminError, requireAdmin } from "./admin-guard";

describe("requireAdmin", () => {
  it("returns the admin id", async () => {
    expect(await requireAdmin(async () => ({ user: { id: "u1", role: "ADMIN" } }))).toEqual({ id: "u1" });
  });
  it("throws for customers and guests", async () => {
    await expect(requireAdmin(async () => ({ user: { id: "u2", role: "CUSTOMER" } }))).rejects.toBeInstanceOf(NotAdminError);
    await expect(requireAdmin(async () => null)).rejects.toBeInstanceOf(NotAdminError);
  });
});
