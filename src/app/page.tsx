import Image from "next/image";

// Placeholder home page. The real storefront is built in step 4.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
      <Image
        src="/logo.jpg"
        alt="Anu Couture"
        width={180}
        height={180}
        priority
        className="rounded-full"
      />
      <h1 className="font-serif text-4xl font-light tracking-wide text-gold-soft sm:text-5xl">
        Modern Ankara, for every queen.
      </h1>
      <p className="max-w-md text-muted">
        Quality. Culture. Confidence. Our collection is opening soon.
      </p>
    </main>
  );
}
