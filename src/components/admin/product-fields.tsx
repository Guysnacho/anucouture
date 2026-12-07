import { Input, Textarea } from "@/components/fields";
import type { AdminProduct } from "@/lib/admin-catalog";
import { moneyInput } from "@/lib/money";

export function ProductFields({ product }: { product?: AdminProduct }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input label="Name" name="name" defaultValue={product?.name} required maxLength={120} />
      <Input label="Price (USD)" name="price" inputMode="decimal" required defaultValue={product && moneyInput(product.price_minor, product.currency)} />
      <Input label="Category" name="category" placeholder="bubas" defaultValue={product?.category} required maxLength={60} />
      <Input label="Collection (optional)" name="collection" defaultValue={product?.collection ?? ""} maxLength={60} />
      <div className="sm:col-span-2">
        <Input label="Web address (slug, blank = from name)" name="slug" defaultValue={product?.slug} maxLength={120} />
      </div>
      <div className="sm:col-span-2">
        <Textarea label="Description" name="description" defaultValue={product?.description} maxLength={4000} />
      </div>
      <div className="sm:col-span-2">
        <Textarea label="Size guide (optional)" name="sizeGuide" defaultValue={product?.size_guide ?? ""} maxLength={4000} />
      </div>
    </div>
  );
}
