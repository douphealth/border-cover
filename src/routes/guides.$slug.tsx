import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { SourceLinks } from "@/components/CoverTable";
import { DocBody, PageHead, seo } from "@/components/Shell";
import { countries, flag, guideDocs, insurers } from "@/lib/atlas";
import { lastRead } from "@/lib/answer";
import { coversForGuide, relatedGuides } from "@/lib/related";
import { tripHash } from "@/lib/scenario";

// Search-facing titles phrased the way people ask (from Search Console queries); the on-page heading stays as written.
const SEARCH_TITLES: Record<string, string> = {
  "us-car-insurance-in-canada": "Does US car insurance work in Canada? GEICO, Progressive, USAA",
  "us-car-insurance-in-mexico": "Does US car insurance work in Mexico? What you need instead",
  "uk-car-insurance-in-france": "Does UK car insurance cover you in France?",
  "uk-car-insurance-in-spain": "Does UK car insurance cover you in Spain? Days by insurer",
  "uk-car-insurance-in-ireland": "Does UK car insurance cover you in Ireland?",
  "ie-car-insurance-in-uk": "Does Irish car insurance cover you in the UK?",
  "irish-car-insurance-in-france": "Does Irish car insurance cover you in France?",
  "australia-car-insurance-in-new-zealand":
    "Does Australian car insurance cover you in New Zealand?",
  "new-zealand-car-insurance-in-australia": "Does NZ car insurance cover you in Australia?",
  "uk-green-card-rules": "Green Card for UK drivers: which countries need one?",
};

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => {
    const g = guideDocs[params.slug];
    if (!g) throw notFound();
    return { g };
  },
  head: ({ loaderData, params }) => ({
    meta: loaderData
      ? seo(
          `${SEARCH_TITLES[params.slug] ?? loaderData.g.title.replace(/\.$/, "")} | BorderCover Atlas`,
          loaderData.g.description,
        )
      : [{ title: "Guide unavailable" }, { name: "robots", content: "noindex" }],
  }),
  component: GuidePage,
  notFoundComponent: () => <PageHead kicker="404" title="Guide not found." />,
});

function GuidePage() {
  const { g } = Route.useLoaderData();
  const { slug } = Route.useParams();
  const covers = coversForGuide(slug);
  const [market = "uk", insurer = "aa", tier = "silver", dest = "fr"] = g.trip;
  return (
    <>
      <PageHead kicker="Guide" title={g.title} />
      <div className="mx-auto mb-10 max-w-3xl px-5">
        <div className="rounded-lg border border-t-4 border-t-primary bg-card p-5 sm:p-6">
          <h2 className="font-sans text-sm font-semibold text-primary">Short answer</h2>
          <p className="mt-2 text-lg leading-relaxed">{g.answer}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to="/"
              hash={tripHash(market, insurer, tier, [dest])}
              className="chip bg-brass px-5 font-semibold text-primary-foreground"
            >
              Check your own trip →
            </Link>
            <span className="text-xs text-muted-foreground">
              Sources read up to {lastRead(g.sources)}. Your own policy has the final word.
            </span>
          </div>
        </div>
      </div>
      <DocBody blocks={g.blocks} />
      <div className="mx-auto mt-12 max-w-3xl space-y-12 px-5">
        <section>
          <h2 className="mb-4 text-2xl">Original sources</h2>
          <SourceLinks ids={g.sources} />
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            This page explains published terms. It is not insurance advice and does not confirm your
            cover. That depends on your policy, car, drivers, dates and extras.
          </p>
        </section>
        {covers.length > 0 && (
          <section>
            <h2 className="text-2xl">Check your insurer</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {covers.map((c) => (
                <Link
                  key={c.slug}
                  to="/cover/$slug"
                  params={{ slug: c.slug }}
                  className="chip border text-sm hover:border-primary"
                >
                  {flag(c.dest)}{" "}
                  {insurers.find((i) => i.id === c.insurer && i.market === c.market)?.name} in{" "}
                  {countries[c.dest].name}
                </Link>
              ))}
            </div>
          </section>
        )}
        <section>
          <h2 className="text-2xl">More guides</h2>
          <ul className="mt-4">
            {relatedGuides(slug).map((s) => (
              <li key={s}>
                <Link
                  to="/guides/$slug"
                  params={{ slug: s }}
                  className="touch-row inline-flex items-center py-1 text-primary underline-offset-4 hover:underline"
                >
                  {guideDocs[s]!.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
