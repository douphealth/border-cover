import evidence from "@/data/evidence.json";

export type Observation = {
  id: string;
  sourceId: string;
  retrievedOn: string;
  method?: string;
  quotation: string;
  section: string;
  humanVerifiedOn: string | null;
  reviewer: string | null;
  reviewDue: string | null;
  effectiveFrom: string | null;
  policyEdition: string | null;
  conflicts: string[];
  approvedBy?: string | null;
  authorId?: string | null;
  availability?: "available" | "unavailable";
};
export type Claim = {
  id: string;
  market: string;
  insurer: string;
  product: string;
  tier: string;
  destinationScope: string;
  rule: string;
  value: number | boolean | string;
  observationIds: string[];
};
export type Research = { version: string; observations: Observation[]; claims: Claim[] };

// The file is validated by evidence-schema.ts in the test suite and in the release scripts.
export const publishedResearch = evidence as Research;
export const RELEASE_ID = publishedResearch.version;

export function observationState(o: Observation, today: string) {
  if (o.conflicts.length) return "conflicting";
  if (o.availability === "unavailable") return "unavailable";
  if (
    !o.humanVerifiedOn ||
    !o.reviewer ||
    !o.policyEdition ||
    !o.reviewDue ||
    !o.approvedBy ||
    !o.authorId ||
    o.authorId === o.approvedBy
  )
    return "unreviewed";
  if (o.reviewDue <= today) return "overdue";
  return "current";
}

export function claimEvidence(
  market: string,
  insurer: string,
  tier: string,
  destination: string,
  destinations: string[],
  today: string,
) {
  return publishedResearch.claims
    .filter(
      (c) =>
        c.market === market &&
        c.insurer === insurer &&
        (c.tier === "all" || c.tier === tier) &&
        (c.destinationScope === destination ||
          (c.destinationScope === "verifiedDestinationsExceptIreland" &&
            destination !== "ie" &&
            destinations.includes(destination))),
    )
    .map((c) => ({
      ...c,
      observations: c.observationIds.flatMap((id) => {
        const o = publishedResearch.observations.find((o) => o.id === id);
        return o ? [{ ...o, state: observationState(o, today) }] : [];
      }),
    }));
}

export function canIndependentlyApprove(author: string, approver: string, permitted: boolean) {
  return permitted && author.length > 0 && approver.length > 0 && author !== approver;
}
