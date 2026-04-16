"use client";

import type { GmailEmail } from "@/lib/types";
import { startTransition, useCallback, useEffect, useState } from "react";

type GmailTab = "PRIMARY" | "PROMOTIONS" | "SOCIAL" | "UPDATES";

const GMAIL_TABS: Array<{ label: string; value: GmailTab }> = [
  { label: "Primary", value: "PRIMARY" },
  { label: "Promotions", value: "PROMOTIONS" },
  { label: "Social", value: "SOCIAL" },
  { label: "Updates", value: "UPDATES" },
];

function formatEmailDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function DashboardClient() {
  const [emails, setEmails] = useState<GmailEmail[]>([]);
  const [activeTab, setActiveTab] = useState<GmailTab>("PRIMARY");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [summarizingIds, setSummarizingIds] = useState<string[]>([]);

  const loadEmails = useCallback(async (tab: GmailTab) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/emails?tab=${tab}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as {
        emails?: GmailEmail[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to fetch emails.");
      }

      setEmails(data.emails ?? []);
    } catch (fetchError) {
      const message =
        fetchError instanceof Error
          ? fetchError.message
          : "Something went wrong while loading emails.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEmails(activeTab);
  }, [activeTab, loadEmails]);

  async function handleSummarize(email: GmailEmail) {
    if (summarizingIds.includes(email.id)) {
      return;
    }

    setSummarizingIds((current) => [...current, email.id]);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          emailBody: email.body || email.snippet,
        }),
      });

      const data = (await response.json()) as {
        summary?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to summarize email.");
      }

      startTransition(() => {
        setSummaries((current) => ({
          ...current,
          [email.id]: data.summary ?? "No summary returned.",
        }));
      });
    } catch (summarizeError) {
      const message =
        summarizeError instanceof Error
          ? summarizeError.message
          : "Failed to summarize email.";

      setSummaries((current) => ({
        ...current,
        [email.id]: message,
      }));
    } finally {
      setSummarizingIds((current) =>
        current.filter((currentId) => currentId !== email.id),
      );
    }
  }

  return (
    <section className="glass-card rounded-[2rem] p-6 sm:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[var(--accent-strong)]">
            Inbox
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            Last 10 emails
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void loadEmails(activeTab)}
          className="inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-white/80 px-5 py-3 text-sm font-medium transition hover:bg-white sm:w-auto"
        >
          Refresh inbox
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        {GMAIL_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value)}
            className={
              activeTab === tab.value
                ? "inline-flex items-center justify-center rounded-full bg-stone-950 px-4 py-2 text-sm font-medium text-white transition"
                : "inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-white/80 px-4 py-2 text-sm font-medium text-stone-900 transition hover:bg-white"
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-[1.5rem] border border-[var(--border)] bg-white/70 p-5"
            >
              <div className="h-5 w-2/3 rounded-full bg-stone-200" />
              <div className="mt-4 h-4 w-1/2 rounded-full bg-stone-200" />
              <div className="mt-6 h-10 rounded-2xl bg-stone-200" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[1.5rem] border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadEmails(activeTab)}
            className="mt-4 inline-flex rounded-full bg-red-600 px-4 py-2 font-medium text-white transition hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : emails.length === 0 ? (
        <div className="rounded-[1.5rem] border border-[var(--border)] bg-white/70 p-6 text-sm text-[var(--muted)]">
          No inbox emails were returned from Gmail.
        </div>
      ) : (
        <div className="grid gap-4">
          {emails.map((email) => {
            const isSummarizing = summarizingIds.includes(email.id);
            const summary = summaries[email.id];

            return (
              <article
                key={email.id}
                className="overflow-hidden rounded-[1.6rem] border border-[var(--border)] bg-white/75 p-5 transition hover:bg-white"
              >
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_180px] lg:items-start">
                  <div className="min-w-0 space-y-3">
                    <div>
                      <p className="break-words text-lg font-semibold tracking-tight text-stone-900">
                        {email.subject || "(No subject)"}
                      </p>
                      <p className="mt-1 break-all text-sm text-[var(--muted)]">
                        From {email.from || "Unknown sender"}
                      </p>
                    </div>
                    <p className="break-words text-sm leading-7 text-stone-700">
                      {email.snippet || email.body || "No preview available."}
                    </p>
                  </div>

                  <div className="flex min-w-0 flex-col items-start gap-3 lg:items-end">
                    <p className="text-left font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--muted)] lg:text-right">
                      {formatEmailDate(email.date)}
                    </p>
                    <button
                      type="button"
                      disabled={isSummarizing}
                      onClick={() => void handleSummarize(email)}
                      className="inline-flex min-w-[120px] items-center justify-center rounded-full bg-stone-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-400"
                    >
                      {isSummarizing ? "Summarizing..." : "Summarize"}
                    </button>
                  </div>
                </div>

                {summary ? (
                  <div className="mt-5 rounded-[1.3rem] border border-[var(--accent-soft)] bg-[var(--accent-soft)]/40 p-4">
                    <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--accent-strong)]">
                      AI Summary
                    </p>
                    <p className="mt-3 text-sm leading-7 text-stone-800">
                      {summary}
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
