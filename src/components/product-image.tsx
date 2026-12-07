/* eslint-disable @next/next/no-img-element --
   Product photos are served straight from R2 (or the /images route) at the size they
   were uploaded. They are sized by the aspect-ratio box, so there is no layout shift. */

interface Props {
  src: string | null;
  alt: string;
  /** The main photo above the fold loads eagerly; everything else is lazy. */
  priority?: boolean;
  /** A second photo that fades in over the first when a parent `group` is hovered. */
  hoverSrc?: string | null;
  className?: string;
}

/** A 4:5 photo box, with a brand placeholder when the product has no photo yet. */
export function ProductImage({ src, alt, priority = false, hoverSrc = null, className = "" }: Props) {
  return (
    <div className={`relative aspect-[4/5] w-full overflow-hidden bg-surface ${className}`}>
      {src ? (
        <>
          <img
            src={src}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none"
          />
          {hoverSrc && (
            <img
              src={hoverSrc}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </>
      ) : (
        <div role="img" aria-label={alt} className="flex h-full w-full items-center justify-center">
          <span className="font-serif text-7xl font-light text-gold/40 transition-colors duration-500 group-hover:text-gold/70">
            A
          </span>
        </div>
      )}
    </div>
  );
}
