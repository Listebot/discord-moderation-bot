# Development setup — alpha

Do not install this alpha in a production community until CI and integration testing pass.

## Requirements

Node.js 22.12+; npm; PostgreSQL 16 (or Docker Compose); a Discord application and a private development guild.

1. Clone the repository and run npm install.
2. Copy .env.example to .env locally. Fill in DISCORD_TOKEN and DISCORD_CLIENT_ID from the Discord Developer Portal. Set DISCORD_DEV_GUILD_ID to your private test server. Never commit or share the token.
3. Start a local PostgreSQL database. With Compose, set POSTGRES_PASSWORD in your local .env to a strong password and run docker compose up -d postgres. Set DATABASE_URL to match the database and URL-encode special characters in the password.
4. Run npm run db:deploy, then npm run build and npm test. Do not continue if a check fails.
5. Invite the bot with bot and applications.commands scopes. Grant only required permissions: Manage Messages for purge, Moderate Members for timeouts, Ban Members, Kick Members, Manage Roles for configured role mute, Manage Channels for slowmode, Mute/Move Members for voice. Grant View Channel, Send Messages and Embed Links in staff log channels. Place the bot role above target roles and below roles it should not moderate. Avoid Administrator.
6. Run npm run register (development guild commands). Then npm start.
7. Use /setup and /config logs, /config warnings, /config rules. Test every sanction and its reversal with consenting test accounts.

For global registration (including planned DM appeal paths), remove DISCORD_DEV_GUILD_ID and run npm run register. This replaces the application's global command definitions; use a separate development application. Remove old test-guild commands separately if necessary.

For /purge images, enable Message Content in Discord Developer Portal only if permitted and necessary, and set ENABLE_MESSAGE_CONTENT=true locally. Other commands do not require this privileged intent.

Run only one bot instance. Use a persistent PostgreSQL database. Dockerfile is provided, but requires a separately migrated database and secrets injected at runtime. No hosting is configured.

See [ALPHA.md](ALPHA.md) for limitations.
