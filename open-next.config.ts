import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default config. Incremental cache (R2/KV) can be added later if we adopt
// ISR / `use cache` persistence; see the OpenNext Cloudflare caching docs.
export default defineCloudflareConfig();
