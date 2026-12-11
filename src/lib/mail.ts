import "server-only";
import { env } from "@/lib/env";

/**
 * Email over Brevo's HTTPS API (Render's free plan blocks SMTP ports). Brevo can send from a single
 * verified address, so the site doesn't need its own domain. Without credentials, development builds
 * print the message to the server log instead.
 */
export function mailConfigured() {
  const e = env();
  return Boolean(e.BREVO_API_KEY && e.MAIL_FROM);
}

/** Whether features that send email can be offered. */
export const canSendMail = () => mailConfigured() || env().NODE_ENV !== "production";

export async function sendMail(message: { to: string; subject: string; text: string; html: string }): Promise<boolean> {
  const e = env();
  if (!mailConfigured()) {
    if (e.NODE_ENV === "production") return false;
    console.info(`[mail] Not configured; this would be sent to ${message.to}:\n${message.subject}\n\n${message.text}`);
    return true;
  }
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": e.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: e.MAIL_FROM, name: e.MAIL_FROM_NAME },
        to: [{ email: message.to }],
        subject: message.subject,
        textContent: message.text,
        htmlContent: message.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[mail] Brevo answered ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error("[mail] Sending failed:", (err as Error).name);
    return false;
  }
}
