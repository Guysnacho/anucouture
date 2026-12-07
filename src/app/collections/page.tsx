import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { label, listFacets } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Collections",
  description: "Explore Anu Couture collections of modern Ankara.",
};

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
                className="group flex h-48 items-end border border-white/10 bg-surface p-6 transition-colors hover:border-gold"
              >
                <span className="font-serif text-3xl text-foreground group-hover:text-gold-soft">{label(c)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
