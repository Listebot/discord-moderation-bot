# Alpha 0.1 implementation status

The source code is an alpha candidate, **not a production-verified release**. CI passed on commit 9221478; subsequent changes need their own successful run. Typechecking, migrations, unit tests and Discord integration must pass before deployment. Use one bot process only; distributed locks and durable delivery outboxes are not implemented.

## Implemented command paths

- ban, tempban, unban, kick, softban, timeout, untimeout, mute, unmute, warn, verbalwarn, unwarn
- voice mute/unmute/disconnect
- warnings, history, myhistory, discipline
- case view/list/search/review/reason/revoke/events
- evidence add/view/remove (HTTPS links only, not file archival)
- note add/list/remove
- appeal submit/status/withdraw/list/review/accept/deny (acceptance does not automatically reverse a sanction)
- purge all/user/bots/images; slowmode
- setup; config logs/mute/warnings/rules/language/view
- stats server/user/moderator
- help, faq, botinfo, ping, uptime, status, invite, rules, privacy, terms, changelog, support, reportbug, suggest, serverinfo, userinfo, modinfo

## Important limitations

- Alpha uses native Discord permissions, not custom staff role policies or two-person approvals.
- Image purge requires ENABLE_MESSAGE_CONTENT=true and the corresponding privileged intent enabled/approved in Discord; disabled by default.
- No massban, tempmute, automatic points escalation, points adjustment, report workflow, export, dashboard, buttons or context menu commands yet.
- Manual review queue: /case review. History, warnings, discipline and case lists support page numbers.
- No native-event reconciliation, automated retention/deletion, full localization, evidence file storage or reliable log retry; do not store real member records until privacy and security requirements are reviewed.
- Role mute needs manual channel denies, and other role or channel permissions can defeat the restriction. Use native timeout where possible.
- DM appeals depend on global registration and the ability to reach the bot; development guild registration does not enable DM commands.
- Temporary bans expire only when the bot can verify the current ban's reason marker. If not, cases move to REVIEW and need staff intervention.
- Discord timeouts expire natively. A REVIEW case is not a successful sanction.
- Cases are scoped to the guild. Private staff responses are ephemeral in servers; log channels must be private from @everyone, and administrators must restrict all other roles appropriately.
- One bot process only. Do not run parallel replicas. A case reserved before a crash becomes REVIEW on startup.

The original command catalog and architecture docs are the full planned specification; this file lists the current implementation subset.
