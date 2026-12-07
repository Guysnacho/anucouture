import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Input, Select } from "@/components/fields";
import { requireAdmin } from "@/lib/access";
import { listReturnRequests, RETURN_STATUSES } from "@/lib/returns";
import { reviewReturn } from "../actions";

export const metadata: Metadata = { title: "Returns" };

export default async function ReturnsAdminPage({ searchParams }: PageProps<"/admin/returns">) {
  await requireAdmin();
  const query = await searchParams;
  const status = typeof query.status === "string" ? query.status : "";
  const requests = await listReturnRequests(status);

  return (
    <div>
      <h1 className="font-serif text-4xl text-gold-soft">Return requests</h1>
      <div className="mt-6 flex flex-wrap gap-2 text-xs tracking-widest uppercase">
        {["", ...RETURN_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/admin/returns?status=${s}` : "/admin/returns"}
            aria-current={s === status ? "true" : undefined}
            className={`border px-3 py-1.5 ${s === status ? "border-gold bg-gold text-background" : "border-white/20 hover:border-gold"}`}
          >
            {s || "All"}
          </Link>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">Customers are not emailed automatically yet. Refunds are issued in the Stripe dashboard.</p>
      {requests.length === 0 && <p className="mt-10 text-muted">No requests here.</p>}
      <ul className="mt-6 space-y-4">
        {requests.map((r) => (
          <li key={r.id} className="grid gap-5 border border-white/10 p-5 md:grid-cols-2">
            <div className="space-y-1 text-sm">
              <p>
                <Link href={`/admin/orders/${r.order_id}`} className="text-gold underline underline-offset-4">{r.order_number}</Link>
                <span className="ml-2 capitalize">{r.kind}</span>
                <span className="ml-2 text-muted">{r.created_at.slice(0, 10)}</span>
              </p>
              <p className="text-muted">{r.item_label ?? "Whole order"}</p>
              <p><a href={`mailto:${r.email}`} className="underline underline-offset-4">{r.email}</a></p>
              <p className="pt-2">{r.reason}</p>
              {r.details && <p className="whitespace-pre-line text-muted">{r.details}</p>}
            </div>
            <ActionForm action={reviewReturn.bind(null, r.id)} submit="Save" variant="quiet" className="space-y-3">
              <Select label="Status" name="status" defaultValue={r.status}>
                {RETURN_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
              <Input label="Private note" name="note" defaultValue={r.admin_note ?? ""} maxLength={1000} />
            </ActionForm>
          </li>
        ))}
      </ul>
    </div>
  );
}
