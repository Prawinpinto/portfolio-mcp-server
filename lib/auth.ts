import "server-only";

import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import type { JWT } from "next-auth/jwt";

const REQUIRED_AUTH_ENV_VARS = [
  "NEXTAUTH_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
] as const;

function requireEnv(name: (typeof REQUIRED_AUTH_ENV_VARS)[number]) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

export function getMissingAuthEnvVars() {
  return REQUIRED_AUTH_ENV_VARS.filter((name) => !process.env[name]);
}

export function hasRequiredAuthEnv() {
  return getMissingAuthEnvVars().length === 0;
}

async function refreshGoogleAccessToken(token: JWT): Promise<JWT> {
  if (!token.refreshToken) {
    return {
      ...token,
      accessTokenError: "RefreshAccessTokenError",
    };
  }

  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: requireEnv("GOOGLE_CLIENT_ID"),
        client_secret: requireEnv("GOOGLE_CLIENT_SECRET"),
        grant_type: "refresh_token",
        refresh_token: token.refreshToken,
      }),
    });

    const refreshedTokens = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!response.ok || !refreshedTokens.access_token) {
      console.error("[google-oauth][refresh-error]", refreshedTokens);

      return {
        ...token,
        accessTokenError: "RefreshAccessTokenError",
      };
    }

    return {
      ...token,
      accessToken: refreshedTokens.access_token,
      accessTokenExpires:
        Date.now() + (refreshedTokens.expires_in ?? 3600) * 1000,
      refreshToken: refreshedTokens.refresh_token ?? token.refreshToken,
      accessTokenError: undefined,
    };
  } catch (error) {
    console.error("[google-oauth][refresh-exception]", error);

    return {
      ...token,
      accessTokenError: "RefreshAccessTokenError",
    };
  }
}

export function getAuthOptions(): NextAuthOptions {
  return {
    secret: requireEnv("NEXTAUTH_SECRET"),
    debug: true,
    pages: {
      error: "/auth/error",
    },
    session: {
      strategy: "jwt",
    },
    providers: [
      GoogleProvider({
        clientId: requireEnv("GOOGLE_CLIENT_ID"),
        clientSecret: requireEnv("GOOGLE_CLIENT_SECRET"),
        authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
          scope:
            "openid email profile https://www.googleapis.com/auth/gmail.readonly",
          },
        },
      }),
    ],
    callbacks: {
      async jwt({ token, account }) {
        if (account?.access_token) {
          token.accessToken = account.access_token;
          token.refreshToken = account.refresh_token ?? token.refreshToken;
          token.accessTokenExpires = account.expires_at
            ? account.expires_at * 1000
            : Date.now() + 3600 * 1000;
          token.accessTokenError = undefined;

          return token;
        }

        if (
          typeof token.accessTokenExpires === "number" &&
          Date.now() < token.accessTokenExpires - 60_000
        ) {
          return token;
        }

        return refreshGoogleAccessToken(token);
      },
      async session({ session, token }) {
        if (typeof token.accessToken === "string") {
          session.accessToken = token.accessToken;
        }

        if (typeof token.accessTokenError === "string") {
          session.accessTokenError = token.accessTokenError;
        }

        return session;
      },
    },
    logger: {
      error(code, metadata) {
        console.error("[next-auth][error]", code, metadata);
      },
      warn(code) {
        console.warn("[next-auth][warn]", code);
      },
      debug(code, metadata) {
        console.debug("[next-auth][debug]", code, metadata);
      },
    },
  };
}
