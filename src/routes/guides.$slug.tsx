import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DocBody, PageHead, seo } from "@/components/Shell";
import { guideDocs } from "@/lib/atlas";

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
    return (<><PageHead kicker="Guide" title={g.title} /><DocBody blocks={g.blocks} />
      <div className="mx-auto mt-10 max-w-3xl px-5"><Link to="/" className="inline-flex rounded-full bg-brass px-6 py-3 font-semibold text-primary-foreground">Check your own trip →</Link></div></>);
  },
  notFoundComponent: () => <PageHead kicker="404" title="Guide not found." />,
});
