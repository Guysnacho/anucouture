import { requireAdmin } from "@/lib/access";
import { getAttachment, mailEnv } from "@/lib/mail/store";

/** Attachments are private, and untrusted: always a download, never rendered. */
export async function GET(_: Request, { params }: RouteContext<"/admin/inbox/attachments/[id]">) {
  await requireAdmin();
  const file = await getAttachment((await params).id);
  const object = file && (await mailEnv().MAIL.get(file.r2_key));
  if (!file || !object) return new Response("Not found", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
