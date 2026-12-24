# Changelog

## Unreleased — hardening pass

- Force-refresh bans before reversals and expiry; verify timeouts and voice permissions.
- Restrict appeals to eligible user sanctions, prevent self-review and repeated decided appeals, and use conditional appeal updates.
- Refresh staff permissions, validate reasons and guard mute role changes.
- Add case review queue and paginated histories.
- Record log delivery outcomes, bound embed fields and exclude channel operations from personal histories.
- Exclude old messages from bulk deletion and add regression tests.
- Validate Discord command definitions and run isolated PostgreSQL integration tests in CI.

## 0.1.0-alpha.1 — candidate (unverified)

- Initial TypeScript runtime and Discord slash command definitions.
- PostgreSQL schema and first migration; case allocation and audit history.
- Core sanctions, warnings, temporary expiry scan, notes, evidence links and appeals.
- Staff logs, notification delivery status, server configuration, statistics and help.
- Unit tests, Docker development configuration and CI workflow.
- See docs/ALPHA.md for implemented paths and known limitations.

## Project foundation

- Project identity, MIT attribution and full planned command catalog.
- Documentation, contribution, security, privacy and terms drafts.
