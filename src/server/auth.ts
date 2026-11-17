import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/server/db";

declare module "next-auth" {
  interface Session { user: { id: string; role: string; email?: string | null } }
}

// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = "$2b$10$DUY55MDzTvk509tbm1Y9xufCRrabXrPdedHUfThirwhGYvzNgvcpK";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = schema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await db.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
        const hash = user?.passwordHash ?? DUMMY_HASH;
        const matches = await bcrypt.compare(parsed.data.password, hash);
        if (!user || !matches) return null;
        return { id: user.id, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) { token.sub = user.id; token.role = (user as { role?: string }).role; }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role = (token.role as string) ?? "CUSTOMER";
      return session;
    },
  },
});
