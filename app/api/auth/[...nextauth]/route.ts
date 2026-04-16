import { getAuthOptions, getMissingAuthEnvVars, hasRequiredAuthEnv } from "@/lib/auth";
import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type AuthRouteContext = {
  params: Promise<{
    nextauth: string[];
  }>;
};

async function handler(request: NextRequest, context: AuthRouteContext) {
  if (!hasRequiredAuthEnv()) {
    return NextResponse.json(
      {
        error: `Missing environment variables: ${getMissingAuthEnvVars().join(", ")}`,
      },
      { status: 500 },
    );
  }

  const authHandler = NextAuth(getAuthOptions());
  return authHandler(request, context);
}

export { handler as GET, handler as POST };
