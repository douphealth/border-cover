import { createFileRoute } from "@tanstack/react-router";
import { PageHead, seo } from "@/components/Shell";
import { data } from "@/lib/atlas";

type Entry = { date: string; type: string; description: string };
const SAFEGUARDS: Entry = {
  date: "2026-11-17",
  type: "research-preview safeguards",
  description:
    "Release 2.2 separates generic guidance from insurer research, suppresses unresolved allowance calculations, links recorded AA claims and requires independent evidence approval. No new human policy approvals are claimed.",
};
const ENTRIES = [SAFEGUARDS, ...(data.changeLog as Entry[])].sort((a, b) =>
  b.date.localeCompare(a.date),
);

export const Route = createFileRoute("/change-log")({
  head: () => ({
    meta: seo(
      "Change log | BorderCover Atlas",
      "Dated record of every research dataset update to BorderCover Atlas.",
    ),
  }),
  component: () => (
    <>
      <PageHead
        kicker="Change log"
        title="What changed, and when."
        intro="Public research updates. Automated reading of a source is not approval by a person."
      />
      <div className="mx-auto max-w-3xl px-5">
        <ol className="space-y-6 border-l pl-8">
          {ENTRIES.map((c) => (
            <li key={c.date + c.type} className="relative">
              <span className="absolute -left-[2.4rem] top-1 h-3 w-3 rounded-full bg-brass" />
              <div className="font-mono text-xs text-primary">
                {c.date} · {c.type}
              </div>
              <p className="mt-1 text-muted-foreground">{c.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </>
  ),
});
