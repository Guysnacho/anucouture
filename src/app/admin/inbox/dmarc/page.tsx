import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/access";
import { DMARC_WINDOW_DAYS, summarizeDmarc } from "@/lib/mail/dmarc/summary";
import { DMARC_MAILBOX } from "@/lib/mail/mailboxes";
import { dmarcReports } from "@/lib/mail/store";

export const metadata: Metadata = { title: "DMARC reports" };

export default async function DmarcPage() {
  await requireAdmin();
  const summary = summarizeDmarc(await dmarcReports(DMARC_WINDOW_DAYS));

  return (
    <div className="space-y-6">
      <Link href="/admin/inbox" className="text-sm text-gold underline underline-offset-4">Back to inbox</Link>
      <h1 className="font-serif text-4xl text-gold-soft">DMARC reports</h1>
      <p className="max-w-prose text-sm text-muted">
        Who sent mail as your domain in the last {DMARC_WINDOW_DAYS} days, as reported by receiving mail servers to {DMARC_MAILBOX}.
      </p>
      {summary.reports === 0 ? (
        <p className="text-muted">No reports yet. They start once the domain&apos;s DMARC record names that address.</p>
      ) : (
        <>
          <p>{summary.messages} messages in {summary.reports} reports: {summary.passed} passed, {summary.failed} failed.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs tracking-widest text-muted uppercase">
                <tr><th className="py-2 pr-4">Server</th><th className="pr-4">Service</th><th className="pr-4">Status</th><th className="pr-4">Messages</th><th className="pr-4">Failed</th><th>Reported by</th></tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {summary.sources.map((s) => (
                  <tr key={s.ip}>
                    <td className="py-2 pr-4">{s.ip}</td>
                    <td className="pr-4">{s.service || "Unknown"}</td>
                    <td className={`pr-4 capitalize ${s.status === "passing" ? "" : "text-red-300"}`}>{s.status}</td>
                    <td className="pr-4">{s.messages}</td>
                    <td className="pr-4">{s.failed}</td>
                    <td>{s.reporters.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
