// Stripe webhook Worker. Scaffold only: signature verification, the order
// write and the atomic stock decrement are build step 3.
export default {
  async fetch(request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") return new Response("ok");
    if (url.pathname === "/stripe" && request.method === "POST") {
      return new Response("not implemented", { status: 501 });
    }
    return new Response("not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
