import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/access";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Anu Couture Admin" },
  robots: { index: false, follow: false },
};

const nav = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/returns", label: "Returns" },
  { href: "/admin/inbox", label: "Inbox" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { email } = await requireAdmin();
  return (
    <>
      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4 text-sm">
          <p className="font-serif text-xl tracking-[0.2em] text-gold-soft uppercase">Admin</p>
          <nav aria-label="Admin" className="flex flex-wrap gap-5">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="link-underline hover:text-gold-soft">
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="ml-auto text-xs text-muted">{email}</p>
          <Link href="/" className="text-xs text-gold underline underline-offset-4">View shop</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-10">{children}</main>
    </>
  );
}
