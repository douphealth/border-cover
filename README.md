# BorderCover Atlas

Source-backed research tool: does your UK, Irish, US, Canadian, Australian or NZ car insurance cover you when you drive abroad?

- **Checker** — multi-country route (up to 5 stops), plan tiers, trip & used-day tracking, Green Card/document rules, actions and linked evidence.
- **Interactive atlas** — every destination drawn as a route from your home market, coloured by published cover status.
- **Listed insurer × country pages**, guides, methodology, evidence register and change log; counts derive from the dataset rather than duplicated copy.
- **Evidence-first results** — distinct benefit states, unknown prior usage, inclusive dates and a renewal-crossing warning without a fabricated allowance reset.
- **Private reports** — corrections and insurer requests go to the owner's own inbox (Cloudflare Worker `site-inbox`); this project has no database, no accounts and no sign-in.
- **Validated share links and printable checklist** — trip inputs only in a URL fragment, with rule version, evidence and unresolved conditions.
- **Trust safeguards** — generic insurer selections remain unresearched; policy-year arithmetic suppresses unknown/renewal answers; claim-linked quotations and explicit research dates.
- **Three-stage phone journey** — Policy → Journey → Result, preserved inputs and a compact editable summary.
- **Independent editorial approval and release tooling** — an approval counts only when a second person gave it; immutable research snapshots and a validated offline release step; no real human approval is claimed yet.

## Verification and launch

Run `bun run test`. See `OPERATIONS.md` for deployment, the report inbox, search gates and rollback. The UI is a research preview, not an assertion of accountable human review. Current source observations do not replace personal policy confirmation.

Built with TanStack Start, React 19 and Tailwind v4. Not insurance advice — always confirm with your insurer.
