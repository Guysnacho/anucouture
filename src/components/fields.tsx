/** Form controls shared by the storefront and admin. */
const control =
  "mt-1 w-full border border-white/20 bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted/60 focus:border-gold";

function Wrap({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs tracking-widest text-muted uppercase">{label}</span>
      {children}
    </label>
  );
}

export function Input({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Wrap label={label}>
      <input {...props} className={control} />
    </Wrap>
  );
}

export function Textarea({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrap label={label}>
      <textarea rows={4} {...props} className={control} />
    </Wrap>
  );
}

export function Select({ label, ...props }: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Wrap label={label}>
      <select {...props} className={control} />
    </Wrap>
  );
}
