import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Info,
  MapPin,
  Printer,
  Search,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  countries,
  data,
  evaluateRoute,
  flag,
  HOME_DEFAULT,
  insurersFor,
  markets,
  STATUS,
} from "@/lib/atlas";
import { insurerQuestions, plural, routeHeadline } from "@/lib/answer";
import { eligibleCountries, marketResearch, RULE_VERSION } from "@/lib/evidence";
import {
  defaultScenario,
  MAX_DAYS,
  parseOlderScenario,
  parseScenario,
  scenarioHash,
  type Scenario,
} from "@/lib/scenario";
import { AtlasMap } from "./AtlasMap";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { BenefitList } from "./BenefitList";
import { EvidenceDetails } from "./EvidenceDetails";
import { ClaimEvidence } from "./ClaimEvidence";
import { ReportIssue } from "./ReportIssue";

type Stage = "policy" | "journey" | "result";
const STAGES: Array<[Stage, string]> = [
  ["policy", "Policy"],
  ["journey", "Journey"],
  ["result", "Result"],
];
const DATES = [
  ["departure", "Departure date"],
  ["returnDate", "Return date"],
  ["renewal", "Policy renewal date"],
] as const;
const NO_DATES = { departure: "", returnDate: "", renewal: "" };

/** Named insurers from A to Z, the "other insurer" entry last. */
const byName = (list: any[]) =>
  [...list].sort(
    (a, b) =>
      Number(a.id.startsWith("other-")) - Number(b.id.startsWith("other-")) ||
      a.name.localeCompare(b.name),
  );
const showFrom = (id: string) =>
  setTimeout(
    () => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "instant" }),
    60,
  );

