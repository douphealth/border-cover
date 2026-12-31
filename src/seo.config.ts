import { covers, data, guideDocs, insurers } from "@/lib/atlas";
import { inCountry, lastRead } from "@/lib/answer";
// Site-wide SEO settings used by src/lib/seo-edge.ts, /sitemap.xml and /llms.txt.
export type SeoPage = { path: string; title: string; section?: string; desc?: string; lastmod?: string };

export const SEO = {
  origin: "https://bordercover.shop",
  pagesDevHost: "border-cover.pages.dev",
  name: "BorderCover Atlas",
  description: "Research on published overseas motor insurance cover, trip allowances and transit-country conditions, with original evidence. Personal policy confirmation remains essential.",
  lang: "en",
  logo: "/favicon.svg" as string | undefined,
  sameAs: [] as string[],
  sectionNames: {} as Record<string, string>,
  keepTrailingSlash: false,
  // Google AdSense publisher ID ("ca-pub-…"). Empty = no ad code and no /ads.txt.
  adsenseClient: "",
};

export const LLMS_NOTES: string[] = [
  "Research preview: confirm cover with your insurer before travel."
];

// Day on which the page texts were last rewritten. Raise it when you change texts, not on every deploy.
const TEXTS_CHANGED = "2026-12-31";
/** Later of the text change and the day the page's own sources were last read. */
const changed = (sourceIds: string[]) => [TEXTS_CHANGED, lastRead(sourceIds)].sort().at(-1) ?? TEXTS_CHANGED;

export function seoPages(): SeoPage[] {
  const site = [TEXTS_CHANGED, String(data.checkedOn)].sort().at(-1) ?? TEXTS_CHANGED;
  return [
    { path: "/", title: "Is your car insured abroad? Check by insurer, plan and country", section: "Start here", lastmod: site },
    { path: "/compare", title: "Days of European cover by UK and Irish insurer, compared", section: "Start here", desc: "One table of every researched insurer and plan: days per year or per trip, full cover or legal minimum, days in Ireland, source and reading date.", lastmod: site },
    { path: "/atlas", title: "Coverage Atlas — interactive map", section: "Start here", lastmod: site },
    { path: "/cover", title: "Insurer × country cover pages", section: "Start here", lastmod: site },
    { path: "/guides", title: "Driving abroad guides", section: "Guides", lastmod: site },
    { path: "/methodology", title: "Methodology", section: "About the research", lastmod: site },
    { path: "/sources", title: "Sources", section: "About the research", lastmod: site },
    { path: "/change-log", title: "Change log", section: "About the research", lastmod: site },
    ...Object.entries(guideDocs).map(([slug, g]) => ({ path: `/guides/${slug}`, title: g.title.replace(/\.$/, ""), section: "Guides", desc: g.answer, lastmod: changed(g.sources) })),
    ...covers.map((c) => {
      const ins = insurers.find((i) => i.id === c.insurer && i.market === c.market);
      return { path: `/cover/${c.slug}`, title: `Does ${ins?.name ?? c.insurer} car insurance cover ${inCountry(c.dest)}?`, section: "Insurer cover pages", lastmod: changed(ins?.sourceIds ?? []) };
    }),
  ];
}
