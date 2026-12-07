import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { ProductFields } from "@/components/admin/product-fields";
import { requireAdmin } from "@/lib/access";
import { createProduct } from "../../actions";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-4xl text-gold-soft">New product</h1>
      <p className="mt-2 text-sm text-muted">It stays hidden until you show it. Add sizes and photos on the next screen.</p>
      <ActionForm action={createProduct} submit="Create product" className="mt-6 space-y-4">
        <ProductFields />
      </ActionForm>
    </div>
  );
}
