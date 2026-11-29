import "server-only";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { NotAdminError, requireAdmin } from "@/server/admin-guard";

// Call at the top of every admin component that reads data. A layout does not stop
// its child segments from rendering into the RSC payload, so each reader checks itself.
export async function verifyAdmin(): Promise<{ id: string }> {
  // Admin pages are per-request: without this, prerendering /admin logs errors.
  await connection();
  let admin: { id: string } | null = null;
  try {
    admin = await requireAdmin(auth);
  } catch (e) {
    if (!(e instanceof NotAdminError)) throw e;
  }
  if (!admin) redirect("/admin/login");
  return admin;
}
