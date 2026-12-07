/* eslint-disable @next/next/no-img-element --
   Product photos are served straight from R2 (or the /images route) at the size they
   were uploaded. They are sized by the aspect-ratio box, so there is no layout shift. */

interface Props {
  src: string | null;
  alt: string;
  /** The main photo above the fold loads eagerly; everything else is lazy. */
  priority?: boolean;
  className?: string;
}

/** A 4:5 photo box, with a brand placeholder when the product has no photo yet. */
export function ProductImage({ src, alt, priority = false, className = "" }: Props) {
  return (
    <div className={`relative aspect-[4/5] w-full overflow-hidden bg-surface ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <div role="img" aria-label={alt} className="flex h-full w-full items-center justify-center">
          <span className="font-serif text-7xl font-light text-gold/40">A</span>
        </div>
      )}
    </div>
  );
}
