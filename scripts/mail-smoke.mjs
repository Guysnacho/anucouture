// End-to-end smoke test for incoming mail, fully local: a throwaway D1 and R2 in
// .wrangler/mail-smoke, a mock of the Resend API, and signed events sent to the
// real webhook Worker. Never contacts Resend or Cloudflare. Run: yarn mail:smoke
import { createHmac } from "node:crypto";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
import { gzipSync } from "node:zlib";
import { pathInRoot, startWrangler, stopTree, wranglerCapture } from "./lib.mjs";

const KEY = Buffer.from("mail-smoke-secret-mail-smoke!!");
const SECRET = `whsec_${KEY.toString("base64")}`;
const WORKER = "http://localhost:8791";
const MOCK = "http://localhost:12112";
const STATE = ".wrangler/mail-smoke";

const report = `<?xml version="1.0"?><feedback><report_metadata><org_name>google.com</org_name><report_id>r1</report_id>
<date_range><begin>1</begin><end>${Math.floor(Date.now() / 1000)}</end></date_range></report_metadata>
<policy_published><domain>anucouture.com</domain><p>none</p></policy_published>
<record><row><source_ip>192.0.2.1</source_ip><count>3</count><policy_evaluated><disposition>none</disposition><dkim>pass</dkim><spf>fail</spf></policy_evaluated></row>
<identifiers><header_from>anucouture.com</header_from></identifiers></record></feedback>`;
const files = { a1: Buffer.from("hello file"), a2: gzipSync(report), raw: Buffer.from("Subject: raw") };

const attachment = (id, filename, type) => ({ id, filename, content_type: type, content_disposition: "attachment", size: files[id].length });
const mail = (id, extra) => ({
  object: "email", id, to: ["hello@anucouture.com"], from: "ada@example.com", cc: [], bcc: [], reply_to: [], received_for: [],
  subject: "Sizing", text: "Do you have a 10?", html: null, created_at: new Date().toISOString(), message_id: `<${id}@example.com>`,
  headers: { from: '"Ada Obi" <ada@example.com>' }, authentication: { dmarc: "pass" }, attachments: [],
  raw: { download_url: `${MOCK}/file/raw` }, ...extra,
});
const mails = {
  m1: mail("m1", { attachments: [attachment("a1", "note.txt", "text/plain")] }),
  m2: mail("m2", { subject: "Re: Sizing", headers: { "in-reply-to": "<m1@example.com>" } }),
  m3: mail("m3", { to: ["someone@other-shop.com"] }),
  m4: mail("m4", { to: ["dmarc@anucouture.com"], attachments: [attachment("a2", "report.xml.gz", "application/gzip")] }),
  m5: mail("m5", { authentication: { dmarc: "fail" }, text: "x".repeat(200_000) }),
};

const mock = createServer((req, res) => {
  const path = new URL(req.url, MOCK).pathname;
  const send = (body, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
  let m;
  if ((m = path.match(/^\/file\/(\w+)$/))) return res.end(files[m[1]]);
  if ((m = path.match(/^\/emails\/receiving\/(\w+)\/attachments$/))) {
    return send({ object: "list", has_more: false, data: mails[m[1]].attachments.map((a) => ({ ...a, download_url: `${MOCK}/file/${a.id}` })) });
  }
  if ((m = path.match(/^\/emails\/receiving\/(\w+)$/))) return mails[m[1]] ? send(mails[m[1]]) : send({ name: "not_found", message: "no" }, 404);
  send({ name: "not_found", message: `mock has no ${path}` }, 404);
});

let n = 0;
async function deliver(type, emailId, key = KEY) {
  const body = JSON.stringify({ type, created_at: new Date().toISOString(), data: { email_id: emailId } });
  const id = `msg_${++n}`;
  const time = Math.floor(Date.now() / 1000).toString();
  const signature = `v1,${createHmac("sha256", key).update(`${id}.${time}.${body}`).digest("base64")}`;
  const response = await fetch(`${WORKER}/resend`, { method: "POST", body, headers: { "svix-id": id, "svix-timestamp": time, "svix-signature": signature } });
  return { status: response.status, ...(await response.json()) };
}
const d1 = ["d1", "execute", "anucouture", "--local", "--persist-to", STATE];
async function sql(command) {
  const { code, stdout, stderr } = await wranglerCapture([...d1, "--json", "--command", command]);
  if (code !== 0) throw new Error(stderr || stdout);
  return JSON.parse(stdout.slice(stdout.indexOf("[")))[0].results;
}
let failures = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${ok ? "" : `  ${JSON.stringify(detail)}`}`);
  if (!ok) failures++;
};

rmSync(pathInRoot(STATE), { recursive: true, force: true });
const migrated = await wranglerCapture(["d1", "migrations", "apply", "anucouture", "--local", "--persist-to", STATE]);
if (migrated.code !== 0) { console.error(migrated.stderr || migrated.stdout); process.exit(1); }
await new Promise((r) => mock.listen(12112, r));
const worker = startWrangler([
  "dev", "-c", "workers/stripe-webhook/wrangler.jsonc", "--port", "8791", "--persist-to", STATE,
  "--var", "RESEND_API_KEY:re_smoke", "--var", `RESEND_WEBHOOK_SECRET:${SECRET}`, "--var", `RESEND_BASE_URL:${MOCK}`,
]);
let log = "";
worker.stdout.on("data", (d) => (log += d));
worker.stderr.on("data", (d) => (log += d));

try {
  for (let i = 0; ; i++) {
    if (await fetch(`${WORKER}/health`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error("the Worker did not start");
    await new Promise((r) => setTimeout(r, 1000));
  }
  let r = await deliver("email.received", "m1", Buffer.from("wrong"));
  check("wrong secret -> 401", r.status === 401, r);
  for (const [id, result] of [["m1", "saved"], ["m1", "known"], ["m2", "saved"], ["m3", "not-ours"], ["m4", "saved"], ["m5", "saved"]]) {
    r = await deliver("email.received", id);
    check(`${id} -> ${result}`, r.status === 200 && r.result === result, r);
  }
  const rows = await sql("SELECT * FROM emails ORDER BY resend_id");
  check("four emails kept", rows.length === 4, rows.map((e) => e.resend_id));
  const [m1, m2, , m5] = rows;
  check("sender name read", m1.from_name === "Ada Obi" && m1.mailbox === "hello@anucouture.com", m1);
  check("reply joins the conversation", m2.thread_id === m1.thread_id, [m1.thread_id, m2.thread_id]);
  check("failed DMARC flagged, long body cut", m5.suspicious === 1 && m5.truncated === 1 && m5.text_body.length === 150_000, m5.suspicious);
  const attached = await sql("SELECT * FROM email_attachments");
  check("attachments recorded", attached.length === 2, attached);
  const object = await wranglerCapture(["r2", "object", "get", `anucouture-mail/in/m1/a1`, "--local", "--persist-to", STATE, "--pipe"]);
  check("attachment bytes in the bucket", object.stdout.includes("hello file"), object.stderr);
  const dmarc = await sql("SELECT * FROM dmarc_reports");
  check("DMARC report parsed", dmarc.length === 1 && dmarc[0].org === "google.com", dmarc);
  r = await deliver("email.received", "gone");
  check("Resend error -> 500 so it retries", r.status === 500, r);
} catch (error) {
  console.error(error, log.slice(-3000));
  failures++;
} finally {
  if (failures) console.error(log.slice(-3000));
  stopTree(worker);
  mock.close();
}
console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
