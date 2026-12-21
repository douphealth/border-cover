import { describe, expect, it } from "vitest";
import { countries, covers, guideDocs, insurers } from "@/lib/atlas";
import { GUIDE_TOPIC, coversForGuide, guidesForCover, otherInsurers, relatedGuides } from "@/lib/related";

describe("related pages", () => {
  it("gives every guide a topic, and every topic a real guide", () => {
    expect(Object.keys(GUIDE_TOPIC).sort()).toEqual(Object.keys(guideDocs).sort());
  });
  it("finds insurer pages for every guide", () => {
    for (const s of Object.keys(guideDocs)) expect(coversForGuide(s).length, s).toBeGreaterThan(0);
  });
  it("links every guide and insurer page from at least four others, never itself, with names that resolve", () => {
    const inbound = new Map([...covers.map((c) => c.slug), ...Object.keys(guideDocs)].map((s) => [s, 0]));
    const add = (from: string, to: string) => { expect(to).not.toBe(from); inbound.set(to, inbound.get(to)! + 1); };
    for (const c of covers) {
      expect(insurers.some((i) => i.id === c.insurer && i.market === c.market) && countries[c.dest]).toBeTruthy();
      const out = [...new Set([...covers.filter((x) => x.insurer === c.insurer && x.slug !== c.slug), ...otherInsurers(c)].map((x) => x.slug))];
      for (const s of [...out, ...guidesForCover(c)]) add(c.slug, s);
    }
    for (const g of Object.keys(guideDocs)) for (const s of [...relatedGuides(g), ...coversForGuide(g).map((c) => c.slug)]) add(g, s);
    expect([...inbound].filter(([, n]) => n < 4)).toEqual([]);
  });
});
