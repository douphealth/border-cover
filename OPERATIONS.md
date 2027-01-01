# Launch and recovery checklist

## Current state
- Public pages are deliberately noindex; robots disallows crawling until evidence accountability and production origin are established.
- All markets are research previews. Direct AA HTML observations support the imported allowance values but are not human approval.
- The pure engine remains the sole coverage evaluator. Updating policy rules requires a reviewed structured-data revision and tests.
- There is no database, no account and no sign-in. Until January 2027 the project used Supabase (Lovable Cloud) for reports and a reviewer workspace at `/review`; nobody was ever registered as a reviewer.
- Verification completed for release 2.2: 52 rule/validation/routing tests passed; 74 content routes loaded with page-specific metadata and no browser runtime errors. Generic guidance, unknown usage, renewal suppression, pinned sharing, claim quotations, phone stages/edit preservation and printing were exercised. Phone width 390 and wide desktop width 2602 had no horizontal document overflow.
- The production dependency scan reported no known advisories after compatible package updates/overrides.
- Reports: the form posts to `/api/public/report` (same-origin only, hidden trap field, 2,000 characters). `src/lib/inbox.server.ts` hands them to the owner's Worker `site-inbox`, which allows 10 reports per visitor and 500 per site and day and deletes reports after 24 months. Settings: `INBOX_URL` in `wrangler.toml`, secret `INBOX_KEY` in the Pages project. Without them the form says that the report could not be delivered.
- `/api/public/health` is a minimal public uptime target and reveals no private data.
- Sources are not monitored automatically. They are read again by hand before a research release.
- Evidence counts as approved only with a named reviewer, an edition, a review date and a second person as approver (`observationState` in `src/lib/provenance.ts`).

## Reviewed release preparation
- Record structured claim IDs (for example `uk-aa-silver-europe-allowance`) in the evidence file, not only a scenario reference. Record actual access date, edition/section, quotation, reviewer and future deadline. Never substitute draft creation time for document access.
- A different owner-authorized reviewer approves the revision. No real reviewers or approvals currently exist; no current claim is represented as independently approved.
- Run `bun scripts/prepare-reviewed-release.ts <evidence-file> <candidate-path>` offline. It rejects unapproved/overdue evidence, bad references and annual claim values inconsistent with policy data. Adopt the validated evidence candidate and corresponding reviewed policy revision together, run regressions, and deploy only after review. Other material claim validation and complete scope review remain editorial responsibilities.
- `bun scripts/archive-research.ts` archives the policy JSON, evidence JSON, engine and provenance source with SHA-256 hashes using exclusive creation. Release 2.2 is archived under `research-releases/`. Never overwrite an existing archive.
- Current links require a matching explicit release identifier. Unknown/old/unversioned links are rejected visibly instead of being replayed against current rules; archives are retained for audit, not silently executed as browser code.
- Indexing also requires explicit liability, own-car, documents, notification and assistance research claims, each with current independent approval. Allowance-only observations never qualify a full page.

## Remaining external verification
- A real reviewer, an independent approver and accountable claim research are still needed.
- Uptime alerts and rollback drills remain unconfigured/unproved. Accessibility checks are functional keyboard/layout checks, not WCAG certification or a professional screen-reader assessment.

## Before publishing
1. Supply owner/privacy/corrections contact, reviewer identity and qualified legal review.
2. Connect the intended GitHub account in Project settings → Git; confirm the account, new private repository and sync in that screen. Git sync status is not available to this agent.
3. Choose the production HTTPS origin and domain. This app uses TanStack Start SSR/server functions; the old static Cloudflare Pages ZIP is not the current deployment artifact. Lovable publishing supports the current app; separate self-hosting requires supported runtime and environment setup.
4. Run the tests, verify all content routes, keyboard interaction and phone layouts; scan dependencies and resolve critical findings.
5. Send one report and find it in the owner's inbox.
6. Set an alert recipient and connect an external uptime monitor to the published health target. Configure diagnostic retention without collecting scenario fragments or report contents.
7. Read the sources again before each research release.
8. Once claim-level review is complete, configure canonicals and generate the eligible sitemap with `PUBLIC_SITE_ORIGIN=https://your-real-domain bun scripts/generate-sitemap.ts`. Do not index all theoretical pairings or flip preview robots to Allow.

## Rollback drill
- Record a known-good published version, rule dataset version and corresponding synced repository revision.
- Publish a test revision, complete a scenario and source-register smoke check, then restore the known-good app version through Lovable version history and publish it.
- Verify the restored default AA result, multi-stop flow and server health.
- Record the outcome and elapsed recovery time. This drill cannot be certified before an initial publication.

## Backup
- Everything the site shows is versioned in this repository. Reports are kept only in the owner's inbox, which is not part of this repository.

## Privacy-conscious measurement
Use only completed-check, unresolved-result, evidence-click and issue-report events once a collection service and retention owner are agreed. A completed check must follow a deliberate input interaction, not an untouched default render. Do not include identity, trip dates, policy documents, report text or full URLs. No custom event collection is active in this release.