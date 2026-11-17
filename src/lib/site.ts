type SiteEnv = { NEXT_PUBLIC_SITE_URL?: string; VERCEL_PROJECT_PRODUCTION_URL?: string };

/** Our own URL: the one set by hand, else Vercel's production domain, else local dev. */
export function siteUrlFrom(env: SiteEnv): string {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

/** Stripe would send a real buyer back to localhost after paying; stop that before it starts. */
export function checkoutUrlProblem(url: string, nodeEnv: string | undefined): string | null {
  if (nodeEnv === "production" && url.includes("localhost")) {
    return `Site URL is ${url} in production. Set NEXT_PUBLIC_SITE_URL (or deploy on Vercel) so Stripe can return buyers to the store.`;
  }
  return null;
}

export const site = {
  name: "Loom & Lane",
  url: siteUrlFrom({ NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL }),
  footer: "Demo store for portfolio. Not a real business. Payments run in Stripe test mode.",
};
