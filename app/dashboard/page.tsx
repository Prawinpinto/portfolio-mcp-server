import { DashboardClient } from "@/components/dashboard-client";
import { LogoutButton } from "@/components/auth-buttons";
import { getAuthOptions, getMissingAuthEnvVars, hasRequiredAuthEnv } from "@/lib/auth";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (!hasRequiredAuthEnv()) {
    const missingEnvVars = getMissingAuthEnvVars();

    return (
      <main className="min-h-screen px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <section className="glass-card rounded-[2rem] p-8">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-strong)]">
              Setup Required
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">
              Authentication is not configured yet.
            </h1>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
              Add the missing auth variables to `.env.local`, then restart the
              dev server before opening the dashboard.
            </p>
            <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 font-mono text-xs uppercase tracking-[0.18em] text-amber-900">
              {missingEnvVars.join(", ")}
            </p>
          </section>
        </div>
      </main>
    );
  }

  const session = await getServerSession(getAuthOptions());

  if (!session?.accessToken) {
    redirect("/");
  }

  return (
    <main className="min-h-screen px-6 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="glass-card flex flex-col gap-5 rounded-[2rem] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-strong)]">
              Gmail Dashboard
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-balance">
              Your latest inbox messages, ready for quick triage.
            </h1>
            <p className="text-sm leading-7 text-[var(--muted)] sm:text-base">
              Signed in as{" "}
              <span className="font-medium text-stone-900">
                {session.user?.email ?? "Google user"}
              </span>
            </p>
          </div>
          <LogoutButton />
        </header>

        <DashboardClient />
      </div>
    </main>
  );
}
