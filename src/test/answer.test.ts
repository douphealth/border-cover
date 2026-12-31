import { describe, expect, it } from "vitest";
import { covers, data, evaluateRoute, guideDocs, insurers, sources } from "@/lib/atlas";
import {
  coverAnswer,
  headline,
  insurerQuestions,
  inCountry,
  plural,
  routeHeadline,
} from "@/lib/answer";
import { coverRows } from "@/components/CoverTable";
import { defaultScenario, parseScenario, tripHash, type Scenario } from "@/lib/scenario";
import { SEO, seoPages } from "@/seo.config";
import { seoPreflight } from "@/lib/seo-edge";

const route = (s: Partial<Scenario>) => evaluateRoute({ ...defaultScenario, ...s }, data) as any;

describe("Plain-English wording", () => {
  it("names the yearly limit of AA Silver", () => {
    expect(routeHeadline(route({}))).toBe(
      "Published: the same cover as at home for up to 30 days per policy year.",
    );
  });
  it("says that a trip is too long, also when earlier days are unknown", () => {
    for (const used of [0, null])
      expect(routeHeadline(route({ days: 100, used }))).toContain(
        "longer than the published limit",
      );
  });
  it("never promises cover when the result needs a check", () => {
    for (const i of insurers)
      for (const t of i.tiers)
        for (const dest of ["fr", "ie", "me", "tr", "ca", "mx", "nz", "au"]) {
          const r = route({ market: i.market, insurer: i.id, tier: t.id, stops: [dest] });
          if (r.error) continue;
          const text = headline(r);
          expect(text, `${i.id} ${t.id} ${dest}`).not.toMatch(/undefined|null|NaN/);
          if (r.status !== "confirmed") expect(text).not.toMatch(/same cover as at home/);
          if (r.level !== "same") expect(text).not.toMatch(/same cover/);
        }
  });
  it("counts the countries that need attention", () => {
    expect(routeHeadline(route({ stops: ["fr", "tr"] }))).toBe(
      "1 of 2 countries needs your attention: Turkey.",
    );
  });
  it("uses the article where English needs it", () => {
    expect([inCountry("gb"), inCountry("us"), inCountry("fr")]).toEqual([
      "the United Kingdom",
      "the United States",
      "France",
    ]);
    expect([plural(1, "day"), plural(2, "day")]).toEqual(["1 day", "2 days"]);
  });
  it("writes every open point into the message to the insurer", () => {
    const s = {
      ...defaultScenario,
      stops: ["fr", "nl"],
      used: null,
      departure: "2027-07-01",
      returnDate: "2027-07-14",
      renewal: "2027-07-10",
    };
    const text = insurerQuestions(s, evaluateRoute(s, data) as any);
    for (const part of ["AA, Silver", "the Netherlands", "not sure", "2027-07-10", "in writing"])
      expect(text).toContain(part);
    expect(insurerQuestions(defaultScenario, route({}))).not.toContain("renews on");
  });
});

describe("Pages built from the data", () => {
  it("gives every insurer page an answer that agrees with its results", () => {
    for (const c of covers) {
      const text = coverAnswer(c);
      expect(text.length, c.slug).toBeGreaterThan(50);
      expect(text).not.toMatch(/undefined|null|NaN/);
    }
    const slug = (s: string) => coverAnswer(covers.find((c) => c.slug === s)!);
    expect(slug("aa-car-insurance-in-france")).toContain("Silver up to 30 days per policy year");
    expect(slug("lv-car-insurance-in-france")).toMatch(/^Yes, by its published terms/);
    expect(slug("direct-line-car-insurance-in-france")).toMatch(/^It depends on your plan/);
    expect(slug("usaa-car-insurance-in-mexico")).toMatch(/^No\./);
    expect(slug("hastings-direct-car-insurance-in-spain")).toContain("does not say whether");
  });
  it("lists every researched plan once in the comparison", () => {
    const rows = coverRows("uk", "fr");
    const plans = insurers
      .filter((i) => i.market === "uk" && !i.id.startsWith("other-"))
      .reduce((n, i) => n + i.tiers.length, 0);
    expect(rows).toHaveLength(plans);
    for (const r of rows) {
      expect(r.source?.url, r.id).toMatch(/^https:/);
      expect(r.read, r.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(rows.find((r) => r.id === "aa-silver")).toMatchObject({
      days: "30 a year",
      ireland: "No limit found",
    });
  });
  it("gives every guide sources that exist and a working link to the checker", () => {
    for (const [slug, g] of Object.entries(guideDocs)) {
      expect(g.sources.length, slug).toBeGreaterThan(0);
      for (const id of g.sources) expect(sources[id], `${slug} ${id}`).toBeTruthy();
      const [market = "", insurer = "", tier = "", dest = ""] = g.trip;
      expect(parseScenario("#" + tripHash(market, insurer, tier, [dest]))?.stops, slug).toEqual([
        dest,
      ]);
      expect(g.description.length, slug).toBeLessThanOrEqual(160);
    }
  });
  it("puts every page once into the sitemap, with a date", () => {
    const pages = seoPages();
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length);
    expect(pages.map((p) => p.path)).toContain("/compare");
    for (const p of pages) expect(p.lastmod, p.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("answers /favicon.ico with the site icon and leaves other paths alone", () => {
    const get = (path: string) => seoPreflight(new Request(SEO.origin + path));
    expect(get("/favicon.ico")?.status).toBe(301);
    expect(get("/favicon.ico")?.headers.get("location")).toBe("/favicon.svg");
    expect(get("/compare")).toBeNull();
  });
});
