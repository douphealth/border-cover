import { describe, expect, it } from "vitest";
import policies from "@/data/policies.json";
import evidence from "@/data/evidence.json";
import covers from "@/data/cover-pages.json";
import { evaluate as rawEvaluate, evaluateRoute, tripDates } from "@/lib/engine";
import { datasetStats, eligibleCountries } from "@/lib/evidence";
import { defaultScenario, parseScenario, scenarioHash } from "@/lib/scenario";

function evaluate(input: Parameters<typeof rawEvaluate>[0], data: typeof policies) {
  const result = rawEvaluate(input, data);
  if ("error" in result) throw new Error(result.error);
  return result;
}
const aa = (tier = "silver", days = 14, used: number | null = 0, destination = "fr") => evaluate({ market: "uk", insurer: "aa", tier, days, used, destination }, policies);
describe("Published allowances and unresolved inputs", () => {
  it("AA Silver has 30 policy-year days and 16 remain after 14 + 0", () => { const r = aa(); expect(r.annual).toBe(30); expect(r.remainingAfterTrip).toBe(16); });
  it("Silver exact allowance is accepted but 31 days loses enhanced cover", () => { expect(aa("silver",30).status).toBe("confirmed"); expect(aa("silver",31).status).toBe("limited"); expect(aa("silver",31).level).toBe("minimum"); });
  it("Gold publishes 90 days with a 90/91 boundary", () => { expect(aa("gold",90).annual).toBe(90); expect(aa("gold",90).status).toBe("confirmed"); expect(aa("gold",91).status).toBe("limited"); });
  it("Platinum publishes 90 days with a 90/91 boundary", () => { expect(aa("platinum",90).annual).toBe(90); expect(aa("platinum",90).status).toBe("confirmed"); expect(aa("platinum",91).status).toBe("limited"); });
  it("previous usage consumes the same allowance", () => { expect(aa("silver",14,16).remainingAfterTrip).toBe(0); expect(aa("silver",14,17).exceeded).toBe(true); });
  it("exhausted allowance does not fabricate an uninsured verdict", () => { expect(aa("silver",1,30).status).toBe("limited"); expect(aa("silver",1,30).benefits.liability.state).toBe("published"); });
  it("Ireland is outside AA's foreign-use annual allowance", () => { expect(aa("silver",180,90,"ie").annual).toBeNull(); expect(aa("silver",180,90,"ie").status).toBe("confirmed"); });
  it("unknown previous usage cannot yield a positive annual assessment", () => { expect(aa("silver",14,null).status).toBe("needs-check"); expect(aa("silver",14,null).remainingAfterTrip).toBeNull(); });
  it("unresearched insurer evidence is not an invented exclusion", () => { const r = evaluate({ market:"au", insurer:"other-au", tier:"unknown",destination:"fr",days:14,used:0 },policies); expect(r.status).toBe("needs-check"); expect(r.benefits.liability.state).toBe("not-researched"); });
  it("AMI published territorial exclusion stays explicit", () => { const r = evaluate({market:"nz",insurer:"ami",tier:"comprehensive",destination:"au",days:14,used:0},policies); expect(r.status).toBe("not-covered"); });
  it("a route counts trip days once while reporting every stop", () => { const r = evaluateRoute({market:"uk",insurer:"aa",tier:"silver",days:14,used:0,stops:["fr","be"]},policies); expect(r.stops).toHaveLength(2); expect(r.remainingAfterTrip).toBe(16); expect(r.stops.map((s: { dest: { code: string } }) => s.dest.code)).toEqual(["fr","be"]); });
  it("per-trip and cumulative annual limits are independent", () => { const input = {market:"uk",insurer:"aviva-uk",tier:"aviva",destination:"fr",days:90,used:90}; expect(evaluate(input,policies).status).toBe("confirmed"); expect(evaluate({...input,days:91,used:0},policies).exceeded).toBe(true); expect(evaluate({...input,used:91},policies).exceeded).toBe(true); });
  it("unspecified aggregation cannot confirm a trip allowance", () => { const r=evaluate({market:"ie",insurer:"aviva-ie",tier:"standard",destination:"fr",days:14,used:0},policies); expect(r.unspecified).toBe(31); expect(r.status).toBe("needs-check"); });
  it("unresolved transit country prevents a positive route", () => { expect(evaluateRoute({market:"uk",insurer:"aa",tier:"silver",days:14,used:0,stops:["fr","us"]},policies).status).toBe("needs-check"); });
  it("date counts include departure and return", () => { expect(tripDates({departure:"2026-12-01",returnDate:"2026-12-14"}).days).toBe(14); });
  it("renewal crossings require confirmation without automatic reset", () => { const r = evaluate({market:"uk",insurer:"aa",tier:"silver",destination:"fr",days:14,used:0,departure:"2026-12-01",returnDate:"2026-12-14",renewal:"2026-12-10"},policies); expect(r.crossesRenewal).toBe(true); expect(r.status).toBe("needs-check"); });
  it("renewal on departure is not an in-trip transition", () => { expect(tripDates({departure:"2026-12-01",returnDate:"2026-12-14",renewal:"2026-12-01"}).crossesRenewal).toBe(false); });
  it("invalid calendar dates fail", () => { expect(tripDates({departure:"2026-02-30",returnDate:"2026-03-01"}).error).toBeDefined(); });
  it("negative prior usage fails", () => { expect(() => aa("silver",14,-1)).toThrow(); });
});
describe("Terms read on 31 December 2026", () => {
  const uk = (insurer: string, tier: string, destination = "fr", days = 14, used: number | null = 0) => evaluate({ market: "uk", insurer, tier, destination, days, used }, policies);
  it("a trip longer than the whole allowance is over the limit even when earlier days are unknown", () => { const r = uk("aa","silver","fr",100,null); expect(r.exceeded).toBe(true); expect(r.status).toBe("limited"); expect(r.reason).toContain("longer than the whole 30-day"); expect(uk("aa","silver","fr",30,null).exceeded).toBe(false); });
  it("Churchill Gold and Platinum both have 90 policy-year days with a 90/91 boundary", () => { for (const tier of ["gold","comp-plus"]) { expect(uk("churchill",tier,"fr",90).status).toBe("confirmed"); expect(uk("churchill",tier,"fr",91).status).toBe("limited"); } });
  it("Direct Line Gold without the extension stays at the legal minimum in France", () => { expect(uk("direct-line","comp-no").level).toBe("minimum"); expect(uk("direct-line","comp-plus").annual).toBe(90); });
  it("Direct Line and Churchill give the UK level in the Republic of Ireland for every plan", () => { for (const insurer of ["direct-line","churchill"]) for (const t of policies.insurers.find((i) => i.id===insurer)?.tiers ?? []) { const r = uk(insurer,t.id,"ie",200); expect(r.level).toBe("same"); expect(r.status).toBe("confirmed"); expect(r.reason).toContain("12/2026"); } });
  it("published days without a stated level never become full cover or an exclusion", () => { for (const [insurer,tier] of [["hastings","premier"],["marshmallow","plus"]] as const) { const r = uk(insurer,tier); expect(r.status).toBe("needs-check"); expect(r.level).toBe("minimum"); expect(r.benefits.ownCar.state).toBe("confirmation-required"); } });
  it("RAC days are published without a counting rule", () => { const r = uk("rac","car"); expect(r.unspecified).toBe(60); expect(r.status).toBe("needs-check"); expect(uk("rac","car","fr",61).exceeded).toBe(true); });
  it("esure does not list Montenegro, and the minimum there rests on the MIB", () => { const r = uk("esure","comprehensive","me"); expect(r.level).toBe("minimum"); expect(r.annual).toBeNull(); expect(r.sourceIds).toContain("uk-mib"); expect(uk("other-uk","unknown","me").sourceIds.filter((s: string) => s === "uk-government").length).toBeLessThanOrEqual(1); });
});
describe("Dataset integrity and sharing", () => {
  it("counts distinguish 26 named and 6 generic profiles", () => { expect(datasetStats.namedProfiles).toBe(26); expect(datasetStats.fallbackProfiles).toBe(6); expect(datasetStats.countries).toBe(58); expect(eligibleCountries("uk")).toHaveLength(56); });
  it("all listed cover pages resolve an insurer and destination", () => { for (const c of covers) { expect(policies.insurers.some((i) => i.id===c.insurer && i.market===c.market)).toBe(true); expect(Object.keys(policies.countries)).toContain(c.dest); } });
  it("every insurer source resolves", () => { for (const i of policies.insurers) for (const id of i.sourceIds) expect(Object.keys(policies.sources)).toContain(id); });
  it("observed AA claims match the rule data", () => { for (const c of evidence.claims.filter((c) => c.rule==="annual" && c.insurer==="aa")) { expect(aa(c.tier).annual).toBe(c.value); } });
  it("every observed yearly limit matches the rule data of its insurer and plan", () => { for (const c of evidence.claims.filter((c) => c.rule==="annual")) { expect(evaluate({ market: c.market, insurer: c.insurer, tier: c.tier, destination: "fr", days: 14, used: 0 }, policies).annual, c.id).toBe(c.value); } });
  it("every observed Ireland exception removes the yearly limit there", () => { for (const c of evidence.claims.filter((c) => c.rule==="territorialException")) { const i = policies.insurers.find((i) => i.id===c.insurer); for (const t of i?.tiers ?? []) expect(evaluate({ market: c.market, insurer: c.insurer, tier: t.id, destination: "ie", days: 14, used: 0 }, policies).annual, `${c.id} ${t.id}`).toBeNull(); } });
  it("quotations stay short", () => { for (const o of evidence.observations.slice(2)) expect(o.quotation.split(" ").length, o.id).toBeLessThanOrEqual(15); });
  it("every source record carries its own id", () => { for (const [id, s] of Object.entries(policies.sources)) expect((s as { id?: string }).id).toBe(id); });
  it("share link preserves exact scenario including unknown usage", () => { const s = {...defaultScenario,used:null,stops:["fr","be"]}; expect(parseScenario(scenarioHash(s))).toEqual(s); });
  it("a trip of up to 365 days can be shared, a longer one cannot", () => { const s = {...defaultScenario,days:200}; expect(parseScenario(scenarioHash(s))).toEqual(s); expect(() => scenarioHash({...defaultScenario,days:366})).toThrow(); });
  it("invalid shared inputs are rejected", () => { expect(parseScenario('#trip='+encodeURIComponent(JSON.stringify({...defaultScenario,days:-1})))).toBeNull(); });
});