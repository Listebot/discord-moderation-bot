# Architecture proposal

Planned modular TypeScript application using discord.js, PostgreSQL and Prisma. Validate inputs with Zod; structured logs with Pino; test with Vitest. Docker and CI are planned.

## Modules

- commands: moderation, warnings, cases, appeals, evidence, notes, channels, reports, stats, configuration, information
- interactions: buttons, select menus, modals and context menus
- services: authorization, case allocation, moderation, evidence, points, appeals, logging, notifications
- repositories: guild-scoped queries and transaction boundaries
- jobs: scheduled expiry, reconciliation, outbox delivery and retention
- localization: English and Spanish
- tests: unit, integration and Discord adapter contract tests

## Proposed data model

GuildConfig, StaffPolicy, Case, CaseEvent, Sanction, Warning, PointAdjustment, Evidence, StaffNote, Appeal, AppealEvent, Report, ModerationTemplate, Approval, Delivery, ScheduledJob and OutboxEvent.

Use Discord snowflake identifiers as strings or suitable lossless database types. Unique (guildId, caseNumber) constraint and atomic allocation. Enforce guild scope and authorization in all queries. Keep immutable audit events separate from mutable projections and documented retention deletion.

## Reliability

Discord API changes and database writes cannot share one transaction. Use durable intent, idempotency keys, outbox and reconciliation. Avoid duplicate actions after crashes; report uncertainty rather than claiming success. Jobs must survive restarts and handle overlapping sanctions without incorrectly reversing a newer sanction.

## Testing acceptance

Permission/hierarchy denials, cross-guild isolation, concurrent case allocation, closed DMs, failed logs, rate limits, partial batch failures, duplicate interactions, expired jobs, appeal ownership and privacy redaction. Test against a dedicated development guild before production.
