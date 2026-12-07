import Link from "next/link";

export const INSTAGRAM_URL = "https://www.instagram.com/anucouture/";

const linkClass = "link-underline text-foreground/80 hover:text-gold-soft";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-12 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <p className="font-serif text-2xl tracking-[0.2em] text-gold-soft uppercase">Anu Couture</p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Ready-to-wear modern Ankara for every queen. Quality, Culture, Confidence.
          </p>
        </div>
        <div className="flex gap-12 text-sm">
          <ul className="space-y-2">
            <li><Link href="/shop" className={linkClass}>Shop</Link></li>
            <li><Link href="/collections" className={linkClass}>Collections</Link></li>
            <li><Link href="/about" className={linkClass}>About</Link></li>
          </ul>
          <ul className="space-y-2">
            <li><Link href="/order-status" className={linkClass}>Order status</Link></li>
            <li><Link href="/returns" className={linkClass}>Returns</Link></li>
            <li><Link href="/privacy" className={linkClass}>Privacy</Link></li>
            <li><Link href="/terms" className={linkClass}>Terms</Link></li>
          </ul>
          <ul className="space-y-2">
            <li>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 px-6 py-5 text-center text-xs text-muted">
        &copy; {new Date().getFullYear()} Anu Couture. Made with pride, worn with confidence.
      </p>
    </footer>
  );
}
