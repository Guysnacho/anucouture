import { INSTAGRAM_URL } from "./site-footer";
import { PageShell } from "./page-shell";

export const CONTACT_EMAIL = "hello@anucouture.com";
const UPDATED = "December 17, 2026";

export function Policy({ title, sections, children }: { title: string; sections: [string, string][]; children?: React.ReactNode }) {
  return (
    <PageShell title={title}>
      <p className="mb-8 text-sm text-muted">Last updated {UPDATED}</p>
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
        Questions? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline underline-offset-4">
          {CONTACT_EMAIL}
        </a>{" "}
        or message us on{" "}
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">
          Instagram
        </a>
        .
      </p>
    </PageShell>
  );
}
