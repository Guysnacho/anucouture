import Image from "next/image";
import Link from "next/link";
import { BagLink } from "./bag-link";

const nav = [
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex items-center gap-3" aria-label="Anu Couture home">
          <Image
            src="/logo.png"
            alt=""
            width={48}
            height={48}
            priority
            className="transition duration-500 group-hover:scale-110 group-hover:rotate-[-6deg] motion-reduce:transform-none"
          />
          <span className="hidden font-serif text-xl tracking-[0.2em] md:inline text-gold-soft uppercase transition-colors group-hover:text-gold">
            Anu Couture
          </span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-4 text-sm sm:gap-6 tracking-wide text-foreground/80">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="link-underline hover:text-gold-soft">
              {item.label}
            </Link>
          ))}
          <BagLink />
        </nav>
      </div>
    </header>
  );
}
