import { describe, expect, it } from "vitest";
import { checkoutUrlProblem, siteUrlFrom } from "./site";

describe("siteUrlFrom", () => {
  it("uses NEXT_PUBLIC_SITE_URL first, without a trailing slash", () => {
    expect(siteUrlFrom({ NEXT_PUBLIC_SITE_URL: "https://shop.test/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("https://shop.test");
  });
  it("falls back to the Vercel production domain", () => {
    expect(siteUrlFrom({ VERCEL_PROJECT_PRODUCTION_URL: "loom-and-lane.vercel.app" })).toBe("https://loom-and-lane.vercel.app");
  });
  it("falls back to localhost", () => {
    expect(siteUrlFrom({})).toBe("http://localhost:3000");
    expect(siteUrlFrom({ NEXT_PUBLIC_SITE_URL: "", VERCEL_PROJECT_PRODUCTION_URL: "" })).toBe("http://localhost:3000");
  });
});

describe("checkoutUrlProblem", () => {
  it("flags a localhost URL in production only", () => {
    expect(checkoutUrlProblem("http://localhost:3000", "production")).toMatch(/localhost/);
    expect(checkoutUrlProblem("http://localhost:3000", "development")).toBeNull();
    expect(checkoutUrlProblem("https://loom-and-lane.vercel.app", "production")).toBeNull();
  });
});
