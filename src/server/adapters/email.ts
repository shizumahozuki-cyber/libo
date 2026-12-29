import "server-only";
import { db } from "../db";
import { env } from "../env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailDriver {
  send(msg: EmailMessage): Promise<void>;
}

/** Development driver: stores mail in DevMail (view at /dev/mailbox) and logs it. */
const devDriver: EmailDriver = {
  async send(msg) {
    await db.devMail.create({ data: msg });
    console.info(`[email:dev] to=${msg.to} subject="${msg.subject}"\n${msg.text}`);
  },
};

/** INTEGRATION REQUIRED: production email (Resend). Implemented against the public REST API; untested without a key. */
const resendDriver: EmailDriver = {
  async send(msg) {
    if (!env.RESEND_API_KEY) throw new Error("INTEGRATION REQUIRED: RESEND_API_KEY is not set");
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: msg.to, subject: msg.subject, text: msg.text }),
    });
    if (!res.ok) throw new Error(`Email send failed: ${res.status}`);
  },
};

export const email: EmailDriver = env.EMAIL_DRIVER === "resend" ? resendDriver : devDriver;
