export const site = {
  name: "Loom & Lane",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  footer: "Demo store for portfolio. Not a real business. Payments run in Stripe test mode.",
};
