import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { checkImageFile } from "./image-upload";

describe("checkImageFile", () => {
  it("accepts jpeg, png, webp up to 5 MB", () => {
    expect(checkImageFile({ type: "image/jpeg", size: 5 * 1024 * 1024 })).toBeNull();
    expect(checkImageFile({ type: "image/webp", size: 1000 })).toBeNull();
  });
  it("rejects other types and big files", () => {
    expect(checkImageFile({ type: "application/pdf", size: 10 })).toMatch(/JPG, PNG or WebP/);
    expect(checkImageFile({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
  });
});
