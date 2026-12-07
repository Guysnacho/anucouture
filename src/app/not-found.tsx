import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-32 text-center">
      <p className="text-xs tracking-[0.4em] text-gold uppercase">404</p>
      <h1 className="font-serif text-5xl font-light text-gold-soft">We could not find that page</h1>
      <p className="text-muted">It may have moved, or sold out and left us. Let us help you find something you will love.</p>
      <Link href="/shop" className="mt-4 bg-gold px-8 py-3 text-sm tracking-widest text-background uppercase">
        Back to the shop
      </Link>
    </main>
  );
}
