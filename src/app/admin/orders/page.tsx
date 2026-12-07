import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/access";
import { formatMoney } from "@/lib/money";
import { listOrders, ORDER_STATUSES } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const query = await searchParams;
  const status = typeof query.status === "string" ? query.status : "";
  const search = typeof query.q === "string" ? query.q.trim() : "";
  const orders = await listOrders(status, search);

  return (
    <div>
      <h1 className="font-serif text-4xl text-gold-soft">Orders</h1>
      <div className="mt-6 flex flex-wrap gap-2 text-xs tracking-widest uppercase">
        {["", ...ORDER_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/admin/orders?status=${s}` : "/admin/orders"}
            aria-current={s === status ? "true" : undefined}
            className={`border px-3 py-1.5 ${s === status ? "border-gold bg-gold text-background" : "border-white/20 hover:border-gold"}`}
          >
            {s || "All"}
          </Link>
        ))}
      </div>
      <form className="mt-4 flex gap-2" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={search} placeholder="Order number, name or email" aria-label="Search orders" className="w-full max-w-sm border border-white/20 bg-surface px-3 py-2 text-sm" />
        <button className="border border-white/20 px-4 text-xs tracking-widest uppercase hover:border-gold">Search</button>
      </form>

      {orders.length === 0 ? (
        <p className="mt-10 text-muted">No orders here.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-xs tracking-widest text-muted uppercase">
              <tr>
                {["Order", "Date", "Customer", "Items", "Total", "Status"].map((h) => (
                  <th key={h} className="border-b border-white/10 py-2 pr-4 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-white/5">
                  <td className="py-3 pr-4">
                    <Link href={`/admin/orders/${o.id}`} className="text-gold underline underline-offset-4">{o.order_number}</Link>
                    {o.livemode === 0 && <span className="ml-2 text-xs text-muted">test</span>}
                    {o.attention_note && <span className="ml-2 text-xs text-red-300">check</span>}
                  </td>
                  <td className="py-3 pr-4">{o.paid_at.slice(0, 10)}</td>
                  <td className="py-3 pr-4">{o.customer_name || o.email}</td>
                  <td className="py-3 pr-4">{o.item_count}</td>
                  <td className="py-3 pr-4">{formatMoney(o.total_minor, o.currency)}</td>
                  <td className="py-3 pr-4 capitalize">{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
