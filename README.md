<div align="center">

# Verdict

**Moderation without compromise. Justice with accountability.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Status](https://img.shields.io/badge/status-in%20development-orange)
![Platform](https://img.shields.io/badge/platform-Discord-5865F2)
![Languages](https://img.shields.io/badge/languages-EN%20%2F%20ES-blue)

An open-source Discord moderation project built for precision, fairness and staff accountability.

[Features](#planned-features) · [Commands](docs/COMMANDS.md) · [FAQ](docs/FAQ.md) · [Roadmap](docs/ROADMAP.md) · [Contribute](CONTRIBUTING.md)

</div>

> **Development status:** 0.1.0-alpha.1 source candidate. Core command paths are implemented. The initial build and CI passed on commit 9221478; later changes require their own checks. Live Discord integration is not yet verified. No public instance is available. See [current implementation and limitations](docs/ALPHA.md).

## Our mission

Verdict aims to provide a complete disciplinary workflow, from the first verbal warning to an appeal resolution. It is intentionally focused on moderation, not anti-raid, anti-nuke, economy, music, leveling or unrelated automation.

## Planned features

| Module | Capabilities |
| --- | --- |
| Sanctions | Ban, temporary ban, unban, softban, kick, role mute, timeout, voice moderation |
| Warnings | Verbal and formal warnings, configurable severity, expiration and infraction points |
| Cases | Server-scoped case numbers, status, reason, duration, search and immutable revision history |
| Evidence | Restricted attachments, message context menus, private staff notes |
| Appeals | Submission, review, assignment, information requests, decisions and status |
| Logs | Dedicated sanction, warning, purge, case, appeal, evidence, configuration and audit channels |
| Channels | Filtered purge, lock, unlock, slowmode, hide and restore |
| Staff | Role-based permissions, hierarchy checks, confirmations, optional dual approval |
| Notifications | Private sanction notices, delivery status and appeal instructions |
| Reports | Member reports, staff assignment and resolution tracking |
| Analytics | Case counts, review times, revocations and aggregate statistics |
| Information | Interactive help, FAQ, botinfo, rules, status, support and changelog |
| Configuration | Per-server settings, templates, retention, language and escalation |

## Design principles

- Every disciplinary action has an accountable actor, reason, status and case reference.
- Revocation does not silently erase the audit history.
- Private evidence and staff notes stay private.
- Severe automatic escalation is opt-in and can require human approval.
- Least-privilege permissions and server isolation are mandatory.
- No punishment quotas or incentives for excessive moderation.

## Planned technical stack

TypeScript · Node.js · discord.js · PostgreSQL · Prisma · Zod · Pino · Vitest · Docker · GitHub Actions.

## Getting started

To prepare a local development instance (not production-ready):

```bash
git clone https://github.com/Listebot/discord-moderation-bot.git
cd discord-moderation-bot
```

Read the [development setup](docs/SETUP.md) for environment configuration, migrations, build, tests and command registration. Never share a Discord bot token or commit a real environment file.

## Documentation

| Document | Purpose |
| --- | --- |
| [Alpha status](docs/ALPHA.md) | Implemented paths and remaining work |
| [Command catalog](docs/COMMANDS.md) | Full planned slash commands and groups |
| [FAQ](docs/FAQ.md) | Common user and staff questions |
| [Moderation design](docs/MODERATION.md) | Cases, warnings, appeals and logs |
| [Architecture](docs/ARCHITECTURE.md) | Modules and reliability requirements |
| [Setup](docs/SETUP.md) | Development and deployment preparation |
| [Roadmap](docs/ROADMAP.md) | Development milestones |
| [Privacy design](PRIVACY.md) | Planned data handling |
| [Security](SECURITY.md) | Responsible disclosure |
| [Contributing](CONTRIBUTING.md) | Contribution workflow |
| [Changelog](CHANGELOG.md) | Project changes |

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please do not post tokens, private messages or real moderation records in public issues.

## Credits & license

Created by [Listebot](https://github.com/Listebot), with future community contributors.

Copyright © 2026 Listebot. Released under the [MIT License](LICENSE). You may copy, modify, distribute and sell the software provided that the copyright and permission notices are retained in copies or substantial portions. Attribution in a bot's user interface is appreciated but is not required by MIT.

Verdict is an independent community project and is not affiliated with Discord.
