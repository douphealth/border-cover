import { z } from "zod";
import type { Research } from "./provenance";

// Validation of the research file. Used by the tests and the offline release scripts only, so that
// visitors do not download a schema library to re-check data that was checked before release.
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const t = Date.parse(`${v}T00:00:00Z`);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === v;
  });
const observation = z.object({
  id: z.string().min(1),
  sourceId: z.string().min(1),
  retrievedOn: date,
  method: z.string().optional(),
  quotation: z.string().min(20),
  section: z.string().min(1),
  humanVerifiedOn: date.nullable(),
  reviewer: z.string().min(2).nullable(),
  reviewDue: date.nullable(),
  effectiveFrom: date.nullable(),
  policyEdition: z.string().min(1).nullable(),
  conflicts: z.array(z.string()),
  approvedBy: z.string().nullable().optional(),
  authorId: z.string().nullable().optional(),
  availability: z.enum(["available", "unavailable"]).optional(),
});
const claim = z.object({
  id: z.string().min(1),
  market: z.string().min(1),
  insurer: z.string().min(1),
  product: z.string().min(1),
  tier: z.string().min(1),
  destinationScope: z.string().min(1),
  rule: z.string().min(1),
  value: z.union([z.number(), z.boolean(), z.string()]),
  observationIds: z.array(z.string()).min(1),
});

export const evidenceSchema = z
  .object({
    version: z.string().min(1),
    observations: z.array(observation),
    claims: z.array(claim),
  })
  .superRefine((v, ctx) => {
    for (const rows of [v.observations, v.claims])
      if (new Set(rows.map((r) => r.id)).size !== rows.length)
        ctx.addIssue({ code: "custom", message: "Duplicate evidence IDs" });
    for (const c of v.claims)
      for (const id of c.observationIds)
        if (!v.observations.some((o) => o.id === id))
          ctx.addIssue({ code: "custom", message: `Missing observation ${id}` });
  });

export function validatePolicyReferences(
  research: Research,
  policies: {
    insurers: Array<{
      id: string;
      market: string;
      tiers: Array<{ id: string; annual?: number }>;
    }>;
    sources: Record<string, unknown>;
  },
) {
  return (
    research.observations.every((o) => Boolean(policies.sources[o.sourceId])) &&
    research.claims.every((c) => {
      const insurer = policies.insurers.find((i) => i.id === c.insurer && i.market === c.market);
      if (!insurer) return false;
      if (c.tier !== "all" && !insurer.tiers.some((t) => t.id === c.tier)) return false;
      return c.rule !== "annual" || insurer.tiers.find((t) => t.id === c.tier)?.annual === c.value;
    })
  );
}
