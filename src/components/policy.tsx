import { INSTAGRAM_URL } from "./site-footer";
import { PageShell } from "./page-shell";

/*
 * DRAFT WORDING. It deliberately promises no time limits or fees. The business owner
 * needs to decide those and have these pages reviewed before taking real orders.
 */
export function Policy({ title, sections, children }: { title: string; sections: [string, string][]; children?: React.ReactNode }) {
  return (
    <PageShell title={title}>
      <p className="mb-8 border border-gold/40 px-4 py-3 text-sm text-gold-soft">
        This policy is still being finalised and will be updated before checkout opens.
      </p>
      <div className="space-y-8">
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="font-serif text-2xl text-gold-soft">{heading}</h2>
            <p className="mt-2 leading-relaxed text-foreground/80">{body}</p>
          </section>
        ))}
      </div>
      {children}
      <p className="mt-10 text-sm text-muted">
        Questions? Message us on{" "}
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">
          Instagram
        </a>
        .
      </p>
    </PageShell>
  );
}
