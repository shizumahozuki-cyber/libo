import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { isDemoMode, env } from "@/server/env";

export const dynamic = "force-dynamic";

/** DEVELOPMENT ONLY: shows emails captured by the dev email driver. 404 in production. */
export default async function DevMailbox() {
  if (!isDemoMode || env.EMAIL_DRIVER !== "dev") notFound();
  const mails = await db.devMail.findMany({ orderBy: { createdAt: "desc" }, take: 30 });
  return (
    <div className="mx-auto max-w-2xl p-6">
      <p className="t-badge text-purple-ink">Development only</p>
      <h1 className="t-display mt-1">Dev mailbox</h1>
      <p className="t-caption mt-1">Emails sent with EMAIL_DRIVER=dev. INTEGRATION REQUIRED for real delivery.</p>
      <div className="mt-6 space-y-3">
        {mails.map((m) => (
          <div key={m.id} className="rounded-card bg-white p-4 shadow-card">
            <p className="text-sm font-semibold">{m.subject}</p>
            <p className="t-caption">to {m.to} · {m.createdAt.toLocaleString()}</p>
            <pre className="mt-2 whitespace-pre-wrap break-all font-sans text-sm text-ink-soft">{m.text.split(/(https?:\/\/\S+)/).map((part, i) => (part.startsWith("http") ? <a key={i} href={part} className="font-semibold text-orange-ink underline">{part}</a> : part))}</pre>
          </div>
        ))}
        {!mails.length && <p className="t-caption">No mail yet.</p>}
      </div>
    </div>
  );
}
