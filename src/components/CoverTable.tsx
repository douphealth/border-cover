import { Link } from "@tanstack/react-router";
import { covers, evaluate, data, insurersFor, sources, STATUS } from "@/lib/atlas";
import { lastRead } from "@/lib/answer";

export type CoverRow = {
  id: string;
  insurer: string;
  plan: string;
  status: string;
  published: string;
  days: string;
  ireland: string;
  source: { url: string; title: string } | undefined;
  read: string;
  slug: string | undefined;
};

const days = (r: any): string => {
  const parts = [
    ...(r.annual === null ? [] : [`${r.annual} a year`]),
    ...(r.perTrip === null ? [] : [`${r.perTrip} a trip`]),
    ...(r.unspecified === null ? [] : [`${r.unspecified}, counting not stated`]),
  ];
  if (parts.length) return parts.join(", ");
  if (r.level === "same" && r.status === "confirmed") return "No limit found";
  if (r.status === "not-covered") return "None";
  return r.level === "same" ? "As your extension says" : "Not stated";
};

const published = (r: any): string => {
  if (r.status === "not-covered") return "Not covered";
  if (r.status === "liability") return "Damage to others; own car not stated";
  if (r.status === "minimum") return "Legal minimum only";
  if (r.level === "same")
    return days(r) === "As your extension says"
      ? "Depends on the extension"
      : "Same cover as at home";
  return r.level === "minimum" ? "Days, but not the level of cover" : "No clear answer";
};

/** One row for each plan of every researched insurer, straight from the rules engine. */
export function coverRows(market: string, dest: string): CoverRow[] {
  return insurersFor(market)
    .filter((i) => !i.id.startsWith("other-"))
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((i) =>
      i.tiers.map((t: any) => {
        const at = (destination: string): any =>
          evaluate({ market, insurer: i.id, tier: t.id, destination, days: 14, used: 0 }, data);
        const r = at(dest);
        const ie = market === "uk" && dest !== "ie" ? at("ie") : null;
        const own = r.sourceIds
          .filter((s: string) => i.sourceIds.includes(s))
          .sort((a: string, b: string) =>
            String(sources[b].checkedOn).localeCompare(String(sources[a].checkedOn)),
          );
        const first = sources[own[0] ?? r.sourceIds[0]];
        return {
          id: `${i.id}-${t.id}`,
          insurer: i.name,
          plan: t.name,
          status: r.status,
          published: published(r),
          days: days(r),
          ireland: ie ? days(ie) : "",
          source: first ? { url: first.url, title: first.title } : undefined,
          read: lastRead(own.length ? [own[0]] : []),
          slug: (
            covers.find((c) => c.market === market && c.insurer === i.id && c.dest === dest) ??
            covers.find((c) => c.market === market && c.insurer === i.id)
          )?.slug,
        };
      }),
    );
}

/** Comparison table, grouped by insurer. On a phone each insurer becomes a small card. */
export function CoverTable({
  market,
  dest,
  caption,
}: {
  market: string;
  dest: string;
  caption: React.ReactNode;
}) {
  const rows = coverRows(market, dest);
  const ireland = rows.some((r) => r.ireland);
  const groups = [...new Set(rows.map((r) => r.insurer))].map((name) =>
    rows.filter((r) => r.insurer === name),
  );
  return (
    <div className="cover-table rounded-lg border bg-card">
      <table className="w-full text-left text-sm">
        <caption className="px-4 pt-4 text-left text-xs text-muted-foreground">{caption}</caption>
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col">Insurer</th>
            <th scope="col">Plan</th>
            <th scope="col" className="w-[24%]">
              What is published
            </th>
            <th scope="col">Days</th>
            {ireland && <th scope="col">Days in Ireland</th>}
          </tr>
        </thead>
        {groups.map((plans) => {
          const head = plans[0]!;
          return (
            <tbody key={head.id} className="border-t">
              {plans.map((r, n) => (
                <tr key={r.id}>
                  {n === 0 && (
                    <th scope="rowgroup" rowSpan={plans.length} className="font-normal">
                      {head.slug ? (
                        <Link
                          to="/cover/$slug"
                          params={{ slug: head.slug }}
                          className="touch-row inline-flex items-center font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {head.insurer}
                        </Link>
                      ) : (
                        <span className="touch-row inline-flex items-center font-semibold">
                          {head.insurer}
                        </span>
                      )}
                      {head.source && (
                        <a
                          href={head.source.url}
                          target="_blank"
                          rel="noreferrer"
                          title={head.source.title}
                          className="cover-source text-xs text-muted-foreground underline underline-offset-2 hover:text-primary"
                        >
                          Source{head.read && `, read ${head.read}`}
                        </a>
                      )}
                    </th>
                  )}
                  <td className="cover-plan">{r.plan}</td>
                  <td className={`font-medium ${STATUS[r.status].tone.split(" ")[0]}`}>
                    {r.published}
                  </td>
                  <td>{r.days}</td>
                  {ireland && <td className="cover-ireland">{r.ireland}</td>}
                </tr>
              ))}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

/** Links to the original documents with the date each was read. */
export function SourceLinks({ ids }: { ids: string[] }) {
  return (
    <ul className="space-y-3">
      {ids
        .filter((id) => sources[id])
        .map((id) => (
          <li key={id} className="text-sm">
            <a
              href={sources[id].url}
              target="_blank"
              rel="noreferrer"
              className="touch-row inline-flex items-center font-semibold text-primary underline underline-offset-4"
            >
              {sources[id].title.includes(sources[id].publisher.split(" ")[0])
                ? sources[id].title
                : `${sources[id].publisher}: ${sources[id].title}`}
            </a>
            <span className="block text-muted-foreground">
              {sources[id].finding} Read on {sources[id].checkedOn}.
            </span>
          </li>
        ))}
    </ul>
  );
}
