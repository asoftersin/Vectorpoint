# CLAUDE.md

## SEO & GEO Standards (vectorpoint.se)
- All SEO/GEO tasks must satisfy `docs/seo-geo-dod.md`.
- NEVER invent company facts (Org.nr, pricing, client names, metrics, addresses). If missing from the codebase, insert a `TODO_VERIFY` comment and flag it in your final report.
- Always verify rendered HTML without JS (via build output or `curl` against local dev server), not just source JSX/templates.
- Use a fresh QA subagent to verify the Definition of Done before marking any goal complete.
