/**
 * Hands a visitor's message to the owner's private inbox, a small Cloudflare Worker of its own ("site-inbox").
 * INBOX_URL is a plain setting in wrangler.toml; INBOX_KEY is a secret of the Pages project. Only this server
 * code sees the key. The inbox counts messages per visitor and day and never stores the visitor's address.
 */
type Report = { kind: string; page: string; message: string };
type Schema = {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: Report }
    | { success: false; error: { issues: ReadonlyArray<{ message: string }> } };
};
type Settings = { INBOX_URL?: string; INBOX_KEY?: string };

const MAX_BODY = 16_000;
const UNAVAILABLE =
  "Your message could not be delivered: our inbox cannot be reached at the moment. Your text is still here, so please try again later.";

const refuse = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

export async function receiveReport(request: Request, schema: Schema): Promise<Response> {
  if (!fromOurPage(request))
    return refuse(403, "Messages can only be sent from the form on this website.");
  const body = await readJson(request);
  if (!body) return refuse(400, "This message could not be read.");
  const report = schema.safeParse(body);
  if (!report.success)
    return refuse(400, report.error.issues[0]?.message ?? "This message is not complete.");

  const { INBOX_URL, INBOX_KEY } = settings(request);
  if (!INBOX_URL || !INBOX_KEY) {
    console.error("Report not delivered: INBOX_URL or INBOX_KEY is not set.");
    return refuse(503, UNAVAILABLE);
  }
  try {
    const answer = await fetch(new URL("/reports", INBOX_URL), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-page-key": INBOX_KEY,
        "x-visitor": request.headers.get("cf-connecting-ip") ?? "",
      },
      body: JSON.stringify(report.data),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    const { ok, error } = (await answer.json()) as { ok?: boolean; error?: string };
    if (answer.status === 201 && ok)
      return Response.json({ ok: true }, { status: 201, headers: { "cache-control": "no-store" } });
    // Only these two are about the visitor's own message; everything else is a fault on our side.
    if ((answer.status === 400 || answer.status === 429) && error)
      return refuse(answer.status, error);
    console.error(`Report not delivered: the inbox answered ${answer.status}.`);
  } catch (error) {
    console.error("Report not delivered:", error instanceof Error ? error.message : error);
  }
  return refuse(503, UNAVAILABLE);
}

/** Cloudflare passes the settings with the request. process.env serves local development and the tests. */
function settings(request: Request): Settings {
  const { runtime } = request as { runtime?: { cloudflare?: { env?: Settings } } };
  return runtime?.cloudflare?.env ?? (process.env as Settings);
}

function fromOurPage(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  // Older browsers send only the origin.
  const origin = request.headers.get("origin");
  return Boolean(origin) && origin === new URL(request.url).origin;
}

/** Stops reading as soon as the body is longer than any real message. */
async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}
