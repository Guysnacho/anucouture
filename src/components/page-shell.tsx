/** Narrow, titled page used by the forms and policy pages. */
export function PageShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-14">
      <h1 className="font-serif text-5xl font-light text-gold-soft">{title}</h1>
      {intro && <p className="mt-3 leading-relaxed text-muted">{intro}</p>}
      <div className="mt-10">{children}</div>
    </main>
  );
}
