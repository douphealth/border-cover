import { z } from "zod";

/** What the report form may send. The texts are shown to the visitor. */
export const reportSchema = z
  .object({
    kind: z.enum(["correction", "insurer-request"]),
    page: z.string().regex(/^\/[^\s?#]{0,119}$/),
    ruleId: z.string().regex(/^[\w./-]{1,120}$/),
    version: z.string().regex(/^[\w.-]{1,40}$/),
    message: z
      .string()
      .trim()
      .min(10, "Please write at least 10 characters.")
      .max(2000, "Please keep the message to 2,000 characters."),
    // A field that people cannot see. Only robots fill it in.
    website: z.string().max(0, "This message was not accepted.").default(""),
  })
  // The inbox keeps one line about the place: the page, and the rule and research release it was about.
  .transform(({ kind, page, ruleId, version, message }) => ({
    kind,
    page: `${page}?rule=${ruleId}&release=${version}`,
    message,
  }));
