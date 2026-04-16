import "server-only";

import Groq from "groq-sdk";

export async function summarizeEmail(emailBody: string) {
  const apiKey = process.env.GROQ_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("Missing GROQ_API_KEY");
  }

  const groq = new Groq({
    apiKey,
  });

  const content = emailBody.trim();

  if (!content) {
    return "No readable email body was found for this message.";
  }

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      temperature: 0.3,
      max_tokens: 150,
      messages: [
        {
          role: "system",
          content:
            "You summarize emails into 2 to 3 concise sentences. Focus on the main request, important dates, and any action items.",
        },
        {
          role: "user",
          content: `Summarize this email in 2 to 3 sentences:\n\n${content.slice(0, 12000)}`,
        },
      ],
    });

    return (
      completion.choices[0]?.message?.content?.trim() ??
      "Summary unavailable for this email."
    );
  } catch (error) {
    const maybeGroqError = error as Error & {
      status?: number;
      error?: {
        message?: string;
      };
    };

    const message =
      maybeGroqError.error?.message ??
      maybeGroqError.message ??
      "Failed to summarize email.";

    throw new Error(message);
  }
}
