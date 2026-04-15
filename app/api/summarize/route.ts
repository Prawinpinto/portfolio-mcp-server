import { getAuthOptions, getMissingAuthEnvVars, hasRequiredAuthEnv } from "@/lib/auth";
import { summarizeEmail } from "@/lib/groq";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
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

  const body = (await request.json().catch(() => null)) as
    | { emailBody?: unknown }
    | null;

  if (typeof body?.emailBody !== "string" || !body.emailBody.trim()) {
    return NextResponse.json(
      { error: "A valid email body is required." },
      { status: 400 },
    );
  }

  try {
    const summary = await summarizeEmail(body.emailBody);
    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Failed to summarize email", error);

    const message =
      error instanceof Error ? error.message : "Failed to summarize email.";

    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
