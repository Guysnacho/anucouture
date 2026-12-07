import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Serves product photos from the R2 bucket binding. In production the photos come
 * from the public R2 domain instead (PRODUCT_IMAGE_BASE_URL); this route is what
 * makes local development and the workers.dev URL work with the same markup.
 * Keys are unique per upload, so responses are cached for good.
 */
export async function GET(_request: Request, context: RouteContext<"/images/[...key]">) {
  const { key } = await context.params;
  const object = await getCloudflareContext().env.PRODUCT_IMAGES.get(key.join("/"));
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(object.body, { headers });
}
