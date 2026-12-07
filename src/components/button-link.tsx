import Link from "next/link";

const base =
  "inline-block px-8 py-4 text-center text-sm tracking-widest uppercase transition duration-300 motion-reduce:transform-none";

const variants = {
  primary:
    "bg-gold text-background hover:-translate-y-0.5 hover:bg-gold-soft hover:shadow-[0_12px_32px_-12px_rgba(201,162,75,0.8)]",
  outline:
    "border border-gold/60 text-gold-soft hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-background",
} as const;

interface Props {
  href: string;
  variant?: keyof typeof variants;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function ButtonLink({ href, variant = "primary", external = false, className = "", children }: Props) {
  const classes = `${base} ${variants[variant]} ${className}`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
      {children}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
