"use client";
import { useActionState } from "react";
import { adminLogin } from "@/server/admin-actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(adminLogin, null);
  return (
    <form action={action} className="mx-auto mt-16 max-w-sm space-y-4">
      <h1 className="text-2xl font-bold">Admin login</h1>
      <input name="email" type="email" required placeholder="Email" className="w-full rounded border border-neutral-300 p-2" />
      <input name="password" type="password" required placeholder="Password" className="w-full rounded border border-neutral-300 p-2" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={pending} className="w-full rounded-md bg-neutral-900 py-2 font-semibold text-white">{pending ? "Signing in..." : "Sign in"}</button>
    </form>
  );
}
