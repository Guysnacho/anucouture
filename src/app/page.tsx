import Link from "next/link";
import { connection } from "next/server";
import { ProductGrid } from "@/components/product-grid";
import { listProducts } from "@/lib/catalog";

const values = [
  { name: "Quality", text: "Cut, sewn and finished with care, so every piece holds its shape and its colour." },
  { name: "Culture", text: "Ankara and Yoruba tradition, reimagined for the way you live and dress today." },
  { name: "Confidence", text: "Made to be worn proudly. You walk in, and the room knows who arrived." },
];

export default async function Home() {
  await connection(); // read the catalog per request
  const featured = await listProducts({ limit: 3 });

  return (
    <main>
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-6 py-24 text-center sm:py-32">
        <p className="text-xs tracking-[0.4em] text-gold uppercase">Anu Couture</p>
        <h1 className="max-w-3xl font-serif text-5xl leading-tight font-light text-gold-soft sm:text-7xl">
          Modern Ankara, for every queen.
        </h1>
        <p className="max-w-xl text-lg text-muted">
          Ready-to-wear pieces that carry our culture with confidence. Proudly African, made to be lived in.
        </p>
        <Link
          href="/shop"
          className="mt-4 bg-gold px-8 py-4 text-sm tracking-widest text-background uppercase transition-colors hover:bg-gold-soft"
        >
          Shop the collection
        </Link>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-serif text-3xl text-foreground">New in</h2>
          <Link href="/shop" className="text-sm text-gold underline underline-offset-4">
            View all
          </Link>
        </div>
        <ProductGrid products={featured} />
      </section>

      <section className="mx-auto mt-24 grid w-full max-w-6xl gap-10 px-6 sm:grid-cols-3">
        {values.map((v) => (
          <div key={v.name} className="border-t border-gold/60 pt-5">
            <h3 className="font-serif text-2xl text-gold-soft">{v.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
