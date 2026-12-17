import Link from "next/link";
import { connection } from "next/server";
import { label, listFacets } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Collections",
  description: "Explore Anu Couture collections: modern Ankara pieces designed to be worn together, or on their own.",
  path: "/collections",
});

export default async function CollectionsPage() {
  await connection();
  const { collections } = await listFacets();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14">
      <h1 className="font-serif text-5xl font-light text-gold-soft">Collections</h1>
      <p className="mt-3 max-w-xl text-muted">Pieces designed to be worn together, or on their own.</p>
      {collections.length === 0 ? (
        <p className="mt-12 text-muted">
          Our first collection is on its way. In the meantime, <Link href="/shop" className="text-gold underline underline-offset-4">browse everything</Link>.
        </p>
      ) : (
        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {collections.map((c) => (
            <li key={c}>
              <Link
                href={`/collections/${encodeURIComponent(c)}`}
                className="ankara group relative flex h-48 items-end justify-between overflow-hidden border border-white/10 bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_16px_40px_-20px_rgba(201,162,75,0.6)] motion-reduce:transform-none"
              >
                <span className="font-serif text-3xl text-foreground transition-colors group-hover:text-gold-soft">{label(c)}</span>
                <span aria-hidden="true" className="text-2xl text-gold transition-transform duration-300 group-hover:translate-x-2 motion-reduce:transform-none">&rarr;</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
