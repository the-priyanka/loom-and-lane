-- Payments moved from Stripe to Razorpay (Stripe is invite-only in India).
-- The Razorpay order id takes the place of the Stripe Checkout session id.
ALTER TABLE "Order" RENAME COLUMN "stripeSessionId" TO "paymentOrderId";
ALTER INDEX "Order_stripeSessionId_key" RENAME TO "Order_paymentOrderId_key";

-- Razorpay payment id and the buyer's phone from the Razorpay popup.
ALTER TABLE "Order" ADD COLUMN "paymentId" TEXT;
ALTER TABLE "Order" ADD COLUMN "phone" TEXT;
