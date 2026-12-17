import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requireAdmin } from "@/lib/access";
import { DMARC_MAILBOX, MAILBOXES } from "@/lib/mail/mailboxes";
import { listEmails, PAGE_SIZE } from "@/lib/mail/store";
import { checkForMissedMail } from "./actions";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin();
  const query = await searchParams;
  const folder = query.folder === "sent" ? "sent" : "received";
  const mailbox = typeof query.mailbox === "string" && MAILBOXES.includes(query.mailbox) ? query.mailbox : "";
  const page = Math.max(1, Number(query.page) || 1);
  const rows = await listEmails(folder === "sent" ? "out" : "in", mailbox, page, DMARC_MAILBOX);
  const href = (next: { folder?: string; mailbox?: string; page?: number }) => {
    const params = new URLSearchParams();
    const to = { folder, mailbox, page: 1, ...next };
    if (to.folder === "sent") params.set("folder", "sent");
    if (to.mailbox) params.set("mailbox", to.mailbox);
    if (to.page > 1) params.set("page", String(to.page));
    return `/admin/inbox${params.size ? `?${params}` : ""}`;
  };
  const chip = (active: boolean) =>
    `border px-3 py-1.5 ${active ? "border-gold bg-gold text-background" : "border-white/20 hover:border-gold"}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-serif text-4xl text-gold-soft">Inbox</h1>
        <Link href="/admin/inbox/compose" className="bg-gold px-5 py-2.5 text-xs tracking-widest text-background uppercase">Compose</Link>
        <Link href="/admin/inbox/dmarc" className="text-sm text-gold underline underline-offset-4">DMARC reports</Link>
      </div>
      <div className="mt-6 flex flex-wrap gap-2 text-xs tracking-widest uppercase">
        {(["received", "sent"] as const).map((f) => (
          <Link key={f} href={href({ folder: f })} aria-current={f === folder ? "true" : undefined} className={chip(f === folder)}>{f}</Link>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        {["", ...MAILBOXES].map((m) => (
          <Link key={m || "all"} href={href({ mailbox: m })} aria-current={m === mailbox ? "true" : undefined} className={chip(m === mailbox)}>{m || "All"}</Link>
        ))}
      </div>

      {rows.length === 0 && <p className="mt-10 text-muted">Nothing here yet.</p>}
      <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
        {rows.slice(0, PAGE_SIZE).map((e) => {
          const unread = e.direction === "in" && !e.read_at;
          return (
            <li key={e.id}>
              {/* No prefetch: opening a message marks it read. */}
              <Link href={`/admin/inbox/${e.id}`} prefetch={false} className="block py-3 hover:text-gold-soft">
                <p className={`flex justify-between gap-4 text-sm ${unread ? "font-semibold" : ""}`}>
                  <span className="truncate">{e.direction === "out" ? `To ${(JSON.parse(e.to_json) as string[]).join(", ")}` : e.from_name || e.from_address}</span>
                  <span className="shrink-0 text-muted">{e.created_at.slice(0, 16).replace("T", " ")}</span>
                </p>
                <p className={`truncate ${unread ? "text-gold-soft" : ""}`}>{unread && <span className="sr-only">Unread: </span>}{e.subject || "(no subject)"}</p>
                <p className="text-xs text-muted">
                  {[e.mailbox, e.files ? `${e.files} attachment${e.files > 1 ? "s" : ""}` : "", e.status?.replace(/_/g, " "), e.suspicious ? "unverified sender" : ""].filter(Boolean).join(" · ")}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex gap-5 text-sm text-gold">
        {page > 1 && <Link href={href({ page: page - 1 })}>Newer</Link>}
        {rows.length > PAGE_SIZE && <Link href={href({ page: page + 1 })}>Older</Link>}
      </div>

      <div className="mt-10 border-t border-white/10 pt-6">
        <p className="mb-3 text-sm text-muted">Mail is saved as it arrives. If something is missing, this fetches it from Resend, which keeps it for 30 days.</p>
        <ActionForm action={checkForMissedMail} submit="Check for missed mail" variant="quiet" />
      </div>
    </div>
  );
}
