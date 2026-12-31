import { covers, guideDocs, type CoverPage } from "@/lib/atlas";

/** The next n items after index i, wrapping round, so every item in the list is linked from n others. */
export const ring = <T,>(list: T[], i: number, n: number): T[] =>
  Array.from({ length: Math.max(0, Math.min(n, list.length - 1)) }, (_, k) => list[(i + k + 1) % list.length] as T);

/** Home market and destination each guide is about, as used by the insurer pages. */
export const GUIDE_TOPIC: Record<string, { market: string; dest?: string }> = {
  "uk-car-insurance-in-france": { market: "uk", dest: "fr" },
  "uk-car-insurance-in-spain": { market: "uk", dest: "es" },
  "uk-car-insurance-in-ireland": { market: "uk", dest: "ie" },
  "uk-green-card-rules": { market: "uk" },
  "ie-car-insurance-in-uk": { market: "ie", dest: "gb" },
  "irish-car-insurance-in-france": { market: "ie", dest: "fr" },
  "us-car-insurance-in-canada": { market: "us", dest: "ca" },
  "us-car-insurance-in-mexico": { market: "us", dest: "mx" },
  "australia-car-insurance-in-new-zealand": { market: "au", dest: "nz" },
  "new-zealand-car-insurance-in-australia": { market: "nz", dest: "au" },
};
const GUIDES = Object.keys(guideDocs);

export const relatedGuides = (slug: string, n = 4): string[] => ring(GUIDES, GUIDES.indexOf(slug), n);

/** Insurer pages for a guide's home market and destination. A guide about every destination gets one page per insurer. */
export function coversForGuide(slug: string): CoverPage[] {
  const t = GUIDE_TOPIC[slug];
  if (!t) return [];
  const same = covers.filter((c) => c.market === t.market && (!t.dest || c.dest === t.dest));
  return t.dest ? same : same.filter((c, i) => same.findIndex((x) => x.insurer === c.insurer) === i);
}

/** Guides for an insurer page: those on the same trip first, then general ones for that home market. */
export const guidesForCover = (c: CoverPage): string[] =>
  GUIDES.filter((s) => { const t = GUIDE_TOPIC[s]; return t?.market === c.market && (!t.dest || t.dest === c.dest); })
    .sort((a, b) => Number(!GUIDE_TOPIC[a]?.dest) - Number(!GUIDE_TOPIC[b]?.dest));

/** Other insurers for the same trip; for small markets, the next insurer pages outside the UK list. */
export function otherInsurers(c: CoverPage, n = 5): CoverPage[] {
  const same = covers.filter((x) => x.market === c.market && x.dest === c.dest);
  const list = same.length > n ? same : covers.filter((x) => x.slug === c.slug || (x.insurer !== c.insurer && x.market !== "uk"));
  return ring(list, list.findIndex((x) => x.slug === c.slug), n);
}
