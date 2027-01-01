import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { receiveReport } from "@/lib/inbox.server";
import { reportSchema } from "@/lib/report-schema";

const HOME = "https://site.test";
const REPORT = {
  kind: "correction",
  page: "/cover/aa-silver-france",
  ruleId: "uk/aa/silver/fr",
  version: "atlas-rules-2.3",
  message: "The policy edition reference needs checking.",
  website: "",
};
const inbox = vi.fn<typeof fetch>();
const answer = (status: number, body: object) =>
  inbox.mockResolvedValue(Response.json(body, { status }));

/** What a browser sends from our own page, unless the test changes it. */
async function post(
  body: unknown,
  headers: Record<string, string> = { "sec-fetch-site": "same-origin" },
) {
  const res = await receiveReport(
    new Request(`${HOME}/api/public/report`, {
      method: "POST",
      headers: { "cf-connecting-ip": "203.0.113.5", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    reportSchema,
  );
  return { status: res.status, ...((await res.json()) as { ok?: boolean; error?: string }) };
}

beforeEach(() => {
  vi.stubGlobal("fetch", inbox);
  vi.stubEnv("INBOX_URL", "https://inbox.test");
  vi.stubEnv("INBOX_KEY", "made-up-for-this-test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  answer(201, { ok: true });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  inbox.mockReset();
});

describe("Reports to the private inbox", () => {
  it("hands a report over with the key and the visitor's address", async () => {
    expect(await post(REPORT)).toEqual({ status: 201, ok: true });
    const [url, init] = inbox.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://inbox.test/reports");
    expect(init?.headers).toMatchObject({
      "x-page-key": "made-up-for-this-test",
      "x-visitor": "203.0.113.5",
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      kind: "correction",
      page: "/cover/aa-silver-france?rule=uk/aa/silver/fr&release=atlas-rules-2.3",
      message: REPORT.message,
    });
  });

  it("accepts only messages from our own page", async () => {
    expect((await post(REPORT, { "sec-fetch-site": "cross-site", origin: HOME })).status).toBe(403);
    expect((await post(REPORT, { origin: "https://elsewhere.test" })).status).toBe(403);
    expect((await post(REPORT, {})).status).toBe(403);
    expect(inbox).not.toHaveBeenCalled();
    expect((await post(REPORT, { origin: HOME })).status).toBe(201);
  });

  it("refuses empty, oversized and incomplete messages and robots", async () => {
    for (const change of [
      { message: "" },
      { message: "too short" },
      { message: "x".repeat(2001) },
      { website: "https://spam.test" },
      { kind: "other" },
      { page: "https://elsewhere.test" },
      { ruleId: "a b" },
    ])
      expect(
        (await post({ ...REPORT, ...change })).status,
        JSON.stringify(change).slice(0, 50),
      ).toBe(400);
    expect((await post("{")).status).toBe(400);
    expect((await post({ ...REPORT, more: "x".repeat(16_000) })).status).toBe(400);
    expect(inbox).not.toHaveBeenCalled();
    expect((await post({ ...REPORT, message: "ώ".repeat(2000) })).status).toBe(201);
  });

  it("says so when the inbox is not set up, not reachable or refuses the key", async () => {
    vi.stubEnv("INBOX_KEY", "");
    expect((await post(REPORT)).status).toBe(503);
    expect(inbox).not.toHaveBeenCalled();
    vi.stubEnv("INBOX_KEY", "made-up-for-this-test");
    for (const status of [200, 403, 500, 503]) {
      answer(status, { error: "inner detail" });
      const refused = await post(REPORT);
      expect(refused.status).toBe(503);
      expect(refused.error).toMatch(/could not be delivered/);
    }
    inbox.mockRejectedValue(new Error("offline"));
    expect((await post(REPORT)).error).toMatch(/could not be delivered/);
  });

  it("tells the visitor about the daily limit", async () => {
    answer(429, { error: "Please try again tomorrow." });
    expect(await post(REPORT)).toEqual({ status: 429, error: "Please try again tomorrow." });
  });
});
