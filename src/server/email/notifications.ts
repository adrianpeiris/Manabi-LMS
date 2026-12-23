import { recordEmailNotification } from "@/server/database/db";
import type { EmailNotification } from "@/types/lms";

type AccountEmailEvent = "account_created" | "account_updated";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function sendAccountNotification(input: {
  name: string;
  email: string;
  role: "student" | "instructor";
  event: AccountEmailEvent;
  active: boolean;
}): Promise<{ status: EmailNotification["status"]; error?: string }> {
  const subject =
    input.event === "account_created"
      ? "Your Manabi LMS account is ready"
      : "Your Manabi LMS account was updated";
  const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  const message =
    input.event === "account_created"
      ? `An administrator created a ${input.role} account for you. Sign in at ${appUrl}. Your administrator will provide your initial password separately.`
      : input.active
        ? `Your Manabi LMS account is active with the ${input.role} role. Sign in at ${appUrl}.`
        : "Your Manabi LMS account has been deactivated. Contact your administrator if you believe this is a mistake.";
  const html = `<p>Hello ${escapeHtml(input.name)},</p><p>${escapeHtml(message)}</p><p>Manabi LMS</p>`;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    const error = "Email delivery is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.";
    recordEmailNotification({
      recipient: input.email,
      subject,
      event: input.event,
      status: "not_configured",
      error,
    });
    return { status: "not_configured", error };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject,
        html,
        text: `Hello ${input.name},\n\n${message}\n\nManabi LMS`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const responseText = await response.text();
    if (!response.ok) {
      const error = `Resend returned HTTP ${response.status}: ${responseText.slice(0, 300)}`;
      recordEmailNotification({
        recipient: input.email,
        subject,
        event: input.event,
        status: "failed",
        error,
      });
      return { status: "failed", error };
    }

    recordEmailNotification({
      recipient: input.email,
      subject,
      event: input.event,
      status: "sent",
    });
    return { status: "sent" };
  } catch (caught) {
    const error =
      caught instanceof Error ? caught.message.slice(0, 500) : "Email request failed.";
    recordEmailNotification({
      recipient: input.email,
      subject,
      event: input.event,
      status: "failed",
      error,
    });
    return { status: "failed", error };
  }
}
