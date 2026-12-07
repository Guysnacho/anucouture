import Image from "next/image";
import Link from "next/link";

const nav = [
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-white/10">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-6 py-4">
        <Link href="/" className="flex items-center gap-3" aria-label="Anu Couture home">
          <Image src="/logo.jpg" alt="" width={44} height={44} className="rounded-full" priority />
          <span className="font-serif text-xl tracking-[0.2em] text-gold-soft uppercase">Anu Couture</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6 text-sm tracking-wide text-foreground/80">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="transition-colors hover:text-gold-soft">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
