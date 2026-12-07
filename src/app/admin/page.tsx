import Link from "next/link";
import { requireAdmin } from "@/lib/access";
import { dashboard } from "@/lib/admin-catalog";

export default async function AdminHome() {
  await requireAdmin();
  const { counts, lowStock, attention } = await dashboard();
  const tiles = [
    { label: "Orders to pack", value: counts.to_pack, href: "/admin/orders?status=paid" },
    { label: "Orders to ship", value: counts.to_ship, href: "/admin/orders?status=packed" },
    { label: "New return requests", value: counts.returns, href: "/admin/returns?status=requested" },
    { label: "Products live", value: counts.published, href: "/admin/products" },
  ];
  return (
    <div className="space-y-10">
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link href={t.href} className="block h-full border border-white/10 p-5 hover:border-gold">
              <span className="font-serif text-5xl text-gold-soft">{t.value}</span>
              <span className="mt-2 block text-xs tracking-widest text-muted uppercase">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      {attention.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl text-red-300">Needs attention</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {attention.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="text-gold underline underline-offset-4">{o.order_number}</Link>
                <span className="text-muted"> {o.attention_note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="font-serif text-2xl text-gold-soft">Low stock</h2>
        {lowStock.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Nothing is running low.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/10 text-sm">
            {lowStock.map((v) => (
              <li key={`${v.id}-${v.size}-${v.color}`} className="flex justify-between py-2">
                <Link href={`/admin/products/${v.id}`} className="hover:text-gold-soft">
                  {v.name} <span className="text-muted">{[v.size, v.color].filter(Boolean).join(" · ")}</span>
                </Link>
                <span className={v.stock === 0 ? "text-red-300" : ""}>{v.stock} left</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
