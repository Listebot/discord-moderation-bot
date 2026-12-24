# Setup plan

Verdict is not runnable yet. Do not deploy this documentation-only repository.

## Prepare

1. Clone or fork the repository.
2. Create a dedicated Discord application at https://discord.com/developers/applications and a private test server.
3. Keep its token in a local ignored environment file or hosting secret manager. Never send tokens to contributors or commit them.
4. Prepare a development PostgreSQL instance with a dedicated least-privilege account.
5. Use the supported Node.js version and exact dependency lockfile once the runtime foundation is committed.
6. Copy .env.example to .env locally and fill in development-only settings when implementation is ready.

## Discord permissions

Grant only permissions needed for enabled moderation features; avoid Administrator by default. Place the bot role appropriately. Enable privileged intents only if an implemented feature needs them and applicable Discord requirements are met.

## Production checklist

Review migrations and backups, permissions, rate limits, scheduled job recovery, data retention, private log routing, alerting, privacy disclosures and support process. Confirm actual deployment commands after implementation.
