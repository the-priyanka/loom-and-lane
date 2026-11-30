# Loom & Lane

A demo clothing store, built as a portfolio project. Not a real business: payments run in Razorpay test mode and no real money moves.

**Live:** https://loom-and-lane-pi.vercel.app

![Home page](screenshots/desktop-home.png)

## Try it

1. Add something to the cart and press **Check out**.
2. In the Razorpay popup use test card `4100 2800 0000 1007`, any future date, any CVV. Leave "Save this card" unticked.
3. On the test bank page choose **Success**. The order page shows your order number.

Stock resets every night, so test orders never empty the shop.

## What it does

**Store**
- Home page with category links, and a shop page with filters (category, size, color, price) and sorting, all kept in the URL so a filtered page can be shared
- Product pages with a photo gallery and size and color variants, each with its own stock
- Cart in a side drawer and on its own page, saved in the browser
- Checkout through the Razorpay popup, in US dollars

**Payments**
- The amount always comes from database prices, never from the browser
- After the popup reports success, the server checks the Razorpay signature, then fetches the payment from Razorpay and checks the order, amount, currency and status before marking the order paid
- A signed Razorpay webhook does the same check, so an order is still marked paid if the buyer closes the tab right after paying
- Marking paid happens once: if the popup and the webhook arrive together, only one wins
- If two people buy the last item, the order is still paid and flagged "needs attention" for the admin

**Admin** (`/admin`, owner login only)
- Dashboard: paid orders, revenue, orders that need attention, and low-stock variants
- Products: create, edit, hide, upload and reorder photos, change stock per variant
- Orders: filter by paid, unpaid and needs attention; move an order from paid to shipped to delivered

## Stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Prisma 7 · PostgreSQL on Supabase · Supabase Storage for product photos · Auth.js (NextAuth 5) · Razorpay Checkout · Zod · Tailwind CSS 4 · Vitest (86 tests) · Vercel (with a daily cron job)

Lighthouse (mobile, live site): 96 to 100 in performance, accessibility, best practices and SEO on the home, shop, product and cart pages.

## Screenshots

| | |
|---|---|
| ![Shop with filters](screenshots/desktop-shop-filtered.png) | ![Product page](screenshots/desktop-product.png) |
| ![Razorpay popup](screenshots/desktop-razorpay-popup.png) | ![Order confirmed](screenshots/desktop-order-success.png) |
| ![Admin orders](screenshots/desktop-admin-orders.png) | ![Admin product edit](screenshots/desktop-admin-product-edit.png) |

Phone screenshots are in `screenshots/` too.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in the values
npx prisma migrate deploy
npm run db:seed
npm run dev
```

`.env.example` lists every setting. Razorpay keys must be test keys (`rzp_test_`); the app refuses anything else.

```bash
npm test
```
