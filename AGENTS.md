# AI contributor guide

This is the tool-neutral entrypoint for any AI-assisted work in this repository. Project skills are plain Markdown under `.agents/skills/` (linked from `.claude/skills/` so Claude Code discovers them natively); read the relevant skill completely before acting, whether or not the current AI supports native skill discovery or slash commands.

## Read first

- [Context Map](./CONTEXT-MAP.md) lists the bounded contexts and links to each context's glossary (`CONTEXT.md`) and ADRs. Read the affected context before touching business logic or domain terms.
- [Architecture roadmap](./docs/architecture/README.md) shows the current architecture focus, accepted coverage, and ordered queue of unresolved decisions.
- [Architecture decisions](./docs/adr/) record accepted technical and product constraints. Read the relevant ADRs before changing architecture or implementation boundaries.
- [Design](./docs/design/) contains the design-system reference and per-screen prompts; [`docs/design/prompts/README.md`](./docs/design/prompts/README.md) is the screen index and [`design/README.md`](./design/README.md) describes the design folders (one per app and device), how boards are named, and where the old paths went.

## Project skills

- [`coding-standards`](./.agents/skills/coding-standards/SKILL.md) is always active for code, tests, database work, business logic, and engineering documentation.
- [`commit`](./.agents/skills/commit/SKILL.md) is mandatory for every commit. Invoke `$commit` in Codex, `/commit` in clients that expose slash skills, or follow the linked workflow directly when native skill invocation is unavailable.
- [`owner-workflow`](./.agents/skills/owner-workflow/SKILL.md) is mandatory at the start of every session: how to work with the owner, the three-session model, questions, notifications, merges, devices, usage and cleanup.
- [`design-workflow`](./.agents/skills/design-workflow/SKILL.md) is mandatory before inspecting or changing design prompts or generated design output.
- [`mobile-testing-strategy`](./.agents/skills/mobile-testing-strategy/SKILL.md) is mandatory before planning a device round, writing a testing brief, or proposing a mobile store release. It says what to test on each device, from automated tests to real phones.
- [`surface-verification`](./.agents/skills/surface-verification/SKILL.md) is mandatory before walking a change on the Simulators, the emulator, or the admin web, and before writing walk evidence. It covers the databases, ports, devices, Maestro, and Playwright.
- [`mobile-release`](./.agents/skills/mobile-release/SKILL.md) is mandatory before publishing an OTA, building with EAS, or creating a release branch. It holds the patch/minor/major version standard and the workflow path.
- [`bootstrap-standards`](./.agents/skills/bootstrap-standards/SKILL.md) applies only when importing or resynchronizing engineering standards from another repository.

## Generated design output

**Never edit or revert anything under `design/` by hand.** It is generated output. Every screen change goes through a prompt or follow-up in `docs/design/prompts/` according to the `design-workflow` skill.

## Staging costs money while it runs

Staging's Northflank team (`emma-pilates-staging`) is on Pay as you go: its `api` and `worker` services cost about $0.015 an hour together while they run ([ADR-0092](./docs/adr/0092-release-to-staging-before-promoting-to-production.md)). Until real Clients use production, staging stays **paused** when nobody is testing:

- **Before** testing on staging or promoting to production, resume `api` and `worker` (and release `main` again if a merge landed while paused).
- **After** testing or promoting, pause both again, and say so to the user if you cannot.

The steps are in the [release runbook](./docs/runbooks/production-release.md#pause-and-resume-staging).
