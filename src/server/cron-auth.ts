import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Vercel Cron sends "Authorization: Bearer <CRON_SECRET>". No secret set means nobody gets in. */
export function isCronAuthorized(authorization: string | null, secret: string | undefined): boolean {
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const got = Buffer.from(authorization ?? "");
  // Constant-time compare, so response timing does not leak how much of the secret matched.
  return got.length === expected.length && timingSafeEqual(got, expected);
}
