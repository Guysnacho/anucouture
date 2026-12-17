import type { Metadata } from "next";

/**
 * The one public address of the shop. Canonical links always point here, also from
 * previews, so it is a constant and not the per-environment SITE_URL.
 */
export const ORIGIN = "https://anucouture.com";
export const SITE_NAME = "Anu Couture";
export const DESCRIPTION =
  "Ready-to-wear modern Ankara, bubas, bonnets and adire by Anu Couture. Shipping to the US, Nigeria and the UK.";

export const absolute = (path: string) => new URL(path, ORIGIN).toString();

const SHARE_IMAGE = { url: "/brand/share.jpg", width: 1200, height: 630, alt: "Anu Couture" };

/**
 * Title, description, canonical link and social cards for one page. Next replaces
 * openGraph and twitter as whole objects instead of merging them, so every page
 * that wants them complete goes through here.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title?: string;
  description: string;
  path: string;
  image?: string | null;
}): Metadata {
  const shareTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Modern Ankara, ready to wear`;
  const images = [image ? { url: image, alt: title ?? SITE_NAME } : SHARE_IMAGE];
  return {
    title: title ?? { absolute: shareTitle },
    description,
    alternates: { canonical: path },
    openGraph: { title: shareTitle, description, url: path, siteName: SITE_NAME, locale: "en_US", type: "website", images },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}

/** Cuts at a word, for descriptions taken from product text. */
export function summarize(text: string, max = 155): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}
