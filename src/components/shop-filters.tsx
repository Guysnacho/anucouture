import Link from "next/link";
import { label } from "@/lib/catalog";

interface Props {
  basePath: string;
  categories: string[];
  sizes: string[];
  active: { category?: string; size?: string };
}

function href(basePath: string, params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

function Pill({ to, on, children }: { to: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={to}
      aria-current={on ? "true" : undefined}
      className={`border px-4 py-1.5 text-xs tracking-widest uppercase transition-colors ${
        on ? "border-gold bg-gold text-background" : "border-white/20 text-foreground/80 hover:border-gold hover:text-gold-soft"
      }`}
    >
      {children}
    </Link>
  );
}

/** Plain links, so filtering works without JavaScript and every filter has its own URL. */
export function ShopFilters({ basePath, categories, sizes, active }: Props) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs tracking-widest text-muted uppercase">Category</p>
        <div className="flex flex-wrap gap-2">
          <Pill to={href(basePath, { size: active.size })} on={!active.category}>All</Pill>
          {categories.map((c) => (
            <Pill key={c} to={href(basePath, { category: c, size: active.size })} on={active.category === c}>
              {label(c)}
            </Pill>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs tracking-widest text-muted uppercase">Size (in stock)</p>
        <div className="flex flex-wrap gap-2">
          <Pill to={href(basePath, { category: active.category })} on={!active.size}>Any</Pill>
          {sizes.map((s) => (
            <Pill key={s} to={href(basePath, { category: active.category, size: s })} on={active.size === s}>
              {s}
            </Pill>
          ))}
        </div>
      </div>
    </div>
  );
}
