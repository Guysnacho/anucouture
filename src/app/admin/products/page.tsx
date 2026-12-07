import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { ProductImage } from "@/components/product-image";
import { requireAdmin } from "@/lib/access";
import { listAllProducts } from "@/lib/admin-catalog";
import { formatMoney } from "@/lib/money";
import { setPublished } from "../actions";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
  await requireAdmin();
  const products = await listAllProducts();
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl text-gold-soft">Products</h1>
        <Link href="/admin/products/new" className="bg-gold px-5 py-2.5 text-xs tracking-widest text-background uppercase hover:bg-gold-soft">
          Add product
        </Link>
      </div>
      {products.length === 0 && <p className="mt-10 text-muted">No products yet. Add the first one.</p>}
      <ul className="mt-6 divide-y divide-white/10">
        {products.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-4 py-4">
            <div className="w-14"><ProductImage src={p.image} alt={p.name} /></div>
            <div className="flex-1">
              <Link href={`/admin/products/${p.id}`} className="font-serif text-xl hover:text-gold-soft">{p.name}</Link>
              <p className="text-xs text-muted">
                {formatMoney(p.price_minor, p.currency)} · {p.stock} in stock · {p.published ? "Visible" : "Hidden"}
              </p>
            </div>
            <ActionForm
              key={String(p.published)}
              action={setPublished.bind(null, p.id, !p.published)}
              submit={p.published ? "Hide" : "Show"}
              variant="quiet"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
