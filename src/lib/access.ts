import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

/**
 * Admin protection, second layer. Cloudflare Access guards /admin at the edge; this
 * verifies the token Access adds, so a request that skips Access (another hostname, or
 * a Server Action posted to a public URL) still gets nothing.
 *
 * EVERY admin page and EVERY admin Server Action must call requireAdmin(). A layout
 * check alone does not protect either of them.
 */

type Jwk = JsonWebKey & { kid: string };
let cachedKeys: { team: string; at: number; keys: Jwk[] } | null = null;

async function signingKeys(team: string, kid: string): Promise<Jwk[]> {
  const fresh = cachedKeys && cachedKeys.team === team && Date.now() - cachedKeys.at < 3_600_000;
  if (fresh && cachedKeys!.keys.some((k) => k.kid === kid)) return cachedKeys!.keys;
  const response = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!response.ok) throw new Error(`Access certs: HTTP ${response.status}`);
  const { keys } = (await response.json()) as { keys: Jwk[] };
  cachedKeys = { team, at: Date.now(), keys };
  return keys;
}

const bytes = (part: string) => {
  const binary = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};
const json = (part: string) => JSON.parse(new TextDecoder().decode(bytes(part)));

async function verify(token: string, team: string, audience: string): Promise<string> {
  const [head, body, signature] = token.split(".");
  if (!signature) throw new Error("malformed token");
  const { alg, kid } = json(head) as { alg: string; kid: string };
  if (alg !== "RS256") throw new Error(`unexpected algorithm ${alg}`);

  const jwk = (await signingKeys(team, kid)).find((k) => k.kid === kid);
  if (!jwk) throw new Error("unknown signing key");
  const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
  const valid = await crypto.subtle.verify(algorithm, key, bytes(signature), new TextEncoder().encode(`${head}.${body}`));
  if (!valid) throw new Error("bad signature");

  const claims = json(body) as { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
  const now = Date.now() / 1000;
  if (!claims.exp || claims.exp < now) throw new Error("expired");
  if (claims.nbf && claims.nbf > now + 60) throw new Error("not yet valid");
  if (claims.iss !== `https://${team}`) throw new Error("wrong issuer");
  if (![claims.aud].flat().includes(audience)) throw new Error("wrong audience");
  if (!claims.email) throw new Error("no email in token");
  return claims.email;
}

/** The signed-in admin, or a 404. Fails closed when Access is not configured. */
export async function requireAdmin(): Promise<{ email: string }> {
  const requestHeaders = await headers();
  // `next dev` only: NODE_ENV is fixed at build time, so a deployed Worker never takes this path.
  if (process.env.NODE_ENV === "development") return { email: "dev@localhost" };

  const env = getCloudflareContext().env;
  const team = String(env.CF_ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const audience = String(env.CF_ACCESS_AUD);
  const token = requestHeaders.get("cf-access-jwt-assertion");

  let email: string | null = null;
  if (!team || !audience) console.error("[admin] CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD are not set: admin is closed");
  else if (token) {
    try {
      email = await verify(token, team, audience);
    } catch (error) {
      console.error("[admin] Access token rejected:", error instanceof Error ? error.message : error);
    }
  }
  if (!email) notFound();
  return { email };
}
