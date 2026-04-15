import "server-only";

import type { GmailEmail } from "@/lib/types";
import { google, type gmail_v1 } from "googleapis";

export type GmailTab = "PRIMARY" | "PROMOTIONS" | "SOCIAL" | "UPDATES";

const GMAIL_TAB_LABELS: Record<GmailTab, string[]> = {
  PRIMARY: ["INBOX", "CATEGORY_PERSONAL"],
  PROMOTIONS: ["INBOX", "CATEGORY_PROMOTIONS"],
  SOCIAL: ["INBOX", "CATEGORY_SOCIAL"],
  UPDATES: ["INBOX", "CATEGORY_UPDATES"],
};

function createGmailClient(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  return google.gmail({
    version: "v1",
    auth,
  });
}

function decodeBase64Url(value: string) {
  return Buffer.from(
    value.replace(/-/g, "+").replace(/_/g, "/"),
    "base64",
  ).toString("utf8");
}

function stripHtml(value: string) {
  return value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function extractPartByMimeType(
  payload: gmail_v1.Schema$MessagePart | undefined | null,
  mimeType: string,
): string {
  if (!payload) {
    return "";
  }

  if (payload.mimeType === mimeType && payload.body?.data) {
    const decoded = decodeBase64Url(payload.body.data);
    return mimeType === "text/html" ? stripHtml(decoded) : decoded.trim();
  }

  for (const part of payload.parts ?? []) {
    const content = extractPartByMimeType(part, mimeType);

    if (content) {
      return content;
    }
  }

  return "";
}

export function extractBody(
  payload: gmail_v1.Schema$MessagePart | null | undefined,
) {
  const plainText = extractPartByMimeType(payload, "text/plain");

  if (plainText) {
    return plainText;
  }

  const htmlText = extractPartByMimeType(payload, "text/html");

  if (htmlText) {
    return htmlText;
  }

  if (payload?.body?.data) {
    return stripHtml(decodeBase64Url(payload.body.data));
  }

  return "";
}

function getHeader(
  headers: gmail_v1.Schema$MessagePartHeader[] | undefined,
  name: string,
) {
  return headers?.find((header) => header.name?.toLowerCase() === name.toLowerCase())
    ?.value;
}

function getGoogleApiErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "Failed to fetch emails from Gmail.";
  }

  const maybeGoogleError = error as Error & {
    code?: number;
    errors?: Array<{ message?: string }>;
    response?: {
      status?: number;
      data?: {
        error?: {
          message?: string;
          status?: string;
        };
      };
    };
  };

  const detailedMessage =
    maybeGoogleError.response?.data?.error?.message ??
    maybeGoogleError.errors?.[0]?.message ??
    error.message;

  if (maybeGoogleError.response?.status === 403) {
    return `Gmail API access was denied: ${detailedMessage}`;
  }

  if (maybeGoogleError.response?.status === 401) {
    return `Google access token is invalid or expired: ${detailedMessage}`;
  }

  return detailedMessage || "Failed to fetch emails from Gmail.";
}

export async function getEmails(
  accessToken: string,
  tab: GmailTab = "PRIMARY",
): Promise<GmailEmail[]> {
  try {
    const gmail = createGmailClient(accessToken);
    const listResponse = await gmail.users.messages.list({
      userId: "me",
      labelIds: GMAIL_TAB_LABELS[tab],
      maxResults: 50,
    });

    const messages = listResponse.data.messages ?? [];

    const emails = await Promise.all(
      messages.map(async ({ id }) => {
        if (!id) {
          return null;
        }

        const messageResponse = await gmail.users.messages.get({
          userId: "me",
          id,
          format: "full",
        });

        const message = messageResponse.data;
        const headers = message.payload?.headers;
        const body = extractBody(message.payload).slice(0, 12000);

        return {
          id,
          subject: getHeader(headers, "Subject") ?? "",
          from: getHeader(headers, "From") ?? "",
          date:
            getHeader(headers, "Date") ??
            (message.internalDate
              ? new Date(Number(message.internalDate)).toISOString()
              : ""),
          snippet: message.snippet ?? "",
          body,
        } satisfies GmailEmail;
      }),
    );

    return emails.filter((email): email is GmailEmail => email !== null);
  } catch (error) {
    throw new Error(getGoogleApiErrorMessage(error));
  }
}
