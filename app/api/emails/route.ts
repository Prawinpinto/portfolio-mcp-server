import { getAuthOptions, getMissingAuthEnvVars, hasRequiredAuthEnv } from "@/lib/auth";
import { getEmails, type GmailTab } from "@/lib/gmail";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GMAIL_TABS: GmailTab[] = ["PRIMARY", "PROMOTIONS", "SOCIAL", "UPDATES"];

export async function GET(request: Request) {
  if (!hasRequiredAuthEnv()) {
    return NextResponse.json(
      {
        error: `Missing environment variables: ${getMissingAuthEnvVars().join(", ")}`,
      },
      { status: 500 },
    );
  }

  const session = await getServerSession(getAuthOptions());

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = new URL(request.url).searchParams;
  const requestedTab = searchParams.get("tab") || "PRIMARY";
  const tab = GMAIL_TABS.includes(requestedTab as GmailTab)
    ? (requestedTab as GmailTab)
    : "PRIMARY";

  if (session.accessTokenError) {
    return NextResponse.json(
      {
        error:
          "Google access expired and could not be refreshed. Please sign out and sign in again.",
        code: session.accessTokenError,
      },
      { status: 401 },
    );
  }

  try {
    const emails = await getEmails(session.accessToken, tab);
    return NextResponse.json({ emails });
  } catch (error) {
    console.error("Failed to fetch Gmail emails", error);

    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch emails from Gmail.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
