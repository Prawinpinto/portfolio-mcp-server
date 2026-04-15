import Link from "next/link";

const ERROR_HINTS: Record<string, string> = {
  AccessDenied:
    "Google sign-in was denied. If your OAuth app is in testing mode, make sure this Google account is added as a test user in Google Cloud Console.",
  Callback:
    "The OAuth callback did not complete. Double-check that your Google OAuth redirect URI includes http://localhost:3000/api/auth/callback/google exactly.",
  OAuthAccountNotLinked:
    "This email is already associated with a different sign-in method. Try the original provider for that account.",
  OAuthCallback:
    "Google redirected back, but the callback exchange failed. Verify your client ID, client secret, and authorized redirect URI.",
  OAuthCreateAccount:
    "The OAuth sign-in succeeded, but account creation failed unexpectedly.",
  OAuthSignin:
    "The Google sign-in request could not be started. This can happen when provider config or callback URLs do not match.",
  Configuration:
    "NextAuth configuration is invalid or incomplete. Recheck NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and NEXTAUTH_URL.",
  Verification:
    "The verification request expired or was already used.",
  Default:
    "The sign-in flow failed unexpectedly. Check the URL error code and the server console for the exact cause.",
};

type AuthErrorPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function AuthErrorPage({
  searchParams,
}: AuthErrorPageProps) {
  const resolvedSearchParams = await searchParams;
  const errorCode = resolvedSearchParams?.error ?? "Default";
  const hint = ERROR_HINTS[errorCode] ?? ERROR_HINTS.Default;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <section className="glass-card w-full max-w-2xl rounded-[2rem] p-8 sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-strong)]">
          Authentication Error
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Sign-in failed</h1>
        <p className="mt-4 text-sm leading-7 text-[var(--muted)] sm:text-base">
          {hint}
        </p>

        <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-5">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-amber-800">
            Error code
          </p>
          <p className="mt-3 font-mono text-sm text-amber-950">{errorCode}</p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
          >
            Back to home
          </Link>
          <Link
            href="/api/auth/signin"
            className="inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-white/80 px-5 py-3 text-sm font-medium transition hover:bg-white"
          >
            Open sign-in page
          </Link>
        </div>
      </section>
    </main>
  );
}
