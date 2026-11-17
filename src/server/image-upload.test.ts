import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { checkImageFile } from "./image-upload";

describe("checkImageFile", () => {
  it("accepts jpeg, png, webp up to 4 MB", () => {
    expect(checkImageFile({ type: "image/jpeg", size: 4 * 1024 * 1024 })).toBeNull();
    expect(checkImageFile({ type: "image/webp", size: 1000 })).toBeNull();
  });
  it("rejects other types and big files", () => {
    expect(checkImageFile({ type: "application/pdf", size: 10 })).toMatch(/JPG, PNG or WebP/);
    // Vercel caps a request body at 4.5 MB, so anything over 4 MB is refused with a clear message.
    expect(checkImageFile({ type: "image/png", size: 4 * 1024 * 1024 + 1 })).toBe("Images must be 4 MB or smaller.");
  });
});
