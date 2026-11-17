import "server-only";

export class NotAdminError extends Error {
  constructor() { super("Admins only"); }
}

export async function requireAdmin(getSession: () => Promise<{ user?: { id?: string; role?: string } } | null>): Promise<{ id: string }> {
  const s = await getSession();
  if (!s?.user?.id || s.user.role !== "ADMIN") throw new NotAdminError();
  return { id: s.user.id };
}
