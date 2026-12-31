import { data, evaluateRoute } from "./atlas";
import { RELEASE_ID } from "./provenance";

export const MAX_DAYS = 365;

export type Scenario = {
  market: string;
  insurer: string;
  tier: string;
  stops: string[];
  days: number;
  used: number | null;
  departure: string;
  returnDate: string;
  renewal: string;
  releaseId: string;
};
export const defaultScenario: Scenario = {
  market: "uk",
  insurer: "aa",
  tier: "silver",
  stops: ["fr"],
  days: 14,
  used: 0,
  departure: "",
  returnDate: "",
  renewal: "",
  releaseId: RELEASE_ID,
};

const isText = (v: unknown): v is string => typeof v === "string" && v.length <= 60;
const isCount = (v: unknown, min: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= MAX_DAYS;

/** Accepts only a complete trip that the rules can answer. Returns null for anything else. */
function validScenario(value: Record<string, unknown>): Scenario | null {
  const { market, insurer, tier, stops, days, used } = value;
  const { departure = "", returnDate = "", renewal = "" } = value;
  if (!isText(market) || !isText(insurer) || !isText(tier)) return null;
  if (!isText(departure) || !isText(returnDate) || !isText(renewal)) return null;
  if (!Array.isArray(stops) || !stops.length || stops.length > 5 || !stops.every(isText))
    return null;
  if (!isCount(days, 1) || !(used === null || isCount(used, 0))) return null;
  const scenario: Scenario = {
    market,
    insurer,
    tier,
    stops,
    days,
    used,
    departure,
    returnDate,
    renewal,
    releaseId: RELEASE_ID,
  };
  const result = evaluateRoute(scenario, data);
  return result.error || result.days > MAX_DAYS ? null : scenario;
}

function readTrip(hash: string): Record<string, unknown> | null {
  try {
    const raw = new URLSearchParams(hash.replace(/^#/, "")).get("trip");
    const value = raw ? JSON.parse(raw) : null;
    return value && typeof value === "object" && typeof value.releaseId === "string" ? value : null;
  } catch {
    return null;
  }
}

/** A link made under the current research release. Links from any other release return null. */
export function parseScenario(hash: string): Scenario | null {
  const value = readTrip(hash);
  return value && value["releaseId"] === RELEASE_ID ? validScenario(value) : null;
}

/** The trip in a link from an older release. The caller must say that the answer may differ. */
export function parseOlderScenario(hash: string): { scenario: Scenario; release: string } | null {
  const value = readTrip(hash);
  const release = value?.["releaseId"];
  if (!value || typeof release !== "string" || release === RELEASE_ID) return null;
  if (!/^atlas-rules-\d+\.\d+$/.test(release)) return null;
  const scenario = validScenario(value);
  return scenario ? { scenario, release } : null;
}

export function scenarioHash(s: Scenario) {
  const valid = validScenario(s);
  if (!valid) throw new Error("This trip cannot be shared.");
  return `#${new URLSearchParams({ trip: JSON.stringify(valid) }).toString()}`;
}

/** Fragment for a link to the checker with a trip already filled in (without the leading #). */
export const tripHash = (
  market: string,
  insurer: string,
  tier: string,
  stops: string[],
  trip: Partial<Pick<Scenario, "days" | "used">> = {},
) => scenarioHash({ ...defaultScenario, market, insurer, tier, stops, ...trip }).slice(1);
