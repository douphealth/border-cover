import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHead, seo } from "@/components/Shell";
import { EvidenceDetails } from "@/components/EvidenceDetails";
import { Button } from "@/components/ui/button";
import { sources } from "@/lib/atlas";
import { datasetStats, marketResearch } from "@/lib/evidence";
import { markets } from "@/lib/atlas";

export const Route = createFileRoute("/sources")({ head: () => ({ meta: seo("Evidence register | BorderCover Atlas", "Original documents, historical dates, exact observed quotations and separately approved editorial evidence.") }), component: SourcesPage });
function SourcesPage() {
  const all = Object.values(sources);
  const types = [...new Set(all.map((s) => s.recordType))];
  const [type, setType] = useState("all");
  return <><PageHead kicker={`${all.length} source records`} title="The evidence register." intro="Every document behind the results, with the date it was read. A date or a quotation is not approval by a person." /><div className="mx-auto max-w-5xl space-y-6 px-5"><section className="border-b pb-6"><h2 className="text-xl font-semibold">Research inventory, not verified cover</h2><p className="mt-3 text-sm text-muted-foreground">{datasetStats.namedProfiles} named profiles + {datasetStats.fallbackProfiles} generic guidance profiles; {datasetStats.plans} tiers across both. {datasetStats.countries} countries include home markets; the checker excludes your home country. {datasetStats.listedJourneys} listed insurer/country pages are editorial selections, not all possible combinations.</p><div className="mt-4 space-y-2">{markets.map((m) => { const { total, current } = marketResearch(m.id); return <p key={m.id} className="text-sm">{m.name ?? m.id.toUpperCase()}: {total ? `${total} rules with a quoted passage, ${current} approved by a person` : "source summaries only, no quoted rules yet"}</p>; })}</div></section><div className="flex flex-wrap gap-2">{["all", ...types].map((t) => <Button key={t} variant={type === t ? "default" : "outline"} onClick={() => setType(t)}>{t}</Button>)}</div><EvidenceDetails sourceIds={all.filter((s) => type === "all" || s.recordType === type).map((s) => s.id)} /><section className="border-t pt-6"><h2 className="text-xl font-semibold">Approved editorial revisions</h2><p className="mt-3 text-sm text-muted-foreground">No named human approvals published yet.</p></section></div></>;
}