export function Checker() {
  const [scenario, setScenario] = useState<Scenario>(defaultScenario);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<"" | "add" | "replace">("");
  const [notice, setNotice] = useState("");
  const [spoken, setSpoken] = useState("");
  const [printedOn, setPrintedOn] = useState("");
  const [stage, setStage] = useState<Stage>("policy");

  useEffect(() => {
    const restore = () => {
      const { hash } = window.location;
      if (!hash.includes("trip=")) return;
      const current = parseScenario(hash);
      const older = current ? null : parseOlderScenario(hash);
      const trip = current ?? older?.scenario;
      if (trip) {
        setScenario(trip);
        setStage("result");
        setNotice(
          older
            ? `This link was made with earlier research (${older.release}). Your trip is filled in again, but the answer below uses the research of ${data.checkedOn} and can differ from the one you saw then.`
            : "",
        );
      } else
        setNotice("This trip link is incomplete or out of date. An example trip is shown instead.");
      showFrom("check");
    };
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);

  const { market, insurer, tier, stops, used } = scenario;
  const list = insurersFor(market);
  const ins = list.find((i) => i.id === insurer) ?? list[0];
  const patch = (value: Partial<Scenario>) => setScenario((s) => ({ ...s, ...value }));

  // Half-entered dates never block the answer: until both are there, the number of days counts.
  const hasDates = DATES.some(([key]) => scenario[key]);
  const waiting = hasDates && !(scenario.departure && scenario.returnDate);
  const trip = useMemo(
    () => (waiting ? { ...scenario, ...NO_DATES } : scenario),
    [scenario, waiting],
  );
  const r: any = useMemo(() => evaluateRoute(trip, data), [trip]);
  const days: number = r.error ? scenario.days : r.days;
  const status = r.error ? null : STATUS[r.status];
  const title = r.error ? "" : routeHeadline(r);
  const questions = r.error ? "" : insurerQuestions(trip, r);
  const notes: string[] = r.error
    ? []
    : [...new Set<string>(r.stops.map((s: any) => s.note).filter(Boolean))];

  useEffect(() => {
    const timer = setTimeout(() => setSpoken(title), 800);
    return () => clearTimeout(timer);
  }, [title]);

  const toggleStop = (code: string) =>
    setScenario((s) => ({
      ...s,
      stops: s.stops.includes(code)
        ? s.stops.length > 1
          ? s.stops.filter((c) => c !== code)
          : s.stops
        : s.stops.length < 5
          ? [...s.stops, code]
          : s.stops,
    }));
  const options = eligibleCountries(market).filter(
    (c) => !stops.includes(c.code) && c.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const changeMarket = (m: string) => {
    const first = insurersFor(m)[0];
    if (!first) return;
    patch({
      market: m,
      insurer: first.id,
      tier: first.tiers[0].id,
      stops: [HOME_DEFAULT[m as keyof typeof HOME_DEFAULT]],
    });
  };
  const goTo = (next: Stage) => {
    setStage(next);
    showFrom("trip-steps");
    if (next === "result")
      setTimeout(
        () => document.getElementById("research-outcome")?.focus({ preventScroll: true }),
        80,
      );
  };
  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
    } catch {
      setNotice(`Copying is blocked in this browser. Select and copy this: ${text}`);
    }
  };
  const share = () => {
    try {
      const url = `${window.location.origin}/${scenarioHash(trip)}`;
      void copy(url, "Trip link copied. Anyone with it can read these selections.");
    } catch {
      setNotice(`Only trips of up to ${MAX_DAYS} days can be shared.`);
    }
  };
  const print = () => {
    setPrintedOn(new Date().toISOString().slice(0, 10));
    const closed = [
      ...document.querySelectorAll<HTMLDetailsElement>("details[data-print-open]:not([open])"),
    ];
    for (const d of closed) d.open = true;
    setTimeout(() => {
      window.print();
      for (const d of closed) d.open = false;
    }, 100);
  };

  return (
    <>
      <nav
        id="trip-steps"
        aria-label="Trip stages"
        className="no-print mb-5 grid grid-cols-3 gap-2 lg:hidden"
      >
        {STAGES.map(([id, label]) => (
          <Button
            key={id}
            variant={stage === id ? "default" : "outline"}
            aria-current={stage === id ? "step" : undefined}
            onClick={() => goTo(id)}
          >
            {label}
          </Button>
        ))}
      </nav>
      <div className="trip-summary no-print mb-5 flex items-center justify-between gap-2 border-y bg-background py-2 text-xs lg:hidden">
        <p className="min-w-0 break-words">
          {ins.name} · {stops.map((c) => countries[c].name).join(" → ")} · {plural(days, "day")}
        </p>
        {stage !== "policy" && (
          <Button variant="ghost" size="sm" onClick={() => goTo("policy")}>
            Edit
          </Button>
        )}
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
        <aside
          className={`no-print space-y-7 lg:sticky lg:top-24 ${stage === "result" ? "hidden lg:block" : ""}`}
        >
          <div className={`space-y-7 ${stage !== "policy" ? "hidden lg:block" : ""}`}>
            <Field n="01" label="Where is your car insured?">
              <div className="grid grid-cols-3 gap-2">
                {markets.map((m) => (
                  <Button
                    key={m.id}
                    variant={market === m.id ? "default" : "outline"}
                    aria-pressed={market === m.id}
                    aria-label={m.name ?? m.id.toUpperCase()}
                    onClick={() => changeMarket(m.id)}
                  >
                    {flag(m.countryCode)} {m.id.toUpperCase()}
                  </Button>
                ))}
              </div>
              <details className="mt-3 text-xs text-muted-foreground">
                <summary className="cursor-pointer">How far the research goes</summary>
                <ul className="mt-1 space-y-1">
                  {markets.map((m) => {
                    const { total, current } = marketResearch(m.id);
                    return (
                      <li key={m.id}>
                        <span className="font-semibold">{m.id.toUpperCase()}</span> ·{" "}
                        {total
                          ? `${plural(total, "rule")} with a quoted passage, ${current} approved by a person`
                          : "source summaries only, no quoted rules yet"}
                      </li>
                    );
                  })}
                </ul>
              </details>
            </Field>
            <Field n="02" label="Insurer and plan">
              <label htmlFor="insurer" className="sr-only">
                Insurer
              </label>
              <select
                id="insurer"
                value={ins.id}
                onChange={(e) => {
                  const next = list.find((i) => i.id === e.target.value);
                  if (next) patch({ insurer: next.id, tier: next.tiers[0].id });
                }}
                className="h-11 w-full rounded-md border bg-card px-3 text-sm"
              >
                {byName(list).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
              <div className="mt-3 flex flex-wrap gap-2">
                {ins.tiers.map((t: any) => (
                  <Button
                    key={t.id}
                    size="sm"
                    variant={tier === t.id ? "secondary" : "outline"}
                    aria-pressed={tier === t.id}
                    className={`h-auto min-h-9 whitespace-normal py-1.5 text-left ${tier === t.id ? "border border-primary" : ""}`}
                    onClick={() => patch({ tier: t.id })}
                  >
                    {tier === t.id && <Check />}
                    {t.name}
                  </Button>
                ))}
              </div>
            </Field>
            <ReportIssue ruleId={`request/${market}`} kind="insurer-request" />
            <Button className="w-full lg:hidden" onClick={() => goTo("journey")}>
              Continue to journey
            </Button>
          </div>
          <div className={`space-y-7 ${stage !== "journey" ? "hidden lg:block" : ""}`}>
            <Field n="03" label={`Destination & transit countries · ${stops.length}/5`}>
              <div className="flex flex-wrap gap-2">
                {stops.map((c) => (
                  <span
                    key={c}
                    className="flex items-center gap-2 rounded-md border bg-card py-1 pl-3 text-sm"
                  >
                    {flag(c)} {countries[c].name}
                    {stops.length > 1 ? (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${countries[c].name}`}
                        onClick={() => toggleStop(c)}
                      >
                        <X />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Change ${countries[c].name}`}
                        aria-expanded={adding === "replace"}
                        onClick={() => setAdding(adding === "replace" ? "" : "replace")}
                      >
                        Change
                      </Button>
                    )}
                  </span>
                ))}
              </div>
              {stops.length < 5 && (
                <Button
                  variant="outline"
                  className="mt-3 w-full justify-between"
                  onClick={() => setAdding(adding === "add" ? "" : "add")}
                  aria-expanded={adding === "add"}
                >
                  <span className="flex items-center gap-2">
                    <MapPin />
                    Add country
                  </span>
                  <ChevronDown />
                </Button>
              )}
              {adding && stops.length < 5 && (
                <div className="mt-2 rounded-md border bg-card p-2">
                  <label className="relative block">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      autoFocus
                      aria-label="Search countries"
                      placeholder="Search country…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="pl-9"
                    />
                  </label>
                  <div className="mt-2 max-h-48 overflow-y-auto">
                    {options.map((c) => (
                      <Button
                        key={c.code}
                        variant="ghost"
                        className="w-full justify-start"
                        onClick={() => {
                          if (adding === "replace") patch({ stops: [c.code] });
                          else toggleStop(c.code);
                          setAdding("");
                          setQuery("");
                        }}
                      >
                        {flag(c.code)} {c.name}
                      </Button>
                    ))}
                    {!options.length && (
                      <p className="p-2 text-sm text-muted-foreground">
                        No country with that name. Try the English name.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Field>
            <Field n="04" label="Trip duration & policy-year usage">
              <DayField
                label="Trip days"
                value={days}
                min={1}
                onChange={(n) => patch({ days: n, ...NO_DATES })}
              />
              <label className="touch-row mb-3 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={used === null}
                  onChange={(e) => patch({ used: e.target.checked ? null : 0 })}
                />
                Previous days abroad are unknown
              </label>
              {used !== null && (
                <DayField
                  label="Days already used abroad"
                  value={used}
                  min={0}
                  onChange={(n) => patch({ used: n })}
                />
              )}
              <details className="mt-4 border-t pt-3">
                <summary className="cursor-pointer text-sm font-semibold">
                  Travel dates & renewal
                </summary>
                <div className="mt-3 grid gap-3">
                  {DATES.map(([key, label]) => (
                    <label key={key} className="text-xs text-muted-foreground">
                      {label}
                      <Input
                        className="mt-1"
                        type="date"
                        value={scenario[key]}
                        onChange={(e) => patch({ [key]: e.target.value })}
                      />
                    </label>
                  ))}
                  <p className="text-xs text-muted-foreground">
                    Both departure and return days count. We never assume that your days start again
                    at renewal.
                  </p>
                  {hasDates && (
                    <Button size="sm" variant="ghost" onClick={() => patch(NO_DATES)}>
                      Clear dates
                    </Button>
                  )}
                </div>
              </details>
              {waiting && (
                <p role="status" className="mt-3 text-sm text-warn">
                  {scenario.departure
                    ? "Add the return date too."
                    : scenario.returnDate
                      ? "Add the departure date too."
                      : "Add both travel dates to see whether you cross your renewal."}{" "}
                  Until then the answer uses {plural(days, "day")}.
                </p>
              )}
              {r.error && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {r.error}
                </p>
              )}
            </Field>
            <Button
              className="w-full lg:hidden"
              disabled={Boolean(r.error)}
              onClick={() => goTo("result")}
            >
              Check published terms
            </Button>
          </div>
        </aside>
        <div
          className={`print-result min-w-0 space-y-6 ${stage !== "result" ? "hidden lg:block" : ""}`}
        >
          <p role="status" className="sr-only">
            {spoken}
          </p>
          {notice && (
            <p
              role="status"
              className="no-print flex gap-2 break-words rounded-md border border-primary/40 bg-secondary p-3 text-sm [overflow-wrap:anywhere]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{notice}</span>
            </p>
          )}
          {r.error ? (
            <div className="rounded-lg border border-destructive p-6 text-destructive">
              {r.error}
            </div>
          ) : (
            <section className="result-summary rounded-lg border bg-card shadow-float">
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {stops.map((c) => countries[c].name).join(" → ")} · {ins.name} {r.tier.name}
                    </p>
                    <span
                      className={`mt-3 inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-semibold ${status.tone}`}
                    >
                      {r.status === "confirmed" ? (
                        <ShieldCheck className="h-4 w-4" />
                      ) : (
                        <AlertTriangle className="h-4 w-4" />
                      )}
                      {status.label}
                    </span>
                  </div>
                  <div className="no-print flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Copy a link to this trip"
                      aria-label="Copy a link to this trip"
                      onClick={share}
                    >
                      <Share2 />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Print checklist"
                      aria-label="Print checklist"
                      onClick={print}
                    >
                      <Printer />
                    </Button>
                  </div>
                </div>
                <h2
                  id="research-outcome"
                  tabIndex={-1}
                  className="mt-4 text-2xl font-semibold leading-snug sm:text-3xl"
                >
                  {title}
                </h2>
                <p className="mt-3 text-sm font-semibold">
                  This does not confirm your personal cover.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {plural(r.days, "day")}
                  {trip.departure && trip.returnDate
                    ? `, ${trip.departure} → ${trip.returnDate}`
                    : ", no travel dates entered"}{" "}
                  · we cannot see your policy · rules read by machine, not yet approved by a person
                </p>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{r.reason}</p>
                <p className="mt-2 text-xs text-muted-foreground">{r.limitText}</p>
                {(notes.length > 0 || r.extra?.length > 0) && (
                  <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                    {notes.map((x) => (
                      <li key={x} className="flex gap-2">
                        <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
                        {x}
                      </li>
                    ))}
                    {r.extra.map((x: string) => (
                      <li key={x} className="flex gap-2">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warn" />
                        {x}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="border-t px-5 sm:px-7">
                {r.stops.map((s: any) => (
                  <details
                    key={s.dest.code}
                    open={r.stops.length === 1}
                    data-print-open
                    className="border-b last:border-b-0"
                  >
                    <summary className="cursor-pointer py-4 text-sm font-semibold">
                      {flag(s.dest.code)} {s.dest.name}{" "}
                      <span className={`ml-2 text-xs ${STATUS[s.status].tone.split(" ")[0]}`}>
                        {STATUS[s.status].label}
                      </span>
                    </summary>
                    {r.stops.length > 1 && (
                      <p className="text-sm leading-relaxed text-muted-foreground">{s.reason}</p>
                    )}
                    <BenefitList benefits={s.benefits} />
                    {s.officialGuidance && (
                      <div className="border-l-2 border-info pl-3">
                        <h3 className="text-sm font-semibold">
                          Official guidance · not insurer-specific cover
                        </h3>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {s.officialGuidance.detail}
                        </p>
                        <EvidenceDetails sourceIds={s.officialGuidance.sourceIds} />
                      </div>
                    )}
                    <ReportIssue ruleId={`${market}/${ins.id}/${tier}/${s.dest.code}`} />
                  </details>
                ))}
              </div>
              {r.annual !== null && (
                <div className="border-t px-5 py-5 sm:px-7">
                  <h3 className="font-semibold">Your days, counted</h3>
                  <div className="mt-4 grid gap-4 border-y py-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted-foreground">This trip and earlier trips</p>
                      <p className="mt-1 font-semibold">
                        {plural(r.days, "trip day")} +{" "}
                        {used === null ? "unknown" : plural(used, "earlier day")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Left of the {r.annual} published days
                      </p>
                      <p
                        className={`mt-1 font-semibold ${r.exceeded ? "text-warn" : "text-primary"}`}
                      >
                        {r.exceeded
                          ? "None: the trip is over the limit"
                          : r.crossesRenewal
                            ? "Ask how days are counted at renewal"
                            : r.remainingAfterTrip === null
                              ? "Unknown without your earlier days"
                              : plural(r.remainingAfterTrip, "day")}
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">
                      {r.annual} published days − {used === null ? "unknown" : used} earlier days −{" "}
                      {r.days} trip days. Earlier days must belong to the same policy year. A trip
                      counts once, however many countries you cross.
                    </p>
                  </div>
                </div>
              )}
              <div className="border-t p-5 sm:p-7">
                <h3 className="font-semibold">Before you go</h3>
                <ul className="mt-3 space-y-3">
                  {r.actionList.map((a: string) => (
                    <li key={a}>
                      <label className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                        <input type="checkbox" className="mt-1 shrink-0 accent-primary" />
                        {a}
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 rounded-md border bg-secondary/60 p-4">
                  <h4 className="text-sm font-semibold">Get the answer in writing</h4>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    A ready message to your insurer with your trip and every open question. Copy it
                    into an e-mail or chat. We do not send or store it.
                  </p>
                  <Button
                    variant="outline"
                    className="no-print mt-3 bg-card"
                    onClick={() =>
                      void copy(questions, "Message copied. Paste it into an e-mail or chat.")
                    }
                  >
                    <Copy />
                    Copy message to insurer
                  </Button>
                  <details data-print-open className="mt-2 text-xs">
                    <summary className="cursor-pointer font-semibold text-primary">
                      Read the message
                    </summary>
                    <p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">
                      {questions}
                    </p>
                  </details>
                </div>
              </div>
              <div className="border-t bg-muted/40 p-5 sm:p-7">
                <h3 className="mb-3 font-semibold">Sources & dates</h3>
                {r.stops.map((s: any) => (
                  <div key={s.dest.code}>
                    {r.stops.length > 1 && <h4 className="text-sm font-semibold">{s.dest.name}</h4>}
                    <ClaimEvidence claims={s.claims} />
                  </div>
                ))}
                <EvidenceDetails sourceIds={r.sourceIds} />
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  {r.disclosure}{" "}
                  <Link to="/methodology" className="underline">
                    Research standards
                  </Link>
                  .
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Rule version {RULE_VERSION} · research of {data.checkedOn}
                  {printedOn && ` · checklist printed ${printedOn}`}
                </p>
              </div>
            </section>
          )}
          <details className="no-print border-y py-4">
            <summary className="cursor-pointer text-sm font-semibold">
              Destination atlas{" "}
              <span className="ml-2 font-normal text-muted-foreground">
                {eligibleCountries(market).length} international destinations
              </span>
            </summary>
            <div className="mt-4">
              <AtlasMap
                market={market}
                insurer={ins.id}
                tier={tier}
                days={days}
                used={used}
                departure={trip.departure}
                returnDate={trip.returnDate}
                renewal={trip.renewal}
                selected={stops}
                onPick={toggleStop}
              />
            </div>
          </details>
        </div>
      </div>
    </>
  );
}

function Field({ n, label, children }: { n: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 flex items-center gap-3 text-sm font-semibold">
        <span className="font-mono text-xs text-primary">{n}</span>
        {label}
      </h2>
      {children}
    </div>
  );
}

const SLIDER_MAX = 180;

/** A number of days as a field and a slider. The field can be emptied and retyped freely. */
function DayField({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  onChange: (n: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const typed = Number(draft);
  const hint =
    draft === null
      ? ""
      : draft === ""
        ? `Type a number. The answer still uses ${value}.`
        : Number.isInteger(typed) && typed >= min && typed <= MAX_DAYS
          ? ""
          : `Whole days from ${min} to ${MAX_DAYS}. The answer uses ${value}.`;
  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm text-muted-foreground">
          {label}
        </label>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={MAX_DAYS}
          value={draft ?? value}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setDraft(e.target.value);
            if (e.target.value !== "")
              onChange(Math.min(MAX_DAYS, Math.max(min, Math.round(Number(e.target.value)))));
          }}
          onBlur={() => setDraft(null)}
          className="w-20 text-right font-mono"
        />
      </div>
      <input
        aria-label={`${label} slider`}
        type="range"
        min={min}
        max={SLIDER_MAX}
        value={Math.min(value, SLIDER_MAX)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-warn">
          {hint}
        </p>
      )}
    </div>
  );
}
