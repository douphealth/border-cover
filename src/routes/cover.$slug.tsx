import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { EvidenceDetails } from "@/components/EvidenceDetails";
import { ClaimEvidence } from "@/components/ClaimEvidence";
import { BenefitList } from "@/components/BenefitList";
import { ReportIssue } from "@/components/ReportIssue";
import { useState } from "react";
import { PageHead, seo } from "@/components/Shell";
import {
  countries,
  coverBySlug,
  covers,
  evaluateCover,
  flag,
  guideDocs,
  insurers,
  STATUS,
} from "@/lib/atlas";
import { coverAnswer, headline, inCountry, lastRead, plural } from "@/lib/answer";
import { guidesForCover, otherInsurers } from "@/lib/related";
import { tripHash } from "@/lib/scenario";
import { OfferSlot } from "@/components/OfferSlot";
import { AmazonPicks } from "@/components/AmazonPicks";
import { drivingPicks } from "@/lib/amazon-picks";

/** Search description: the answer itself, cut at the end of a sentence where possible. */
const describe = (text: string) => {
  if (text.length <= 160) return text;
  const end = text.slice(0, 160).lastIndexOf(". ");
  return end > 90 ? text.slice(0, end + 1) : `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
};

export const Route = createFileRoute("/cover/$slug")({
  loader: ({ params }) => {
    const c = coverBySlug(params.slug);
    if (!c) throw notFound();
    const ins = insurers.find((i) => i.id === c.insurer && i.market === c.market);
    if (!ins) throw notFound();
    return { c, insName: ins.name, destName: inCountry(c.dest), answer: coverAnswer(c) };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(
          `Does ${loaderData.insName} car insurance cover ${loaderData.destName}? | BorderCover Atlas`,
          describe(loaderData.answer),
        )
      : [{ title: "Page unavailable" }, { name: "robots", content: "noindex" }],
  }),
  component: CoverPage,
  notFoundComponent: () => <PageHead kicker="404" title="We don't have that pairing yet." />,
});

function CoverPage() {
  const { c, insName, destName, answer } = Route.useLoaderData();
  const [days, setDays] = useState(14);
  const results = evaluateCover(c, days);
  const ins = insurers.find((i) => i.id === c.insurer && i.market === c.market);
  if (!ins || !results.length)
    return <PageHead kicker="Unavailable" title="This pairing needs review." />;
  const srcIds = [...new Set(results.flatMap((r: any) => r.sourceIds))] as string[];
  const related = covers.filter((x) => x.insurer === c.insurer && x.slug !== c.slug);
  return (
    <>
      <PageHead
        kicker={`${c.market.toUpperCase()} policy · ${flag(c.dest)} ${countries[c.dest].name}`}
        title={`Does ${insName} cover you in ${destName}?`}
      />
      <div className="mx-auto max-w-7xl space-y-8 px-5">
        <div className="max-w-4xl rounded-lg border border-t-4 border-t-primary bg-card p-5 sm:p-6">
          <h2 className="font-sans text-sm font-semibold text-primary">Short answer</h2>
          <p className="mt-2 text-lg leading-relaxed">{answer}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              to="/"
              hash={tripHash(c.market, c.insurer, ins.tiers[0].id, [c.dest])}
              className="chip bg-brass px-5 font-semibold text-primary-foreground"
            >
              Check your own trip →
            </Link>
            <span className="text-xs text-muted-foreground">
              Insurer’s text last read on {lastRead(ins.sourceIds)}. This does not confirm your
              personal cover.
            </span>
          </div>
        </div>
        <label className="flex max-w-md items-center gap-4 rounded-full glass px-5 py-3 text-sm text-muted-foreground">
          Trip length{" "}
          <input
            type="range"
            min={1}
            max={180}
            value={days}
            onChange={(e) => setDays(+e.target.value)}
            className="min-w-0 flex-1 accent-[var(--primary)]"
          />
          <span className="w-16 font-mono text-foreground">{plural(days, "day")}</span>
        </label>
        <div className="grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3">
          {results.map((r: any) => (
            <div key={r.tier.id} className="flex flex-col rounded-2xl glass p-6 shadow-float">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl">{r.tier.name}</h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS[r.status].tone}`}
                >
                  {STATUS[r.status].label}
                </span>
              </div>
              <p className="mt-3 font-semibold">{headline(r)}</p>
              <p className="mt-2 text-sm text-muted-foreground">{r.reason}</p>
              {r.note && <p className="mt-2 text-sm text-muted-foreground">{r.note}</p>}
              <p className="mt-4 rounded-lg bg-muted px-3 py-2 font-mono text-xs">{r.limitText}</p>
              {r.extra?.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {r.extra.map((e: string) => (
                    <li key={e}>• {e}</li>
                  ))}
                </ul>
              )}
              <details className="mt-3 border-t pt-2">
                <summary className="cursor-pointer text-sm font-semibold">
                  Benefits, documents and quoted text
                </summary>
                <BenefitList benefits={r.benefits} />
                <ClaimEvidence claims={r.claims} />
                <ReportIssue ruleId={`${c.market}/${c.insurer}/${r.tier.id}/${c.dest}`} />
              </details>
            </div>
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl glass p-6">
            <h2 className="text-xl">Documents at the border</h2>
            <p className="mt-2 font-semibold">{results[0].green.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">{results[0].green.detail}</p>
          </div>
          <div className="rounded-2xl glass p-6">
            <h2 className="text-xl">Three questions for {insName}</h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
              <li>Does my policy cover me in {destName}, and at the same level as at home?</li>
              <li>How many days abroad have I used this policy year, and how many are left?</li>
              <li>
                What proof of insurance should I carry, and are breakdown and legal costs included?
              </li>
            </ol>
          </div>
        </div>
        <div className="rounded-2xl glass p-6">
          <h2 className="text-xl">Evidence</h2>
          <div className="mt-4">
            <EvidenceDetails sourceIds={srcIds} />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{results[0].disclosure}</p>
        </div>
        {related.length > 0 && (
          <div>
            <h2 className="text-xl">{insName} in other countries</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {related.map((x) => (
                <Link
                  key={x.slug}
                  to="/cover/$slug"
                  params={{ slug: x.slug }}
                  className="chip border text-sm hover:border-primary"
                >
                  {flag(x.dest)} {insName} in {inCountry(x.dest)}
                </Link>
              ))}
            </div>
          </div>
        )}
        <div>
          <h2 className="text-xl">Compare other insurers</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {otherInsurers(c).map((x) => (
              <Link
                key={x.slug}
                to="/cover/$slug"
                params={{ slug: x.slug }}
                className="chip border text-sm hover:border-primary"
              >
                {flag(x.dest)}{" "}
                {insurers.find((i) => i.id === x.insurer && i.market === x.market)?.name} in{" "}
                {inCountry(x.dest)}
              </Link>
            ))}
            {(c.market === "uk" || c.market === "ie") && (
              <Link to="/compare" className="chip border border-primary text-sm text-primary">
                All insurers in one table
              </Link>
            )}
          </div>
        </div>
        {guidesForCover(c).length > 0 && (
          <div>
            <h2 className="text-xl">Read the guide</h2>
            <ul className="mt-3">
              {guidesForCover(c).map((s) => (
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
          </div>
        )}
      </div>
      <OfferSlot id="breakdown-cover" context={destName} />
      <AmazonPicks
        title={`Driving kit for ${destName}`}
        intro="Car equipment rules differ by country. Check the official list for your route before you go."
        picks={drivingPicks(c.market, c.dest)}
      />
    </>
  );
}
