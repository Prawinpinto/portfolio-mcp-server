"use client";

import { signIn, signOut } from "next-auth/react";

export function LoginWithGoogleButton() {
  return (
    <button
      type="button"
      onClick={() => void signIn("google", { callbackUrl: "/dashboard" })}
      className="inline-flex w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)] sm:w-auto"
    >
      Login with Google
    </button>
  );
}

export function LogoutButton() {
  return (
    <button
      type="button"
      onClick={() => void signOut({ callbackUrl: "/" })}
      className="inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-white/70 px-5 py-3 text-sm font-medium text-stone-900 transition hover:bg-white"
    >
      Sign out
    </button>
  );
}
