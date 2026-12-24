# Command reference

This is the full planned catalog. See [ALPHA.md](ALPHA.md) for the implemented command paths; they are not yet verified in a live server. Names may change during implementation. Sensitive responses default to private/ephemeral where supported. Mutating operations require authorization, appropriate Discord permissions and hierarchy checks.

| Category | Commands |
| --- | --- |
| Sanctions | `/ban`, `/tempban`, `/unban`, `/massban`, `/softban`, `/kick`, `/mute`, `/tempmute`, `/unmute`, `/timeout`, `/untimeout` |
| Voice | `/voice mute`, `/voice unmute`, `/voice disconnect` |
| Warnings | `/warn`, `/verbalwarn`, `/unwarn`, `/warnings`, `/clearwarns`, `/infractions`, `/discipline` |
| Points | `/points add`, `/points remove`, `/points view` |
| Cases | `/case view`, `/case list`, `/case search`, `/case edit`, `/case revoke`, `/case reopen`, `/case archive`, `/case export`, `/case transfer`, `/reason`, `/duration`, `/history` |
| Evidence | `/evidence add`, `/evidence view`, `/evidence remove` |
| Notes | `/note add`, `/note list`, `/note edit`, `/note remove` |
| Appeals | `/appeal submit`, `/appeal status`, `/appeal list`, `/appeal accept`, `/appeal deny`, `/appeal review`, `/appeal assign`, `/appeal withdraw`, `/appeal request-info` |
| Purge | `/purge all`, `/purge user`, `/purge bots`, `/purge links`, `/purge images`, `/purge contains` |
| Channels | `/lock`, `/unlock`, `/slowmode`, `/hide`, `/unhide` |
| Reports | `/report submit`, `/report view`, `/report assign`, `/report resolve` |
| Stats | `/stats server`, `/stats moderator`, `/stats user`, `/stats leaderboard` (accountability only; no punishment rankings) |
| Setup | `/setup` |
| Configuration | `/config logs`, `/config roles`, `/config permissions`, `/config warnings`, `/config escalation`, `/config appeals`, `/config notifications`, `/config language`, `/config timezone`, `/config embeds`, `/config reasons`, `/config durations`, `/config privacy`, `/config templates`, `/config reset`, `/config export`, `/config import` |
| Information | `/help`, `/faq`, `/botinfo`, `/userinfo`, `/serverinfo`, `/modinfo`, `/ping`, `/uptime`, `/status`, `/invite`, `/support`, `/privacy`, `/terms`, `/changelog`, `/reportbug`, `/suggest`, `/myhistory`, `/rules` |

## Intended workflows

- Warning: member, reason, severity, optional evidence and expiry. Return case ID and notification status.
- Ban: member or ID, reason, optional message deletion window, confirmation; temporary bans additionally require duration.
- Case lookup: accept a server-scoped case number, verify access, display relevant status and authorized history.
- Appeal: authenticate claimant and case ownership, collect explanation, route to staff review; do not reveal private evidence.
- Purge: bounded count and filter, confirm destructive requests, record actual deleted count.
- Help: filter commands by category, search, show usage and required permissions.
- Botinfo: display actual version, uptime, availability, project link, license and credits; no fabricated metrics.

Exact argument validation and platform constraints will be verified during implementation.
