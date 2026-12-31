import { countries, evaluateCover, insurers, sources, type CoverPage } from "./atlas";
import type { Scenario } from "./scenario";

// Plain-English wording for a result of the rules engine. These functions only describe the
// result: they never change a status, a level or a day limit.

/** The parts of an engine result that the wording needs. */
type Result = {
  status: string;
  level: string;
  basis?: string;
  annual: number | null;
  perTrip: number | null;
  unspecified: number | null;
  days: number;
  usedKnown: boolean;
  exceeded: boolean;
  crossesRenewal?: boolean;
  insurer: { id: string; name: string };
  dest: { code: string; name: string };
  stops?: Result[];
};

const WITH_THE = new Set(["gb", "us", "nl", "cz", "ae"]);
/** "the United Kingdom", "the Netherlands", but "France". */
export const inCountry = (code: string) => {
  const name = countries[code]?.name ?? code;
  return WITH_THE.has(code) && !/^the /i.test(name) ? `the ${name}` : name;
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "90 days per policy year", "90 days per trip", or null when no day limit is published. */
export function dayLimit(r: Pick<Result, "annual" | "perTrip" | "unspecified">): string | null {
  const parts = [
    ...(r.annual === null ? [] : [`${plural(r.annual, "day")} per policy year`]),
    ...(r.perTrip === null ? [] : [`${plural(r.perTrip, "day")} per trip`]),
    ...(r.unspecified === null ? [] : [plural(r.unspecified, "day")]),
  ];
  return parts.length ? parts.join(" and ") : null;
}

/** One sentence for one country (or for a route on which every country has the same answer). */
export function headline(r: Result): string {
  const limit = dayLimit(r);
  if (r.insurer.id.startsWith("other-"))
    return "We have not researched this insurer. Ask it before you go.";
  if (r.exceeded)
    return `Your trip is longer than the published limit of ${limit}. ${
      r.status === "limited"
        ? "After that, only the legal minimum applies."
        : "Ask the insurer about the extra days before you go."
    }`;
  if (r.status === "not-covered")
    return "Your normal policy does not cover this trip. You need separate insurance.";
  if (r.status === "liability")
    return "Published: damage you cause to others is covered. Ask about damage to your own car.";
  if (r.level === "minimum" && r.status === "needs-check" && limit)
    return `Published: driving cover for up to ${limit}. Whether your own car is covered is not stated.`;
  if (r.level === "minimum")
    return "Only the legal minimum is published: damage to others, not to your own car.";
  if (r.level === "same" && r.status === "confirmed")
    return limit
      ? `Published: the same cover as at home for up to ${limit}.`
      : "Published: the same cover as at home, with no day limit found.";
  if (r.level === "same" && limit) {
    if (r.annual !== null && !r.usedKnown)
      return `Published: the same cover for up to ${limit}. Find out how many of those days you have left.`;
    if (r.crossesRenewal)
      return `Published: the same cover for up to ${limit}. Your policy renews during the trip, so ask how the days are counted.`;
    return `Published: the same cover for up to ${limit}. Ask how the days are counted.`;
  }
  if (r.level === "same") return "Cover depends on the extension you have. Ask for it in writing.";
  return "No clear published answer. Ask your insurer before you go.";
}

/** The sentence above the result for a whole route. */
export function routeHeadline(r: Result): string {
  const stops = r.stops?.length ? r.stops : [r];
  const first = stops[0] ?? r;
  const lines = stops.map(headline);
  if (lines.every((l) => l === lines[0])) return lines[0] ?? headline(first);
  const open = stops.filter((s) => s.status !== "confirmed");
  if (!open.length) return "Published: the same cover as at home in every country you listed.";
  return `${open.length} of ${stops.length} countries ${open.length === 1 ? "needs" : "need"} your attention: ${open
    .map((s) => s.dest.name)
    .join(", ")}.`;
}

const HOME: Record<string, string> = {
  uk: "gb",
  ie: "ie",
  us: "us",
  ca: "ca",
  au: "au",
  nz: "nz",
};

/** A message the driver can send to the insurer: every open point as a question. */
export function insurerQuestions(
  s: Pick<Scenario, "market" | "stops" | "used" | "departure" | "returnDate" | "renewal">,
  r: { insurer: { id: string; name: string }; tier: { name: string }; days: number },
): string {
  const list = s.stops.map(inCountry).join(", ");
  const known = !r.insurer.id.startsWith("other-");
  const dates = s.departure && s.returnDate ? ` (${s.departure} to ${s.returnDate})` : "";
  const used = s.used === null ? "not sure" : plural(s.used, "day");
  const questions = [
    `Am I covered to drive my own car in: ${list}?`,
    "Is it the same cover as at home, including damage to and theft of my own car, or only the legal minimum?",
    "How many days abroad does my policy allow? Are they counted per trip or per policy year, and how many do I have left?",
    ...(s.renewal
      ? [
          `My policy renews on ${s.renewal}. What happens to the cover and the days if I am abroad then?`,
        ]
      : []),
    "Is every driver on my policy covered abroad?",
    "Do I have to tell you before I go, and which documents should I carry?",
    "Are breakdown recovery, a courtesy car and legal costs included abroad?",
  ];
  return [
    "Hello,",
    `I plan to drive my own car from ${inCountry(HOME[s.market] ?? "gb")} to ${list}.`,
    `Policy: ${known ? `${r.insurer.name}, ${r.tier.name}` : "(insurer and policy name)"}. Trip: ${plural(r.days, "day")}${dates}. Days already spent abroad this policy year: ${used}.`,
    "",
    "Please confirm in writing:",
    ...questions.map((q, i) => `${i + 1}. ${q}`),
    "",
    "Thank you.",
  ].join("\n");
}

const and = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** Two or three sentences that answer an insurer page's question for a normal two-week trip. */
export function coverAnswer(c: CoverPage): string {
  const results = evaluateCover(c) as Array<Result & { tier: { name: string } }>;
  const name = insurers.find((i) => i.id === c.insurer && i.market === c.market)?.name ?? c.insurer;
  const place = inCountry(c.dest);
  // Long lists of cover levels are counted instead of named; the page lists every level below.
  const names = (rows: typeof results) =>
    rows.length > 3
      ? `${rows.length} of its ${results.length} cover levels`
      : and(rows.map((r) => r.tier.name));
  /** The same limit for several cover levels is said once. */
  const byLimit = (rows: typeof results, none: string) => {
    const groups = new Map<string, typeof results>();
    for (const r of rows) {
      const key = dayLimit(r) ?? "";
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    return [...groups].map(([limit, list]) => ({
      list,
      limit,
      text: `${names(list)} ${limit ? `up to ${limit}` : none}`,
    }));
  };
  const full = results.filter((r) => r.level === "same" && r.status === "confirmed");
  const ask = results.filter((r) => r.level === "same" && r.status !== "confirmed");
  const unclear = results.filter((r) => r.level === "minimum" && r.status === "needs-check");
  const minimum = results.filter((r) => r.level === "minimum" && r.status === "minimum");
  const liability = results.filter((r) => r.status === "liability");
  const none = results.filter((r) => r.status === "not-covered");
  const all = (rows: typeof results) => rows.length === results.length;
  const out: string[] = [];
  if (full.length) {
    const groups = byLimit(full, "with no published day limit");
    const only = groups.length === 1 && all(full) ? groups[0] : undefined;
    out.push(
      only
        ? `Yes, by its published terms. ${name} gives the same cover in ${place} as at home${
            only.limit ? ` for up to ${only.limit}` : ", and we found no day limit"
          }.`
        : `${all(full) ? "Yes, by its published terms." : "It depends on your plan."} ${name} publishes the same cover in ${place} as at home for ${groups
            .map((g) => g.text)
            .join("; ")}.`,
    );
  }
  if (ask.length) {
    const limit = ask[0] ? dayLimit(ask[0]) : null;
    out.push(
      limit
        ? `${name} publishes the same cover in ${place} for up to ${limit}, but not how the days are counted.`
        : `With ${names(ask)} the cover depends on the extension you bought.`,
    );
  }
  if (unclear.length) {
    const groups = byLimit(unclear, "for an unknown number of days");
    out.push(
      `${name} publishes cover to drive in ${place} (${
        groups.length === 1 && all(unclear) && groups[0]?.limit
          ? `up to ${groups[0].limit}`
          : groups.map((g) => g.text).join("; ")
      }), but does not say whether damage to your own car is included.`,
    );
  }
  if (minimum.length)
    out.push(
      `${all(minimum) ? name : names(minimum)} ${minimum.length > 1 && !all(minimum) ? "give" : "gives"} only the legal minimum in ${place}: damage to others, not to your own car.`,
    );
  if (liability.length)
    out.push(
      `${name} publishes that damage you cause to others is covered in ${place}. Cover for your own car depends on what you bought.`,
    );
  if (none.length)
    out.push(
      `${all(none) ? "No. " : ""}${name}'s published terms ${all(none) ? "" : `for ${names(none)} `}do not cover driving in ${place}. You need separate insurance.`,
    );
  if (!out.length)
    out.push(
      `${name} does not publish a clear answer for ${place}. Ask it in writing before you go.`,
    );
  return out.join(" ");
}

/** Newest date on which one of these sources was read. */
export const lastRead = (ids: string[]) =>
  ids
    .map((id) => String(sources[id]?.checkedOn ?? ""))
    .sort()
    .at(-1) ?? "";
