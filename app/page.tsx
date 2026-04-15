import { LoginWithGoogleButton } from "@/components/auth-buttons";
import { getAuthOptions, getMissingAuthEnvVars, hasRequiredAuthEnv } from "@/lib/auth";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const missingEnvVars = getMissingAuthEnvVars();
  const authReady = hasRequiredAuthEnv();

  if (authReady) {
    const session = await getServerSession(getAuthOptions());

    if (session?.accessToken) {
      redirect("/dashboard");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="glass-card grid w-full max-w-6xl gap-8 overflow-hidden rounded-[2rem] p-6 lg:grid-cols-[1.15fr_0.85fr] lg:p-10">
        <section className="relative overflow-hidden rounded-[1.75rem] bg-stone-950 px-7 py-10 text-stone-50 sm:px-10 sm:py-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,214,153,0.24),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(255,137,76,0.28),_transparent_40%)]" />
          <div className="relative space-y-8">
            <span className="inline-flex rounded-full border border-white/15 bg-white/8 px-4 py-1 font-mono text-xs uppercase tracking-[0.3em] text-stone-200">
              MCP Gmail Project
            </span>
            <div className="max-w-2xl space-y-5">
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
                Read your inbox faster with Gmail and Groq working together.
              </h1>
              <p className="max-w-xl text-base leading-7 text-stone-300 sm:text-lg">
                Sign in with Google, pull the latest emails from your inbox, and
                generate quick 2-3 sentence summaries with LLaMA 3.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <p className="font-mono text-xs uppercase tracking-[0.24em] text-stone-400">
                  Auth
                </p>
                <p className="mt-2 text-sm leading-6 text-stone-200">
                  Google OAuth via NextAuth with Gmail readonly scope.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <p className="font-mono text-xs uppercase tracking-[0.24em] text-stone-400">
                  Inbox
                </p>
                <p className="mt-2 text-sm leading-6 text-stone-200">
                  Last 10 Gmail inbox messages with subject, sender, and date.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <p className="font-mono text-xs uppercase tracking-[0.24em] text-stone-400">
                  AI
                </p>
                <p className="mt-2 text-sm leading-6 text-stone-200">
                  Groq `llama3-8b-8192` summaries capped at 150 tokens.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-[1.75rem] bg-white/70 p-7 ring-1 ring-black/5 sm:p-10">
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
                Dashboard Access
              </p>
              <h2 className="text-3xl font-semibold tracking-tight text-balance">
                Connect your Gmail inbox in one click.
              </h2>
              <p className="text-sm leading-7 text-[var(--muted)] sm:text-base">
                The app keeps Gmail access on the server, fetches your inbox
                through protected route handlers, and lets you summarize each
                message only when you ask for it.
              </p>
            </div>

            <div className="rounded-3xl border border-[var(--border)] bg-[var(--accent-soft)]/45 p-5">
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--accent-strong)]">
                Included flow
              </p>
              <div className="mt-4 grid gap-3 text-sm text-stone-700">
                <p>1. Log in with Google</p>
                <p>2. Load your last 10 inbox emails</p>
                <p>3. Summarize any email on demand</p>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {authReady ? (
              <>
                <LoginWithGoogleButton />
                <p className="text-xs leading-6 text-[var(--muted)]">
                  Gmail access is limited to readonly permissions. No emails are
                  modified or sent from this app.
                </p>
              </>
            ) : (
              <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                <p className="font-medium">Auth setup is incomplete.</p>
                <p className="mt-2 leading-7">
                  Add these variables to `.env.local` and restart the dev
                  server:
                </p>
                <p className="mt-3 font-mono text-xs uppercase tracking-[0.18em] text-amber-800">
                  {missingEnvVars.join(", ")}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
