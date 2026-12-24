# Moderation system specification

## Case lifecycle

Proposed states: pending, active, completed, expired, revoked, failed, archived. Store the originating action separately from the current sanction state. Every state transition records actor, timestamp, reason and correlation ID. Archive is a visibility state, not deletion or a reversal. Revoking a historical kick cannot restore membership.

## Sanction workflow

1. Authenticate the interaction, validate scope, permissions, hierarchy and parameters.
2. Reserve case ID and persist the pending action with an idempotency key.
3. Obtain confirmation or second approval when required.
4. Perform Discord action; capture actual outcome.
5. Record status, send configured logs and attempt DM notification.
6. Retry recoverable failures with backoff; reconcile ambiguous platform outcomes without repeating destructive actions blindly.

## Warnings and points

Configurable defaults may include verbal (0), minor (1), moderate (2), major (3), severe (5), critical (10). Active points derive from non-expired, non-revoked infractions plus audited adjustments. Escalation policies are opt-in, versioned and not retroactive unless explicitly configured. Require human review for severe escalation by default.

## Appeals

States: submitted, assigned, reviewing, awaiting information, accepted, denied, withdrawn. Verify claimant ownership; prevent duplicate active appeals for the same case. Prefer a reviewer other than the issuer. Record decision reason, case linkage and any actual reversal outcome. Acceptance and sanction reversal are separate operations.

## Evidence and notes

Store only necessary case-specific data; restrict access and validate attachment type and size. Record provenance, uploader, timestamps and removal history. Do not include private material in public logs or export without authorization.

## Logging channels

Optional per-server routing: moderation, bans, kicks, warnings, mutes, timeouts, purges, cases, appeals, evidence, staff, audit, configuration and errors. Provide a central fallback when configured; never leak private records to a public fallback.

Each log has case ID, event type, target, actor, reason (redacted if necessary), status, date, duration and delivery outcome. Audit edits include changed fields; avoid exposing secrets. Native Discord moderation events may be reconciled when attribution is verifiable.

## Staff permissions

Suggested hierarchy: Helper (verbal warnings), Moderator (warnings, timeout, kick), Senior (bans, appeals, authorized revocation), Administrator (configuration, exports). Server-specific policies can narrow permissions; never override Discord hierarchy.

## Notifications and templates

Use consistent embeds, textual labels in addition to colors, timestamp formatting, limited mentions, localized text and accessible buttons. Show failures accurately. Sanction templates, common reasons, duration presets and appeal instructions are configurable.

## Safety and reliability

Mass actions require explicit confirmation, bounded batch sizes, per-target results and rate-limit handling. Temporary sanctions persist through restarts. Every server is isolated. Retention and deletion requests follow authorized privacy procedures.
