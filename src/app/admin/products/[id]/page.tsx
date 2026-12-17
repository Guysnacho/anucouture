import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { PhotoUpload } from "@/components/admin/photo-upload";
import { ProductFields } from "@/components/admin/product-fields";
import { Input } from "@/components/fields";
import { ProductImage } from "@/components/product-image";
import { requireAdmin } from "@/lib/access";
import { getAdminProduct, type AdminVariant } from "@/lib/admin-catalog";
import { moneyInput } from "@/lib/money";
import { deletePhoto, deleteProduct, makeMainPhoto, saveVariant, setPublished, updateProduct } from "../../actions";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const product = await getAdminProduct((await params).id);
  if (!product) notFound();

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-serif text-4xl text-gold-soft">{product.name}</h1>
        <span className="text-xs tracking-widest text-muted uppercase">{product.published ? "Visible" : "Hidden"}</span>
        <ActionForm
          key={String(product.published)}
          action={setPublished.bind(null, product.id, !product.published)}
          submit={product.published ? "Hide from shop" : "Show in shop"}
          variant={product.published ? "quiet" : "primary"}
        />
        {product.published === 1 && (
          <Link href={`/products/${product.slug}`} className="text-sm text-gold underline underline-offset-4">View page</Link>
        )}
      </div>

      <section>
        <h2 className="mb-4 font-serif text-2xl text-gold-soft">Photos</h2>
        <ul className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {product.images.map((image, i) => (
            <li key={image.id} className="space-y-2">
              <ProductImage src={image.url} alt={image.alt} />
              {i === 0 ? (
                <p className="text-xs tracking-widest text-gold uppercase">Main photo</p>
              ) : (
                <ActionForm action={makeMainPhoto.bind(null, product.id, image.id)} submit="Make main" variant="quiet" />
              )}
              <ActionForm action={deletePhoto.bind(null, product.id, image.id)} submit="Delete" variant="danger" confirm="Delete this photo?" />
            </li>
          ))}
        </ul>
        <PhotoUpload productId={product.id} />
      </section>

      <section>
        <h2 className="mb-4 font-serif text-2xl text-gold-soft">Sizes and stock</h2>
        <ul className="space-y-3">
          {product.variants.map((v) => (
            <li key={v.id} className="border border-white/10 p-4">
              <ActionForm action={saveVariant.bind(null, product.id, v.id)} submit="Save" variant="quiet" className="space-y-3">
                <VariantFields variant={v} />
              </ActionForm>
            </li>
          ))}
        </ul>
        <div className="mt-4 border border-dashed border-gold/40 p-4">
          <ActionForm action={saveVariant.bind(null, product.id, null)} submit="Add size" className="space-y-3" resetOnSuccess>
            <VariantFields />
          </ActionForm>
        </div>
      </section>

      <section className="max-w-2xl">
        <h2 className="mb-4 font-serif text-2xl text-gold-soft">Details</h2>
        <ActionForm action={updateProduct.bind(null, product.id)} submit="Save details" className="space-y-4">
          <ProductFields product={product} />
        </ActionForm>
      </section>

      <section className="max-w-2xl border-t border-white/10 pt-8">
        <h2 className="mb-2 font-serif text-2xl text-gold-soft">Delete product</h2>
        <p className="mb-4 text-sm text-muted">
          Removes it with its sizes and photos, and cannot be undone. Past orders are kept. To take it off sale for now, hide it instead.
        </p>
        <ActionForm
          action={deleteProduct.bind(null, product.id)}
          submit="Delete product"
          variant="danger"
          confirm={`Delete "${product.name}" permanently?`}
        />
      </section>
    </div>
  );
}

function VariantFields({ variant }: { variant?: AdminVariant }) {
  return (
    // Remounts when stock changes elsewhere, so the box shows the current number.
    <div key={variant?.stock} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-6">
      <Input label="Size" name="size" defaultValue={variant?.size} required />
      <Input label="Colour" name="color" defaultValue={variant?.color} />
      <Input label="Stock" name="stock" type="number" min={0} step={1} defaultValue={variant?.stock ?? 0} required />
      <Input label="Own price" name="priceOverride" inputMode="decimal" placeholder="Same" defaultValue={variant?.price_override_minor != null ? moneyInput(variant.price_override_minor, "USD") : ""} />
      <Input label="SKU" name="sku" placeholder="Auto" defaultValue={variant?.sku} />
      {variant && (
        <>
          <input type="hidden" name="previousStock" value={variant.stock} />
          <label className="flex items-center gap-2 py-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={variant.active === 1} className="accent-[var(--gold)]" />
            On sale
          </label>
        </>
      )}
    </div>
  );
}
