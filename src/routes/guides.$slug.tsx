import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DocBody, PageHead, seo } from "@/components/Shell";
import { countries, flag, guideDocs, insurers } from "@/lib/atlas";
import { coversForGuide, relatedGuides } from "@/lib/related";

// Search-facing titles phrased the way people ask (from Search Console queries); the on-page heading stays as written.
const SEARCH_TITLES: Record<string, string> = {
  "us-car-insurance-in-canada": "Does US car insurance work in Canada? GEICO, Progressive, USAA",
  "us-car-insurance-in-mexico": "Does US car insurance work in Mexico? What you need instead",
  "uk-car-insurance-in-france": "Does UK car insurance cover you in France?",
  "uk-car-insurance-in-ireland": "Does UK car insurance cover you in Ireland?",
  "ie-car-insurance-in-uk": "Does Irish car insurance cover you in the UK?",
  "irish-car-insurance-in-france": "Does Irish car insurance cover you in France?",
  "australia-car-insurance-in-new-zealand": "Does Australian car insurance cover you in New Zealand?",
  "new-zealand-car-insurance-in-australia": "Does NZ car insurance cover you in Australia?",
  "uk-green-card-rules": "Green Card for UK drivers: which countries need one?",
};

export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => { const g = guideDocs[params.slug]; if (!g) throw notFound(); return { g }; },
  head: ({ loaderData, params }) => ({ meta: loaderData ? seo(`${SEARCH_TITLES[params.slug] ?? loaderData.g.title.replace(/\.$/, "")} | BorderCover Atlas`, loaderData.g.description || loaderData.g.blocks[0]?.x || "") : [{ title: "Guide unavailable" }, { name: "robots", content: "noindex" }] }),
  component: () => {
    const { g } = Route.useLoaderData();
    const { slug } = Route.useParams();
    const covers = coversForGuide(slug);
    return (<><PageHead kicker="Guide" title={g.title} /><DocBody blocks={g.blocks} />
      <div className="mx-auto mt-10 max-w-3xl px-5"><Link to="/" className="inline-flex rounded-full bg-brass px-6 py-3 font-semibold text-primary-foreground">Check your own trip →</Link>
        {covers.length > 0 && <section className="mt-12"><h2 className="text-2xl">Check your insurer</h2><div className="mt-4 flex flex-wrap gap-2">{covers.map((c) => <Link key={c.slug} to="/cover/$slug" params={{ slug: c.slug }} className="rounded-full border px-4 py-2 text-sm hover:border-primary">{flag(c.dest)} {insurers.find((i) => i.id === c.insurer && i.market === c.market)?.name} in {countries[c.dest].name}</Link>)}</div></section>}
        <section className="mt-12"><h2 className="text-2xl">More guides</h2><ul className="mt-4 space-y-2">{relatedGuides(slug).map((s) => <li key={s}><Link to="/guides/$slug" params={{ slug: s }} className="text-primary underline-offset-4 hover:underline">{guideDocs[s]!.title}</Link></li>)}</ul></section></div></>);
  },
  notFoundComponent: () => <PageHead kicker="404" title="Guide not found." />,
});
